import prisma from "../libs/prisma.js";
import { publicPostWhere } from "../utils/post-visibility.js";
import { getWelcomeBenefits } from "../services/post-payment.service.js";

export const getPostStatistics = async (req, res) => {
  try {
    const maNguoiDung = req.user.maNguoiDung;
    const where = { maNguoiDung, deletedAt: null };
    const now = new Date();
    const [total, visible, pending, pendingVerification, expired] =
      await prisma.$transaction([
        prisma.tinDang.count({ where }),
        prisma.tinDang.count({ where: { maNguoiDung, ...publicPostWhere(now) } }),
        prisma.tinDang.count({ where: { ...where, trangThai: "CHO_KIEM_DUYET" } }),
        prisma.tinDang.count({
          where: { ...where, yeuCauXacThucs: { some: { trangThai: "CHO_XU_LY" } } },
        }),
        prisma.tinDang.count({
          where: {
            ...where,
            OR: [
              { trangThai: "HET_HAN" },
              { trangThai: { in: ["DA_DUYET", "DA_AN"] }, ngayHetHan: { lte: now } },
            ],
          },
        }),
      ]);
    return res.status(200).json({ total, visible, pending, pendingVerification, expired });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Không thể thống kê tin đăng" });
  }
};

export const getPaymentStatistics = async (req, res) => {
  try {
    const { maNguoiDung, emailDaXacThuc } = req.user;
    const { tongLuotMienPhi, soLuotConLai } = await getWelcomeBenefits(
      prisma,
      maNguoiDung,
    );
    return res.status(200).json({
      tongLuotMienPhi,
      soLuotConLai,
      coTheSuDung: emailDaXacThuc && soLuotConLai > 0,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Không thể tải lượt đăng miễn phí" });
  }
};

const historyWhere = (maNguoiDung) => ({
  tinDang: { maNguoiDung },
  trangThai: "DA_THANH_TOAN",
  OR: [
    { soTienThanhToan: 0 },
    {
      soTienThanhToan: { gt: 0 },
      giaoDichs: { some: { laGiaoDichThu: process.env.SEPAY_TEST_MODE?.trim() === "true" } },
    },
  ],
});

const orderFields = {
  maDonHang: true,
  maThanhToan: true,
  maTinDang: true,
  tinDang: { select: { tieuDe: true } },
  goiTinDang: { select: { maGoi: true, tenGoi: true } },
  soTienThanhToan: true,
  ngayThanhToan: true,
  loaiDonHang: true,
  ngayBatDau: true,
  ngayKetThuc: true,
  trangThai: true,
  uuDai: { select: { luot: true } },
};

const formatOrder = ({ uuDai, ...order }) => ({
  ...order,
  luotMienPhi: uuDai?.luot ?? null,
});

const parseDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return null;
  return new Date(value + "T00:00:00+07:00");
};

export const getPaymentHistory = async (req, res) => {
  try {
    const { page = "1", limit = "5", maGoi, startDate, endDate } = req.query;
    const start = parseDate(startDate);
    const end = parseDate(endDate);
    const skip = (Number(page) - 1) * Number(limit);
    if (
      ![page, limit].every(value => typeof value === "string" && /^[1-9]\d*$/.test(value)) ||
      Number(limit) > 50 || !Number.isSafeInteger(skip) ||
      (maGoi !== undefined && !["THUONG", "VIP"].includes(maGoi)) ||
      (startDate !== undefined && !start) || (endDate !== undefined && !end) ||
      (start && end && start > end)
    ) {
      return res.status(400).json({ message: "Bộ lọc hoặc phân trang không hợp lệ" });
    }
    const where = historyWhere(req.user.maNguoiDung);
    if (maGoi) where.goiTinDang = { maGoi };
    if (start || end) {
      where.ngayThanhToan = {
        ...(start && { gte: start }),
        ...(end && { lt: new Date(end.getTime() + 86400000) }),
      };
    }
    const [total, orders] = await prisma.$transaction([
      prisma.donHang.count({ where }),
      prisma.donHang.findMany({
        where,
        select: orderFields,
        orderBy: [{ ngayThanhToan: "desc" }, { maDonHang: "desc" }],
        skip,
        take: Number(limit),
      }),
    ]);
    return res.status(200).json({
      orders: orders.map(formatOrder), total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Không thể lấy lịch sử giao dịch" });
  }
};

export const getPaymentDetail = async (req, res) => {
  try {
    const maDonHang = Number(req.params.id);
    if (!/^[1-9]\d*$/.test(req.params.id) || maDonHang > 2147483647) {
      return res.status(400).json({ message: "Mã đơn hàng không hợp lệ" });
    }
    const order = await prisma.donHang.findFirst({
      where: { ...historyWhere(req.user.maNguoiDung), maDonHang },
      select: {
        ...orderFields,
        giaGoc: true,
        giamGia: true,
        soNgay: true,
        giaoDichs: {
          select: { maGiaoDichSePay: true, soTien: true, ngayGiaoDich: true, laGiaoDichThu: true },
        },
      },
    });
    if (!order) return res.status(404).json({ message: "Không tìm thấy giao dịch" });
    return res.status(200).json({ order: formatOrder(order) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Không thể lấy chi tiết giao dịch" });
  }
};
