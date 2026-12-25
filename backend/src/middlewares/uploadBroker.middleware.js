import multer from "multer";
import { randomUUID } from "node:crypto";
import { uploadPostFromBuffer } from "./uploadPost.middleware.js";

const types = {
  cccdMatTruoc: "CCCD_MAT_TRUOC",
  cccdMatSau: "CCCD_MAT_SAU",
  chungChi: "CHUNG_CHI_HANH_NGHE",
};

const receive = multer({
  storage: multer.memoryStorage(),
  limits: {
    files: 3,
    fields: 4,
    parts: 8,
    fileSize: 10 * 1024 * 1024,
    fieldSize: 4096,
  },
}).fields(Object.keys(types).map((name) => ({ name, maxCount: 1 })));

const detectFormat = (buffer) => {
  const header = buffer.subarray(0, 12).toString("hex");
  if (header.startsWith("ffd8ff")) return "jpg";
  if (header.startsWith("89504e470d0a1a0a")) return "png";
  if (/^52494646.{8}57454250/.test(header)) return "webp";
  if (
    header.startsWith("255044462d") &&
    buffer.subarray(-1024).includes("%%EOF")
  )
    return "pdf";
  return null;
};

export const receiveBrokerFiles = (req, res, next) => {
  if (!req.is("multipart/form-data"))
    return res
      .status(400)
      .json({ message: "Vui lòng gửi hồ sơ bằng multipart/form-data" });
  receive(req, res, (error) => {
    const fail = (message) => res.status(400).json({ message });
    if (error)
      return fail("Mỗi loại minh chứng chỉ nhận một tệp, tối đa 10 MB/tệp");
    const evidence = [];
    for (const [name, loaiMinhChung] of Object.entries(types)) {
      const file = req.files?.[name]?.[0];
      if (!file?.size)
        return fail("Cần đủ hai mặt CCCD và chứng chỉ hành nghề");
      const format = detectFormat(file.buffer);
      const mime =
        format === "pdf"
          ? "application/pdf"
          : format === "jpg"
            ? "image/jpeg"
            : "image/" + format;
      if (
        !format ||
        file.mimetype !== mime ||
        (format === "pdf" && name !== "chungChi")
      )
        return fail(
          "CCCD nhận JPG, PNG, WebP. Chứng chỉ nhận thêm PDF. Hãy kiểm tra định dạng tệp.",
        );
      if (evidence.some((item) => item.buffer.equals(file.buffer)))
        return fail("Ba minh chứng phải là các tệp khác nhau");
      evidence.push({ loaiMinhChung, format, buffer: file.buffer });
    }
    req.brokerEvidence = evidence;
    next();
  });
};

export const uploadBrokerFiles = async (evidence, uploaded) => {
  const folder = "Grestate/ho-so-moi-gioi/" + randomUUID();
  const rows = [];
  for (const { buffer, loaiMinhChung, format } of evidence) {
    const asset = await uploadPostFromBuffer(buffer, {
      folder,
      type: "authenticated",
      resource_type: "image",
      allowed_formats: [format],
    });
    if (asset?.public_id) uploaded.push(asset);
    if (
      !asset?.public_id ||
      asset.type !== "authenticated" ||
      asset.format !== format ||
      !asset.bytes ||
      asset.bytes > 10 * 1024 * 1024
    )
      throw new Error("Invalid broker upload");
    rows.push({
      loaiMinhChung,
      maTepCloudinary: asset.public_id,
      dinhDangTep: asset.format,
      dungLuongByte: BigInt(asset.bytes),
    });
  }
  return rows;
};
