import prisma from "../libs/prisma.js";
import {
  findPayment,
  signPaymentReference,
} from "../services/post-payment.service.js";
import { buildPaymentInfo, getConfig } from "./payment.controller.js";

const fail = (status, message) => {
  throw Object.assign(new Error(message), { renewalStatus: status });
};

const parseId = (value) => {
  if (
    !["number", "string"].includes(typeof value) ||
    !/^[1-9]\d{0,9}$/.test(String(value)) ||
    Number(value) > 2147483647
  )
    fail(400, "Mã tin đăng hoặc mã gói không hợp lệ");
  return Number(value);
};

const ownerFilter = (req) => ({
  maTinDang: parseId(req.params.maTinDang),
  maNguoiDung: req.user.maNguoiDung,
  deletedAt: null,
});

const getExpiredPost = async (db, req) => {
  const post = await db.tinDang.findFirst({
    where: ownerFilter(req),
    select: {
      maTinDang: true,
      maNguoiDung: true,
      tieuDe: true,
      maGoiTinDang: true,
      trangThai: true,
      ngayHetHan: true,
    },
  });
  if (!post) fail(404, "Không tìm thấy tin đăng của bạn");
  if (
    post.trangThai !== "HET_HAN" ||
    !post.ngayHetHan ||
    post.ngayHetHan > new Date()
  )
    fail(409, "Chỉ có thể gia hạn tin đã hết hạn");
  return post;
};

const available = {
  dangHoatDong: true,
  maGoi: { in: ["THUONG", "VIP"] },
  gia: { gt: 0 },
  soNgay: { gt: 0 },
};

export const getRenewalInfo = async (req, res) => {
  const post = await getExpiredPost(prisma, req);
  const packages = await prisma.goiTinDang.findMany({
    where: available,
    orderBy: { gia: "asc" },
  });
  return res.json({ post, packages });
};

const getRenewalQuote = async (db, req, packageId, code) => {
  const maGoiTinDang = parseId(packageId);
  const post = await getExpiredPost(db, req);
  const plan = await db.goiTinDang.findFirst({
    where: { ...available, maGoiTinDang },
  });
  if (!plan) fail(404, "Gói gia hạn không khả dụng");
  const config = getConfig();
  if (!config) fail(503, "Chưa cấu hình SePay");

  const maThanhToan = signPaymentReference([
    "GIA_HAN",
    config.test,
    post.maNguoiDung,
    post.maTinDang,
    post.ngayHetHan.toISOString(),
    maGoiTinDang,
    plan.gia,
    plan.soNgay,
  ]);
  if (code !== undefined && code !== maThanhToan)
    fail(409, "Mã thanh toán không khớp với kỳ gia hạn hoặc gói đã chọn");
  const payment = await findPayment(db, maThanhToan, plan.gia);
  return { post, plan, config, maThanhToan, payment };
};

const validateBody = (body, fields) => {
  if (!body || Object.keys(body).some((key) => !fields.includes(key)))
    fail(400, "Không được thay đổi nội dung hoặc giá tin khi gia hạn");
};

export const createRenewalQR = async (req, res) => {
  validateBody(req.body, ["maGoiTinDang"]);
  const { plan, config, maThanhToan, payment } = await getRenewalQuote(
    prisma,
    req,
    req.body.maGoiTinDang,
  );
  return res.json(
    buildPaymentInfo(config, {
      maGoiTinDang: plan.maGoiTinDang,
      maThanhToan,
      soTienThanhToan: plan.gia,
      paid: Boolean(payment),
    }),
  );
};

const validateCode = (code) => {
  if (typeof code !== "string" || !/^GRE\d{15}$/.test(code))
    fail(400, "Mã thanh toán không hợp lệ");
};

export const getRenewalStatus = async (req, res) => {
  const { maGoiTinDang, code } = req.query;
  validateCode(code);
  const { payment } = await getRenewalQuote(prisma, req, maGoiTinDang, code);
  return res.json({ paid: Boolean(payment) });
};

export const confirmRenewal = async (req, res) => {
  validateBody(req.body, ["maGoiTinDang", "maThanhToan"]);
  const { maThanhToan } = req.body;
  validateCode(maThanhToan);
  const maGoiTinDang = parseId(req.body.maGoiTinDang);
  const owner = ownerFilter(req);
  const { maTinDang, maNguoiDung } = owner;
  const order = await prisma.$transaction(async (tx) => {
    const existing = await tx.donHang.findFirst({
      where: {
        maThanhToan,
        maTinDang,
        maNguoiDung,
        maGoiTinDang,
        loaiDonHang: "GIA_HAN",
        trangThai: "DA_THANH_TOAN",
      },
    });
    if (existing) return existing;
    const { post, plan, payment } = await getRenewalQuote(
      tx,
      req,
      maGoiTinDang,
      maThanhToan,
    );
    if (!payment) fail(409, "Chưa nhận được giao dịch gia hạn hợp lệ");

    const ngayBatDau = new Date(Math.floor(Date.now() / 1000) * 1000);
    const ngayKetThuc = new Date(ngayBatDau.getTime() + plan.soNgay * 86400000);
    const updated = await tx.tinDang.updateMany({
      where: { ...owner, trangThai: "HET_HAN", ngayHetHan: post.ngayHetHan },
      data: {
        maGoiTinDang,
        trangThai: "DA_DUYET",
        ngayDang: ngayBatDau,
        ngayHetHan: ngayKetThuc,
      },
    });
    if (updated.count !== 1)
      fail(409, "Tin đã được gia hạn hoặc thay đổi trạng thái");
    const renewal = await tx.donHang.create({
      data: {
        maThanhToan,
        maNguoiDung,
        maTinDang,
        maGoiTinDang,
        loaiDonHang: "GIA_HAN",
        trangThai: "DA_THANH_TOAN",
        giaGoc: plan.gia,
        soTienThanhToan: plan.gia,
        soNgay: plan.soNgay,
        ngayThanhToan: payment.ngayGiaoDich,
        ngayBatDau,
        ngayKetThuc,
      },
    });
    await tx.giaoDich.update({
      where: { maGiaoDich: payment.maGiaoDich, maDonHang: null },
      data: { maDonHang: renewal.maDonHang },
    });
    return renewal;
  });
  return res.json({ message: "Gia hạn tin đăng thành công", order });
};

export const handleRenewalError = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.renewalStatus)
    return res.status(error.renewalStatus).json({ message: error.message });
  if (["P2002", "P2025", "P2034"].includes(error.code))
    return res.status(409).json({
      message: "Giao dịch hoặc tin đăng đã thay đổi. Hãy kiểm tra lại.",
    });
  console.error("Lỗi gia hạn tin đăng", error.code);
  return res.status(500).json({ message: "Không thể xử lý gia hạn tin đăng" });
};
