import { v2 as cloudinary } from "cloudinary";
import prisma from "../libs/prisma.js";
import {
  checkBrokerEligibility,
  vietnamDate,
  brokerFields,
  withBrokerStatus,
} from "../services/broker.service.js";

const summary = () => ({
  maHoSo: true,
  maNguoiDung: true,
  trangThai: true,
  ngayGui: true,
  ngayCapChungChi: true,
  ngayHetHanChungChi: true,
  thoiHanChungChi: true,
  ngayXuLy: true,
  nguoiDung: {
    select: { hoTen: true, anhDaiDienUrl: true, soDienThoai: true, ...brokerFields() },
  },
});
const activeStates = ["CHO_XU_LY", "DA_DUYET"];
const statusOf = (row, today) =>
  activeStates.includes(row.trangThai) && row.ngayHetHanChungChi < today
    ? "HET_HAN"
    : row.trangThai;

const fail = (status, message) => {
  throw Object.assign(new Error(message), { httpStatus: status });
};

const handle = (action) => async (req, res) => {
  try {
    const id = req.params.id;
    if (id !== undefined && (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647))
      fail(400, "Mã hồ sơ không hợp lệ");
    return res.json(await action(req, Number(id)));
  } catch (error) {
    if (error.httpStatus)
      return res.status(error.httpStatus).json({ message: error.message });
    if (error.code === "P2034")
      return res
        .status(409)
        .json({ message: "Hồ sơ đang được xử lý. Vui lòng tải lại." });
    console.error("Broker review failed", error.code);
    return res.status(500).json({ message: "Không thể xử lý hồ sơ môi giới" });
  }
};

export const listBrokerApplications = handle(async (req) => {
  const { status = "CHO_XU_LY", page = "1", limit = "10", q = "",
    order = status === "CHO_XU_LY" ? "asc" : "desc" } = req.query;
  if (
    typeof q !== "string" || q.length > 150 || !["asc", "desc"].includes(order) ||
    !["ALL", ...activeStates, "HET_HAN", "TU_CHOI", "THU_HOI"].includes(
      status,
    ) ||
    ![page, limit].every(
      (v) => typeof v === "string" && /^[1-9]\d*$/.test(v),
    ) ||
    Number(limit) > 50 ||
    Number(page) * Number(limit) > 2147483647
  )
    fail(400, "Bộ lọc hoặc phân trang không hợp lệ");

  const today = vietnamDate(new Date());
  const where = {};
  if (status === "HET_HAN") {
    where.OR = [
      { trangThai: "HET_HAN" },
      { trangThai: { in: activeStates }, ngayHetHanChungChi: { lt: today } },
    ];
  } else if (status !== "ALL") {
    where.trangThai = status;
    if (activeStates.includes(status))
      where.ngayHetHanChungChi = { gte: today };
  }
  const keyword = q.trim();
  if (keyword) {
    const id = Number(keyword.replace(/^#/, ""));
    where.AND = [{ OR: [
      { nguoiDung: { hoTen: { contains: keyword } } },
      { nguoiDung: { soDienThoai: { contains: keyword } } },
      ...(Number.isInteger(id) && id > 0 && id <= 2147483647 ? [{ maHoSo: id }] : []),
    ] }];
  }
  const [total, rows] = await prisma.$transaction([
    prisma.hoSoMoiGioi.count({ where }),
    prisma.hoSoMoiGioi.findMany({
      where,
      select: summary(),
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: [{ ngayGui: order }, { maHoSo: order }],
    }),
  ]);
  return {
    items: rows.map((row) => ({ ...row, nguoiDung: withBrokerStatus(row.nguoiDung), trangThai: statusOf(row, today) })),
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.ceil(total / Number(limit)),
  };
});

export const getBrokerApplication = handle(async (_, maHoSo) => {
  const row = await prisma.hoSoMoiGioi.findUnique({
    where: { maHoSo },
    select: {
      ...summary(),
      gioiThieu: true,
      ngayDongY: true,
      lyDoXuLy: true,
      nguoiXuLy: { select: { maNguoiDung: true, hoTen: true } },
      minhChungs: { orderBy: { maMinhChung: "asc" } },
    },
  });
  if (!row) fail(404, "Không tìm thấy hồ sơ môi giới");
  const now = new Date();
  const eligibility = await checkBrokerEligibility(
    prisma,
    row.maNguoiDung,
    now,
  );
  const expiresAt = Math.floor(now.getTime() / 1000) + 900;
  const minhChungs = row.minhChungs.map((file) => ({
    maMinhChung: file.maMinhChung,
    loaiMinhChung: file.loaiMinhChung,
    dinhDangTep: file.dinhDangTep,
    dungLuongByte: Number(file.dungLuongByte),
    url: cloudinary.utils.private_download_url(
      file.maTepCloudinary,
      file.dinhDangTep,
      {
        resource_type: "image",
        type: "authenticated",
        expires_at: expiresAt,
        attachment: false,
        secure: true,
      },
    ),
  }));
  return {
    hoSo: { ...row, nguoiDung: withBrokerStatus(row.nguoiDung), trangThai: statusOf(row, vietnamDate(now)), minhChungs },
    dieuKien: eligibility?.dieuKien ?? null,
    expiresAt,
  };
});

const titles = {
  DA_DUYET: "Hồ sơ môi giới đã được duyệt",
  TU_CHOI: "Hồ sơ môi giới bị từ chối",
  THU_HOI: "Danh hiệu môi giới chuyên nghiệp đã bị thu hồi",
};

const decide = (target) =>
  handle(async (req, maHoSo) => {
    const reason = req.body?.lyDoXuLy;
    const approving = target === "DA_DUYET";
    if (
      !approving &&
      (typeof reason !== "string" ||
        !reason.trim() ||
        reason.trim().length > 2000)
    )
      fail(400, "Vui lòng nhập lý do từ 1 đến 2000 ký tự");
    const lyDoXuLy = approving ? null : reason.trim();
    const expected = target === "THU_HOI" ? "DA_DUYET" : "CHO_XU_LY";
    const maNguoiXuLy = req.user.maNguoiDung;
    return prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const today = vietnamDate(now);
        const row = await tx.hoSoMoiGioi.findUnique({
          where: { maHoSo },
          select: {
            maNguoiDung: true,
            trangThai: true,
            ngayCapChungChi: true,
            ngayHetHanChungChi: true,
            _count: { select: { minhChungs: true } },
          },
        });
        if (!row) fail(404, "Không tìm thấy hồ sơ môi giới");
        if (row.maNguoiDung === maNguoiXuLy)
          fail(403, "Không thể tự xử lý hồ sơ của mình");
        if (statusOf(row, today) !== expected)
          fail(409, "Hồ sơ đã hết hạn hoặc đã thay đổi trạng thái");
        if (approving) {
          const eligibility = await checkBrokerEligibility(
            tx,
            row.maNguoiDung,
            now,
          );
          if (
            !eligibility ||
            eligibility.soDieuKienDat !== eligibility.tongDieuKien ||
            eligibility.hoSoHienTai?.maHoSo !== maHoSo
          )
            fail(409, "Người đăng ký không còn đủ điều kiện");
          if (row.ngayCapChungChi > today || row._count.minhChungs !== 3)
            fail(409, "Chứng chỉ chưa có hiệu lực hoặc hồ sơ thiếu minh chứng");
        }
        const result = await tx.hoSoMoiGioi.updateMany({
          where: {
            maHoSo,
            trangThai: expected,
            ngayHetHanChungChi: { gte: today },
          },
          data: { trangThai: target, maNguoiXuLy, ngayXuLy: now, lyDoXuLy },
        });
        if (!result.count) fail(409, "Hồ sơ đã được xử lý");
        await tx.thongBao.create({
          data: {
            maNguoiDung: row.maNguoiDung,
            tieuDe: titles[target],
            noiDung:
              lyDoXuLy ??
              "Bạn đã được cấp danh hiệu Môi giới chuyên nghiệp trên Grestate.",
          },
        });
        return { maHoSo, trangThai: target, message: titles[target] };
      },
      { isolationLevel: "Serializable" },
    );
  });

export const approveBroker = decide("DA_DUYET");
export const rejectBroker = decide("TU_CHOI");
export const revokeBroker = decide("THU_HOI");
