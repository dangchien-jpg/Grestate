import multer from "multer";
import { uploadPostFromBuffer } from "./uploadPost.middleware.js";
import { v2 as cloudinary } from "cloudinary";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const videoTypes = ["video/mp4", "video/webm", "video/quicktime"];
const receive = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 8,
    fileSize: 20 * 1024 * 1024,
    fields: 2,
    fieldSize: 8192,
    parts: 11,
  },
  fileFilter: (_req, file, done) => {
    const allowed =
      imageTypes.includes(file.mimetype) ||
      (file.fieldname === "batDongSan" && videoTypes.includes(file.mimetype));
    done(
      allowed ? null : new Error("Định dạng minh chứng không hợp lệ"),
      allowed,
    );
  },
}).fields([
  { name: "hoSoPhapLy", maxCount: 6 },
  { name: "batDongSan", maxCount: 6 },
  { name: "cccdMatTruoc", maxCount: 1 },
  { name: "cccdMatSau", maxCount: 1 },
]);

export const validateEvidence = (role, files = {}) => {
  if (!["CHINH_CHU", "MOI_GIOI"].includes(role))
    return "Vui lòng chọn tư cách xác thực";
  if (!files.hoSoPhapLy?.length) return "Vui lòng gửi ảnh giấy tờ pháp lý";
  if (
    Object.values(files)
      .flat()
      .some((file) => !file.size)
  )
    return "Tệp minh chứng không được rỗng";
  const front = files.cccdMatTruoc?.[0];
  const back = files.cccdMatSau?.[0];
  if (role === "CHINH_CHU") {
    if (files.batDongSan?.length)
      return "Hồ sơ chính chủ chỉ nhận giấy tờ pháp lý và CCCD";
    if (!front || !back) return "Cần ảnh mặt trước và mặt sau CCCD";
    if (front.buffer.equals(back.buffer))
      return "Hai mặt CCCD phải là hai ảnh khác nhau";
  } else {
    if (front || back) return "Hồ sơ môi giới không nhận CCCD";
    if (!files.batDongSan?.length) return "Vui lòng gửi ảnh hoặc video thực tế";
  }
  return null;
};

export const receiveVerificationFiles = (req, res, next) => {
  if (!req.is("multipart/form-data")) {
    return res
      .status(400)
      .json({ message: "Vui lòng gửi minh chứng bằng multipart/form-data" });
  }
  receive(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        message:
          error instanceof multer.MulterError
            ? "Tệp hoặc trường không hợp lệ. Tối đa 8 tệp, 6 tệp mỗi nhóm và 20 MB mỗi tệp"
            : "Giấy tờ và CCCD nhận JPG, PNG, WebP. Ảnh/video thực tế nhận thêm MP4, WebM, MOV",
      });
    }
    const message = validateEvidence(req.body.tuCachXacThuc, req.files);
    if (message) return res.status(400).json({ message });
    next();
  });
};

export const uploadVerificationFile = (file, folder) => {
  const video = videoTypes.includes(file.mimetype);
  return uploadPostFromBuffer(file.buffer, {
    folder,
    type: "authenticated",
    resource_type: video ? "video" : "image",
    allowed_formats: video
      ? ["mp4", "webm", "mov"]
      : ["jpg", "jpeg", "png", "webp"],
  });
};

export const removeVerificationFiles = async (files) => {
  for (const file of files) {
    try {
      const result = await cloudinary.uploader.destroy(file.public_id, {
        resource_type: file.resource_type,
        type: "authenticated",
      });
      if (!["ok", "not found"].includes(result.result))
        console.error("Không thể dọn tệp xác thực", file.public_id);
    } catch (error) {
      console.error(
        "Không thể dọn tệp xác thực",
        file.public_id,
        error.message,
      );
    }
  }
};
