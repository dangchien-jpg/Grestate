import { timingSafeEqual } from "node:crypto";
import {
  getWelcomeBenefits,
  getPaymentReference,
  findPayment,
} from "../services/post-payment.service.js";
import prisma from "../libs/prisma.js";

export const getPostPackages = async (req, res) => {
  try {
    const packages = await prisma.goiTinDang.findMany({
      where: { dangHoatDong: true },
      orderBy: { gia: "asc" },
      select: {
        maGoiTinDang: true,
        maGoi: true,
        tenGoi: true,
        gia: true,
        soNgay: true,
      },
    });

    return res.status(200).json({ packages });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Lỗi khi lấy danh sách gói tin" });
  }
};

export const getPostingBenefits = async (req, res) => {
  try {
    const { maNguoiDung, emailDaXacThuc } = req.user;
    const { tongLuotMienPhi, soLuotConLai } = await getWelcomeBenefits(
      prisma,
      maNguoiDung,
    );
    return res.status(200).json({
      maGoiApDung: "THUONG",
      emailDaXacThuc,
      tongLuotMienPhi,
      soLuotConLai,
      coTheSuDung: emailDaXacThuc && soLuotConLai > 0,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Lỗi khi lấy ưu đãi đăng tin" });
  }
};

export const getConfig = () => {
  const bank = process.env.SEPAY_BANK_CODE?.trim();
  const account = process.env.SEPAY_ACCOUNT_NUMBER?.trim();
  const key = process.env.SEPAY_WEBHOOK_API_KEY?.trim();
  const mode = process.env.SEPAY_TEST_MODE?.trim();
  if (!bank || !account || !key || !["true", "false"].includes(mode))
    return null;
  return { bank, account, key, test: mode === "true" };
};

const getQuote = async (req) => {
  const maGoiTinDang = Number(req.params.id);
  if (
    !Number.isInteger(maGoiTinDang) ||
    maGoiTinDang < 1 ||
    maGoiTinDang > 2147483647
  )
    return null;
  const goi = await prisma.goiTinDang.findFirst({
    where: { maGoiTinDang, dangHoatDong: true },
  });
  if (!goi?.gia) return null;
  const maThanhToan = await getPaymentReference(
    prisma,
    req.user.maNguoiDung,
    goi,
  );
  const paid = Boolean(await findPayment(prisma, maThanhToan, goi.gia));
  return { maGoiTinDang, maThanhToan, soTienThanhToan: goi.gia, paid };
};

const paymentError = (res, error) => {
  console.error("Lỗi xử lý thanh toán", error.code);
  return res.status(500).json({ message: "Không thể xử lý thanh toán" });
};

export const getPaymentInfo = async (req, res) => {
  try {
    const config = getConfig();
    if (!config)
      return res.status(503).json({ message: "Chưa cấu hình SePay" });
    const order = await getQuote(req);
    if (!order)
      return res.status(404).json({ message: "Gói tin không khả dụng" });
    res.set("Cache-Control", "no-store");
    return res.json(buildPaymentInfo(config, order));
  } catch (error) {
    return paymentError(res, error);
  }
};

export const buildPaymentInfo = (config, order) => {
  const bankCode = config.bank.toUpperCase() === "MB" ? "MBBank" : config.bank;
  const description = "Thanh toan don hang " + order.maThanhToan;
  const params = new URLSearchParams({
    acc: config.account,
    bank: bankCode,
    amount: String(order.soTienThanhToan),
    des: description,
    template: "compact",
  });
  return {
    order,
    bankCode,
    description,
    accountName: process.env.SEPAY_ACCOUNT_NAME?.trim() || null,
    accountNumber: config.account,
    testMode: config.test,
    qrUrl: "https://vietqr.app/img?" + params,
  };
};

export const getPaymentStatus = async (req, res) => {
  try {
    if (!getConfig())
      return res.status(503).json({ message: "Chưa cấu hình SePay" });
    const quote = await getQuote(req);
    if (!quote || quote.maThanhToan !== req.query.code) {
      return res.status(409).json({ message: "Mã thanh toán đã thay đổi" });
    }
    res.set("Cache-Control", "no-store");
    return res.json({ paid: quote.paid });
  } catch (error) {
    return paymentError(res, error);
  }
};

export const handleSePayWebhook = async (req, res) => {
  const config = getConfig();
  if (!config) return res.status(503).json({ success: false });
  const token = req.get("authorization")?.match(/^Apikey\s+(.+)$/i)?.[1];
  const actual = Buffer.from(token ?? "");
  const expected = Buffer.from(config.key);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return res.status(401).json({ success: false });
  }

  const {
    id,
    accountNumber,
    transferType,
    transferAmount,
    transactionDate,
    content,
    code,
  } = req.body ?? {};
  const ack = () => res.status(201).json({ success: true });
  if (transferType !== "in" || String(accountNumber) !== config.account)
    return ack();
  const ngayGiaoDich = transactionDate
    ? new Date(String(transactionDate).replace(" ", "T") + "+07:00")
    : new Date();
  const soTien = Number(transferAmount);
  if (
    !/^[1-9]\d{0,63}$/.test(String(id)) ||
    !Number.isInteger(soTien) ||
    soTien <= 0 ||
    soTien > 4294967295 ||
    !Number.isFinite(ngayGiaoDich.getTime())
  ) {
    return res.status(400).json({ success: false });
  }
  const matches =
    String(content || code || "")
      .toUpperCase()
      .match(/GRE[0-9]{15}(?![0-9])/g) ?? [];
  if (new Set(matches).size !== 1) return ack();
  try {
    await prisma.giaoDich.create({
      data: {
        maThanhToan: matches[0],
        maGiaoDichSePay: String(id),
        laGiaoDichThu: config.test,
        soTien,
        ngayGiaoDich,
        noiDung: String(content ?? ""),
      },
    });
    return ack();
  } catch (error) {
    if (error.code === "P2002") return ack();
    return paymentError(res, error);
  }
};
