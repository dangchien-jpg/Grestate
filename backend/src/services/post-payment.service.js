import { createHmac, randomUUID } from "node:crypto";

export const getWelcomeBenefits = async (db, maNguoiDung) => {
  const now = new Date();
  const program = await db.chuongTrinhUuDai.findFirst({
    where: {
      maChuongTrinh: "WELCOME",
      dangHoatDong: true,
      doiTuong: "NGUOI_MOI",
      loaiGiamGia: "PHAN_TRAM",
      giaTriGiam: 100,
      goiTinDang: { maGoi: "THUONG", dangHoatDong: true },
      ngayBatDau: { lte: now },
      OR: [{ ngayKetThuc: null }, { ngayKetThuc: { gt: now } }],
    },
    select: {
      maUuDai: true,
      soLuotMoiNguoi: true,
      luotSuDungs: { where: { maNguoiDung }, select: { luot: true } },
    },
  });
  const tongLuotMienPhi = program?.soLuotMoiNguoi ?? 0;
  const used = new Set(program?.luotSuDungs.map(({ luot }) => luot));
  const soLuotConLai = Math.max(0, tongLuotMienPhi - used.size);
  let next = 1;
  while (used.has(next)) next++;
  return {
    maUuDai: program?.maUuDai,
    tongLuotMienPhi,
    soLuotConLai,
    luotMienPhi: soLuotConLai ? next : null,
  };
};

export const getPaymentReference = async (db, maNguoiDung, goi) => {
  const mode = process.env.SEPAY_TEST_MODE?.trim();
  if (!["true", "false"].includes(mode)) throw new Error("Invalid SePay mode");
  const previous = await db.donHang.findFirst({
    where: { maNguoiDung, maGoiTinDang: goi.maGoiTinDang, luotMienPhi: null, loaiDonHang: "DANG_MOI" },
    orderBy: { maDonHang: "desc" },
    select: { maDonHang: true },
  });
  const seed = [
    mode,
    maNguoiDung,
    goi.maGoiTinDang,
    goi.gia,
    goi.soNgay,
    previous?.maDonHang ?? 0,
  ];
  return signPaymentReference(seed);
};

export const signPaymentReference = (seed) => {
  const hash = createHmac("sha256", process.env.SEPAY_WEBHOOK_API_KEY.trim())
    .update(JSON.stringify(seed))
    .digest()
    .readBigUInt64BE();
  return "GRE" + (hash % 1000000000000000n).toString().padStart(15, "0");
};

export const findPayment = async (db, maThanhToan, soTien) =>
  db.giaoDich.findFirst({
    where: {
      maThanhToan,
      soTien,
      maDonHang: null,
      laGiaoDichThu: process.env.SEPAY_TEST_MODE.trim() === "true",
    },
    orderBy: { maGiaoDich: "asc" },
  });

export const checkPostingAccess = async (db, user, goi, code) => {
  const { maNguoiDung } = user;
  if (code) {
    const reference = await getPaymentReference(db, maNguoiDung, goi);
    if (reference !== code) return null;
    const transaction = await findPayment(db, reference, goi.gia);
    return transaction ? { transaction, luotMienPhi: null } : null;
  }
  if (!user.emailDaXacThuc || goi.maGoi !== "THUONG") return null;
  const { maUuDai, luotMienPhi } = await getWelcomeBenefits(db, maNguoiDung);
  return luotMienPhi ? { maUuDai, luotMienPhi, transaction: null } : null;
};

export const createPostWithOrder = async (tx, goi, data, code) => {
  const { maNguoiDung, maGoiTinDang } = data;
  const [user] = await tx.$queryRaw`
    SELECT emailDaXacThuc FROM NGUOIDUNG
    WHERE maNguoiDung = ${maNguoiDung} FOR UPDATE
  `;
  const current = await tx.goiTinDang.findFirst({
    where: { maGoiTinDang, dangHoatDong: true },
  });
  if (
    !current ||
    current.gia !== goi.gia ||
    current.soNgay !== goi.soNgay ||
    current.maGoi !== goi.maGoi ||
    !current.gia ||
    !current.soNgay
  ) {
    throw Object.assign(new Error("Gói tin đã thay đổi"), {
      code: "PACKAGE_CHANGED",
    });
  }

  const now = new Date();
  const access = await checkPostingAccess(
    tx,
    { maNguoiDung, emailDaXacThuc: user.emailDaXacThuc },
    current,
    code,
  );
  if (!access)
    throw Object.assign(new Error("Payment required"), {
      code: "PAYMENT_REQUIRED",
    });
  const { transaction, luotMienPhi, maUuDai = null } = access;
  if (luotMienPhi) {
    await tx.uuDaiDangTin.create({
      data: { maNguoiDung, maUuDai, luot: luotMienPhi },
    });
  }

  const post = await tx.tinDang.create({
    data: {
      ...data,
      trangThai: "CHO_KIEM_DUYET",
    },
    include: { hinhAnhTinDangs: { orderBy: { thuTuHienThi: "asc" } } },
  });
  const order = await tx.donHang.create({
    data: {
      maThanhToan: transaction?.maThanhToan ?? "FREE-" + randomUUID(),
      maNguoiDung,
      maTinDang: post.maTinDang,
      maGoiTinDang,
      maUuDai,
      luotMienPhi,
      giaGoc: goi.gia,
      giamGia: luotMienPhi ? goi.gia : 0,
      soTienThanhToan: luotMienPhi ? 0 : goi.gia,
      soNgay: goi.soNgay,
      trangThai: "DA_THANH_TOAN",
      ngayThanhToan: transaction?.ngayGiaoDich ?? now,
    },
  });
  if (transaction) {
    await tx.giaoDich.update({
      where: { maGiaoDich: transaction.maGiaoDich, maDonHang: null },
      data: { maDonHang: order.maDonHang },
    });
  }
  return { post, order };
};
