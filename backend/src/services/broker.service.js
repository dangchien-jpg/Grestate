const minimumPosts = 5;

export const vietnamDate = (now) => {
  const local = new Date(now.getTime() + 7 * 3600000);
  local.setUTCHours(0, 0, 0, 0);
  return local;
};

export const activeBrokerWhere = () => ({
  trangThai: "DA_DUYET",
  ngayHetHanChungChi: { gte: vietnamDate(new Date()) },
});

export const brokerFields = () => ({
  hoSoMoiGioiDaGui: {
    where: activeBrokerWhere(),
    select: { maHoSo: true },
    take: 1,
  },
});

export function withBrokerStatus({ hoSoMoiGioiDaGui, ...profile }) {
  return { ...profile, isProfessionalBroker: hoSoMoiGioiDaGui.length > 0 };
}

export const checkBrokerEligibility = async (
  db,
  maNguoiDung,
  now = new Date(),
) => {
  const since = new Date(now.getTime() - 30 * 86400000);
  const user = await db.nguoiDung.findUnique({
    where: { maNguoiDung },
    select: {
      hoTen: true,
      soDienThoai: true,
      anhDaiDienUrl: true,
      emailDaXacThuc: true,
      trangThai: true,
      deletedAt: true,
    },
  });
  if (!user || user.deletedAt || user.trangThai !== "HOAT_DONG") return null;

  const [count, violation, current] = await Promise.all([
    db.tinDang.count({
      where: {
        maNguoiDung,
        deletedAt: null,
        trangThai: { in: ["DA_DUYET", "HET_HAN"] },
        ngayDang: { lte: now },
        ngayHetHan: { gt: since },
      },
    }),
    db.phanAnhTinDang.findFirst({
      where: {
        tinDang: { maNguoiDung },
        trangThai: "CO_VI_PHAM",
        ngayXuLy: { gte: since, lte: now },
      },
      select: { maBaoCao: true },
    }),
    db.hoSoMoiGioi.findFirst({
      where: {
        maNguoiDung,
        danhDauHienTai: 1,
        ngayHetHanChungChi: { gte: vietnamDate(now) },
      },
      select: { maHoSo: true, trangThai: true, ngayHetHanChungChi: true },
    }),
  ]);
  const missing = ["hoTen", "soDienThoai", "anhDaiDienUrl"].filter(
    (key) => !user[key]?.trim(),
  );
  if (!user.emailDaXacThuc) missing.push("emailDaXacThuc");
  const dieuKien = {
    tinDang: {
      dat: count >= minimumPosts,
      soTin: count,
      toiThieu: minimumPosts,
    },
    khongViPham: { dat: !violation },
    hoSoCaNhan: { dat: !missing.length, conThieu: missing },
  };
  const soDieuKienDat = Object.values(dieuKien).filter(
    (item) => item.dat,
  ).length;
  return {
    dieuKien,
    soDieuKienDat,
    tongDieuKien: 3,
    hoSoHienTai: current,
    coTheDangKy: soDieuKienDat === 3 && !current,
  };
};
