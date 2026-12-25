import { brokerFields, withBrokerStatus } from "../services/broker.service.js";
import {
  verificationFields,
  withVerification,
} from "../utils/post-verification.js";
import { v2 as cloudinary } from "cloudinary";
import { randomUUID } from "node:crypto";
import prisma from "../libs/prisma.js";
import {
  uploadVerificationFile,
  removeVerificationFiles,
} from "../middlewares/uploadVerifyPost.middleware.js";

const validId = (value) => {
  return (
    /^[1-9]\d*$/.test(String(value)) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) <= 2147483647
  );
};

const conflict = (message) => {
  return Object.assign(new Error(message), { status: 409 });
};

const sendError = (res, error, message) => {
  if (error.status === 404 || error.status === 409) {
    return res.status(error.status).json({ message: error.message });
  }
  if (error.code === "P2034")
    return res
      .status(409)
      .json({ message: "Dữ liệu vừa thay đổi. Vui lòng thử lại" });
  console.error(error);
  return res.status(500).json({ message });
};

const postFields = {
  maNguoiDung: true,
  trangThai: true,
  deletedAt: true,
  phienBanXacThuc: true,
  maGiayTo: true,
  giayToPhapLyKhac: true,
};
const visible = (post) => {
  return post && !post.deletedAt && post.trangThai === "DA_DUYET";
};

export const submitVerification = async (req, res) => {
  const uploaded = [];
  let request;
  try {
    if (!validId(req.params.maTinDang)) {
      return res.status(400).json({ message: "Mã tin đăng không hợp lệ" });
    }
    const maTinDang = Number(req.params.maTinDang);
    const maNguoiYeuCau = req.user.maNguoiDung;
    const legal = req.files?.hoSoPhapLy ?? [];
    const property = req.files?.batDongSan ?? [];
    const identity = [
      ...(req.files.cccdMatTruoc ?? []),
      ...(req.files.cccdMatSau ?? []),
    ];
    const post = await prisma.tinDang.findUnique({
      where: { maTinDang },
      select: postFields,
    });
    if (!visible(post))
      return res
        .status(404)
        .json({ message: "Không tìm thấy tin đăng đang hiển thị" });
    if (post.maNguoiDung !== maNguoiYeuCau)
      return res
        .status(403)
        .json({ message: "Chỉ chủ tin được yêu cầu xác thực" });
    const { maGiayTo, giayToPhapLyKhac } = post;
    if (!maGiayTo && !giayToPhapLyKhac?.trim())
      return res
        .status(400)
        .json({ message: "Tin đăng chưa có thông tin giấy tờ pháp lý" });
    if (
      req.body.maGiayTo !== undefined &&
      (!validId(req.body.maGiayTo) || Number(req.body.maGiayTo) !== maGiayTo)
    )
      return res
        .status(400)
        .json({ message: "Giấy tờ không khớp với tin đăng" });

    const existing = {
      maTinDang,
      OR: [
        { trangThai: "CHO_XU_LY" },
        { trangThai: "DA_XAC_THUC", phienBanTinLucGui: post.phienBanXacThuc },
      ],
    };
    if (
      await prisma.yeuCauXacThucTinDang.findFirst({
        where: existing,
        select: { maYeuCau: true },
      })
    ) {
      return res.status(409).json({
        message: "Tin đang chờ xác thực hoặc phiên bản này đã được xác thực",
      });
    }
    const folder = `Grestate/xac-thuc-tin-dang/${maTinDang}/${randomUUID()}`;
    const evidence = [];
    for (const file of [...legal, ...identity, ...property]) {
      const isLegal = file.fieldname === "hoSoPhapLy";
      const isProperty = file.fieldname === "batDongSan";
      const side =
        file.fieldname === "cccdMatTruoc" ? "CCCD mặt trước" : "CCCD mặt sau";
      const asset = await uploadVerificationFile(
        file,
        folder + (isLegal ? "/phap-ly" : isProperty ? "/thuc-te" : "/cccd"),
      );
      if (asset?.public_id) uploaded.push(asset);
      if (
        !asset?.public_id ||
        !asset.format ||
        !asset.bytes ||
        !["image", "video"].includes(asset.resource_type)
      ) {
        throw new Error("Cloudinary trả về metadata minh chứng không hợp lệ");
      }
      evidence.push({
        nhomMinhChung: isLegal
          ? "HO_SO_PHAP_LY"
          : isProperty
            ? "BAT_DONG_SAN_THUC_TE"
            : "CAN_CUOC_CONG_DAN",
        loaiTep: asset.resource_type === "video" ? "VIDEO" : "ANH",
        maGiayTo: isLegal ? maGiayTo : null,
        moTa: isLegal
          ? maGiayTo
            ? null
            : giayToPhapLyKhac.trim()
          : isProperty
            ? null
            : side,
        maTepCloudinary: asset.public_id,
        dinhDangTep: asset.format,
        dungLuongByte: BigInt(asset.bytes),
        thuTuHienThi: evidence.length,
      });
    }
    request = await prisma.$transaction(
      async (tx) => {
        const current = await tx.tinDang.findUnique({
          where: { maTinDang },
          select: postFields,
        });
        if (
          !visible(current) ||
          current.maNguoiDung !== maNguoiYeuCau ||
          current.maGiayTo !== maGiayTo ||
          current.giayToPhapLyKhac !== giayToPhapLyKhac ||
          current.phienBanXacThuc !== post.phienBanXacThuc
        ) {
          throw conflict(
            "Tin đã thay đổi trong khi gửi minh chứng. Vui lòng kiểm tra lại",
          );
        }
        if (
          await tx.yeuCauXacThucTinDang.findFirst({
            where: existing,
            select: { maYeuCau: true },
          })
        ) {
          throw conflict("Tin đã có yêu cầu chờ xử lý hoặc đã được xác thực");
        }
        return tx.yeuCauXacThucTinDang.create({
          data: {
            maTinDang,
            maNguoiYeuCau,
            phienBanTinLucGui: current.phienBanXacThuc,
            tuCachXacThuc: req.body.tuCachXacThuc,
            minhChungs: { create: evidence },
          },
          select: {
            maYeuCau: true,
            maTinDang: true,
            trangThai: true,
            ngayGui: true,
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    await removeVerificationFiles(uploaded);
    if (error.code === "P2002")
      return res
        .status(409)
        .json({ message: "Tin đã có yêu cầu đang chờ xử lý" });
    return sendError(res, error, "Gửi yêu cầu xác thực thất bại");
  }
  return res
    .status(201)
    .json({ message: "Đã gửi yêu cầu xác thực", yeuCau: request });
};

const validateDecision = (req, res, trangThai) => {
  if (req.user.maVaiTro !== 2) {
    res
      .status(403)
      .json({ message: "Chỉ quản trị viên được xử lý yêu cầu xác thực" });
    return false;
  }
  if (!validId(req.params.maYeuCau)) {
    res.status(400).json({ message: "Mã yêu cầu không hợp lệ" });
    return false;
  }
  const reason = req.body?.lyDoXuLy;
  if (
    reason != null &&
    (typeof reason !== "string" || reason.trim().length > 2000)
  ) {
    res
      .status(400)
      .json({ message: "Lý do xử lý phải là chuỗi tối đa 2000 ký tự" });
    return false;
  }
  if (trangThai === "TU_CHOI" && !reason?.trim()) {
    res.status(400).json({ message: "Vui lòng nhập lý do từ chối xác thực" });
    return false;
  }
  return true;
};

const recordDecision = async (tx, req, trangThai) => {
  const maYeuCau = Number(req.params.maYeuCau);
  const data = {
    trangThai,
    maNguoiXuLy: req.user.maNguoiDung,
    ngayXuLy: new Date(),
    lyDoXuLy: req.body?.lyDoXuLy?.trim() || null,
  };
  const result = await tx.yeuCauXacThucTinDang.updateMany({
    where: { maYeuCau, trangThai: "CHO_XU_LY" },
    data,
  });
  if (!result.count) {
    const exists = await tx.yeuCauXacThucTinDang.findUnique({
      where: { maYeuCau },
      select: { maYeuCau: true },
    });
    if (!exists)
      throw Object.assign(new Error("Không tìm thấy yêu cầu xác thực"), {
        status: 404,
      });
    throw conflict("Yêu cầu xác thực đã được xử lý");
  }
  return { maYeuCau, ...data };
};

export const acceptVerification = async (req, res) => {
  try {
    if (!validateDecision(req, res, "DA_XAC_THUC")) return;
    const yeuCau = await prisma.$transaction(
      async (tx) => {
        const current = await tx.yeuCauXacThucTinDang.findUnique({
          where: { maYeuCau: Number(req.params.maYeuCau) },
          select: {
            phienBanTinLucGui: true,
            maNguoiYeuCau: true,
            tinDang: { select: postFields },
          },
        });
        if (!current)
          throw Object.assign(new Error("Không tìm thấy yêu cầu xác thực"), {
            status: 404,
          });
        if (
          !visible(current.tinDang) ||
          current.tinDang.phienBanXacThuc !== current.phienBanTinLucGui ||
          current.tinDang.maNguoiDung !== current.maNguoiYeuCau
        ) {
          throw conflict(
            "Tin đã thay đổi hoặc không còn hiển thị. Vui lòng từ chối hồ sơ cũ",
          );
        }
        return recordDecision(tx, req, "DA_XAC_THUC");
      },
      { isolationLevel: "Serializable" },
    );
    return res
      .status(200)
      .json({ message: "Đã chấp nhận xác thực tin đăng", yeuCau });
  } catch (error) {
    return sendError(res, error, "Chấp nhận xác thực thất bại");
  }
};

export const rejectVerification = async (req, res) => {
  try {
    if (!validateDecision(req, res, "TU_CHOI")) return;
    const yeuCau = await prisma.$transaction((tx) =>
      recordDecision(tx, req, "TU_CHOI"),
    );
    return res
      .status(200)
      .json({ message: "Đã từ chối yêu cầu xác thực", yeuCau });
  } catch (error) {
    return sendError(res, error, "Từ chối xác thực thất bại");
  }
};

const queueFields = {
  tuCachXacThuc: true,
  maYeuCau: true,
  maTinDang: true,
  ngayGui: true,
  nguoiYeuCau: { select: { hoTen: true } },
  tinDang: { select: { tieuDe: true, ...verificationFields } },
};

export const listPendingVerifications = async (req, res) => {
  try {
    if (req.user?.maVaiTro !== 2)
      return res
        .status(403)
        .json({ message: "Chỉ quản trị viên được xem hồ sơ xác thực" });
    const trangThai = req.query.trangThai ?? "CHO_XU_LY";
    if (!["CHO_XU_LY", "DA_XAC_THUC", "TU_CHOI"].includes(trangThai)) {
      return res
        .status(400)
        .json({ message: "Trạng thái xác thực không hợp lệ" });
    }
    const requests = await prisma.yeuCauXacThucTinDang.findMany({
      where: { trangThai },
      orderBy: [{ ngayGui: "asc" }, { maYeuCau: "asc" }],
      select: {
        ...queueFields,
        nguoiYeuCau: {
          select: { hoTen: true, soDienThoai: true, anhDaiDienUrl: true, ...brokerFields() },
        },
        tinDang: {
          select: {
            ...queueFields.tinDang.select,
            giaNiemYet: true,
            dienTich: true,
            hinhAnhTinDangs: {
              orderBy: [{ thuTuHienThi: "asc" }, { maHinhAnh: "asc" }],
              take: 1,
              select: { hinhAnhUrl: true },
            },
          },
        },
        _count: { select: { minhChungs: true } },
        minhChungs: {
          where: { nhomMinhChung: "HO_SO_PHAP_LY" },
          orderBy: { thuTuHienThi: "asc" },
          take: 1,
          select: { moTa: true, giayTo: { select: { tenGiayTo: true } } },
        },
      },
    });
    return res.set("Cache-Control", "private, no-store").json({
      requests: requests.map(({ _count, nguoiYeuCau, tinDang, ...request }) => {
        const phone = nguoiYeuCau.soDienThoai?.replace(/\D/g, "");
        return {
          ...request,
          soTep: _count.minhChungs,
          nguoiYeuCau: {
            hoTen: nguoiYeuCau.hoTen,
            anhDaiDienUrl: nguoiYeuCau.anhDaiDienUrl,
            isProfessionalBroker: withBrokerStatus(nguoiYeuCau).isProfessionalBroker,
            maskedPhone:
              phone?.length >= 9
                ? `${phone.slice(0, 4)} *** ${phone.slice(-3)}`
                : null,
          },
          tinDang: withVerification(tinDang),
        };
      }),
    });
  } catch (error) {
    return sendError(res, error, "Không thể tải danh sách chờ xác thực");
  }
};

export const getPendingVerification = async (req, res) => {
  try {
    if (req.user?.maVaiTro !== 2)
      return res
        .status(403)
        .json({ message: "Chỉ quản trị viên được xem minh chứng" });
    if (!validId(req.params.maYeuCau))
      return res.status(400).json({ message: "Mã yêu cầu không hợp lệ" });
    const request = await prisma.yeuCauXacThucTinDang.findFirst({
      where: { maYeuCau: Number(req.params.maYeuCau) },
      select: {
        ...queueFields,
        trangThai: true,
        lyDoXuLy: true,
        phienBanTinLucGui: true,
        maNguoiYeuCau: true,
        tinDang: {
          select: {
            ...postFields,
            ...verificationFields,
            tieuDe: true,
            diaChiChiTiet: true,
            hinhAnhTinDangs: {
              orderBy: [
                { laAnhDaiDien: "desc" },
                { thuTuHienThi: "asc" },
                { maHinhAnh: "asc" },
              ],
              take: 1,
              select: { hinhAnhUrl: true },
            },
          },
        },
        minhChungs: {
          orderBy: [{ thuTuHienThi: "asc" }, { maMinhChung: "asc" }],
          select: {
            maMinhChung: true,
            nhomMinhChung: true,
            loaiTep: true,
            moTa: true,
            giayTo: { select: { tenGiayTo: true } },
            maTepCloudinary: true,
            dinhDangTep: true,
          },
        },
      },
    });
    if (!request)
      return res.status(404).json({ message: "Hồ sơ không tồn tại" });
    const expiresAt = Math.floor(Date.now() / 1000) + 900;
    const minhChungs = request.minhChungs.map(
      ({ maTepCloudinary, dinhDangTep, ...file }) => ({
        ...file,
        url: cloudinary.utils.private_download_url(
          maTepCloudinary,
          dinhDangTep,
          {
            resource_type: file.loaiTep === "VIDEO" ? "video" : "image",
            type: "authenticated",
            expires_at: expiresAt,
            attachment: false,
            secure: true,
          },
        ),
      }),
    );
    const coTheXacThuc =
      request.trangThai === "CHO_XU_LY" &&
      visible(request.tinDang) &&
      request.tinDang.phienBanXacThuc === request.phienBanTinLucGui &&
      request.tinDang.maNguoiDung === request.maNguoiYeuCau;
    return res
      .set("Cache-Control", "private, no-store")
      .json({
        yeuCau: {
          ...request,
          tinDang: withVerification(request.tinDang),
          minhChungs,
          coTheXacThuc,
        },
      });
  } catch (error) {
    return sendError(res, error, "Không thể tải minh chứng xác thực");
  }
};
