import prisma from "../libs/prisma.js";
import {
  checkBrokerEligibility,
  vietnamDate,
} from "../services/broker.service.js";
import { uploadBrokerFiles } from "../middlewares/uploadBroker.middleware.js";
import { removeVerificationFiles } from "../middlewares/uploadVerifyPost.middleware.js";

export const getBrokerEligibility = async (req, res) => {
  res.set("Cache-Control", "private, no-store");
  try {
    const result = await checkBrokerEligibility(prisma, req.user.maNguoiDung);
    if (!result)
      return res.status(403).json({ message: "Tài khoản không hoạt động" });
    return res.json(result);
  } catch (error) {
    console.error("Broker eligibility failed", error.code);
    return res
      .status(500)
      .json({ message: "Không thể kiểm tra điều kiện đăng ký" });
  }
};

const parseApplication = (body, today) => {
  const { gioiThieu, ngayCapChungChi, thoiHanChungChi, dongY } = body;
  if (
    dongY !== "true" ||
    (gioiThieu != null &&
      (typeof gioiThieu !== "string" || gioiThieu.trim().length > 1000))
  )
    return null;
  if (
    typeof ngayCapChungChi !== "string" ||
    !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(ngayCapChungChi) ||
    typeof thoiHanChungChi !== "string" ||
    !/^[1-9]\d{0,3}$/.test(thoiHanChungChi)
  )
    return null;
  const issued = new Date(ngayCapChungChi + "T00:00:00Z");
  if (
    !Number.isFinite(issued.getTime()) ||
    issued.toISOString().slice(0, 10) !== ngayCapChungChi ||
    issued > today
  )
    return null;
  const years = Number(thoiHanChungChi);
  const expiry = new Date(issued);
  expiry.setUTCFullYear(issued.getUTCFullYear() + years);

  if (expiry.getUTCMonth() !== issued.getUTCMonth()) expiry.setUTCDate(0);
  if (expiry < today || expiry.getUTCFullYear() > 9999) return null;
  return {
    gioiThieu: gioiThieu?.trim() || null,
    ngayCapChungChi: issued,
    thoiHanChungChi: years,
  };
};

export const submitBrokerApplication = async (req, res) => {
  const { maNguoiDung } = req.user;
  const ngayDongY = new Date();
  const data = parseApplication(req.body, vietnamDate(ngayDongY));
  if (!data)
    return res.status(400).json({
      message:
        "Kiểm tra giới thiệu, ngày cấp, thời hạn chứng chỉ và cam kết đăng ký",
    });
  const uploaded = [];
  let hoSo;
  try {
    const eligibility = await checkBrokerEligibility(prisma, maNguoiDung);
    if (!eligibility?.coTheDangKy)
      return res.status(409).json({
        message: "Chưa đủ điều kiện hoặc đã có hồ sơ hiện tại",
        eligibility,
      });
    const evidence = await uploadBrokerFiles(req.brokerEvidence, uploaded);
    hoSo = await prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const today = vietnamDate(now);
        const current = await checkBrokerEligibility(tx, maNguoiDung, now);
        if (!current?.coTheDangKy || !parseApplication(req.body, today))
          throw Object.assign(new Error("Eligibility changed"), {
            code: "BROKER_CONFLICT",
          });
        await tx.hoSoMoiGioi.updateMany({
          where: {
            maNguoiDung,
            danhDauHienTai: 1,
            ngayHetHanChungChi: { lt: today },
          },
          data: { trangThai: "HET_HAN" },
        });
        return tx.hoSoMoiGioi.create({
          data: {
            ...data,
            maNguoiDung,
            ngayDongY,
            minhChungs: { create: evidence },
          },
          select: {
            maHoSo: true,
            trangThai: true,
            ngayGui: true,
            ngayHetHanChungChi: true,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    await removeVerificationFiles(uploaded);
    if (["BROKER_CONFLICT", "P2002", "P2034"].includes(error.code))
      return res.status(409).json({
        message: "Hồ sơ hoặc điều kiện đã thay đổi. Vui lòng kiểm tra lại.",
      });
    console.error("Broker submission failed", error.code);
    return res.status(500).json({ message: "Không thể gửi hồ sơ môi giới" });
  }
  return res.status(201).json({ hoSo });
};
