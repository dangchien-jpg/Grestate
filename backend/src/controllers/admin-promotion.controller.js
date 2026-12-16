import prisma from "../libs/prisma.js";

export const requirePromotionAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Vui lòng đăng nhập" });
  const { maVaiTro, deletedAt, trangThai } = req.user;
  if (maVaiTro !== 2 || deletedAt || trangThai !== "HOAT_DONG")
    return res
      .status(403)
      .json({ message: "Bạn không có quyền quản lý ưu đãi" });
  return next();
};

const include = {
  goiTinDang: {
    select: { maGoi: true, tenGoi: true, gia: true, dangHoatDong: true },
  },
  _count: { select: { luotSuDungs: true } },
};

const invalid = (message) => {
  throw Object.assign(new Error(message), { code: "INVALID_PROMOTION" });
};

const positiveInt = (value, max) =>
  Number.isInteger(value) && value > 0 && value <= max;

const getId = (req) => {
  const id = Number(req.params.maUuDai);
  if (!positiveInt(id, 2147483647)) invalid("Mã ưu đãi không hợp lệ");
  return id;
};

const parseDate = (value) => {
  if (value instanceof Date) return value;
  if (
    typeof value !== "string" ||
    !/^[1-9]\d{3}-\d{2}-\d{2}(T.*)?$/.test(value)
  )
    invalid("Ngày không hợp lệ");
  const date = new Date(value);
  const day = new Date(value.slice(0, 10));
  if (
    !Number.isFinite(date.getTime()) ||
    !Number.isFinite(day.getTime()) ||
    day.toISOString().slice(0, 10) !== value.slice(0, 10)
  )
    invalid("Ngày không hợp lệ");
  return date;
};

const preparePromotion = async (body, current) => {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    !Object.keys(body).length
  )
    invalid("Thiếu thông tin ưu đãi");
  const {
    maChuongTrinh,
    tenUuDai,
    moTa = null,
    maGoiTinDang,
    doiTuong,
    loaiGiamGia,
    giaTriGiam,
    soLuotMoiNguoi,
    dangHoatDong = true,
    ngayBatDau = new Date(),
    ngayKetThuc = null,
  } = { ...current, ...body };
  if (
    typeof maChuongTrinh !== "string" ||
    !/^[a-z][a-z0-9_]{0,39}$/i.test(maChuongTrinh.trim())
  )
    invalid(
      "Mã chương trình bắt đầu bằng chữ, tối đa 40 ký tự chữ, số hoặc gạch dưới",
    );
  const code = maChuongTrinh.trim().toUpperCase();
  if (current && code !== current.maChuongTrinh)
    invalid("Không thể đổi mã chương trình");
  if (
    typeof tenUuDai !== "string" ||
    !tenUuDai.trim() ||
    tenUuDai.trim().length > 150
  )
    invalid("Tên ưu đãi phải có từ 1 đến 150 ký tự");
  if (
    moTa !== null &&
    (typeof moTa !== "string" || Buffer.byteLength(moTa) > 65535)
  )
    invalid("Mô tả không hợp lệ");
  if (!["NGUOI_MOI", "TAT_CA"].includes(doiTuong))
    invalid("Đối tượng không hợp lệ");
  if (!["PHAN_TRAM", "SO_TIEN"].includes(loaiGiamGia))
    invalid("Loại giảm giá không hợp lệ");
  if (!positiveInt(soLuotMoiNguoi, 65535))
    invalid("Số lượt phải từ 1 đến 65.535");
  if (typeof dangHoatDong !== "boolean") invalid("Trạng thái không hợp lệ");
  const start = parseDate(ngayBatDau);
  const end = ngayKetThuc === null ? null : parseDate(ngayKetThuc);
  if (
    end &&
    Math.floor(end.getTime() / 1000) <= Math.floor(start.getTime() / 1000)
  )
    invalid("Ngày kết thúc phải sau ngày bắt đầu");
  if (!positiveInt(maGoiTinDang, 2147483647)) invalid("Mã gói không hợp lệ");
  const goi = await prisma.goiTinDang.findUnique({ where: { maGoiTinDang } });
  if (!goi) invalid("Gói đăng tin không tồn tại");
  if (!positiveInt(giaTriGiam, loaiGiamGia === "PHAN_TRAM" ? 100 : goi.gia))
    invalid(
      "Mức giảm phải là số nguyên dương và không vượt quá 100% hoặc giá gói",
    );
  if (
    code === "WELCOME" &&
    (goi.maGoi !== "THUONG" ||
      doiTuong !== "NGUOI_MOI" ||
      loaiGiamGia !== "PHAN_TRAM" ||
      giaTriGiam !== 100)
  )
    invalid("WELCOME dành cho người mới, miễn phí 100% gói Thường");
  return {
    maChuongTrinh: code,
    tenUuDai: tenUuDai.trim(),
    moTa: moTa?.trim() || null,
    maGoiTinDang,
    doiTuong,
    loaiGiamGia,
    giaTriGiam,
    soLuotMoiNguoi,
    ngayBatDau: start,
    ngayKetThuc: end,
    dangHoatDong,
  };
};

export const fetchPromotions = async (req, res) => {
  const promotions = await prisma.chuongTrinhUuDai.findMany({
    include,
    orderBy: [{ dangHoatDong: "desc" }, { maUuDai: "desc" }],
  });
  return res.json({ promotions });
};

export const fetchPromotionDetail = async (req, res) => {
  const promotion = await prisma.chuongTrinhUuDai.findUniqueOrThrow({
    where: { maUuDai: getId(req) },
    include,
  });
  return res.json({ promotion });
};

export const createPromotion = async (req, res) => {
  const data = await preparePromotion(req.body);
  const promotion = await prisma.chuongTrinhUuDai.create({ data, include });
  return res.status(201).json({ promotion });
};

export const updatePromotion = async (req, res) => {
  const where = { maUuDai: getId(req) };
  const current = await prisma.chuongTrinhUuDai.findUniqueOrThrow({ where });
  const data = await preparePromotion(req.body, current);
  const promotion = await prisma.chuongTrinhUuDai.update({
    where,
    data,
    include,
  });
  return res.json({ promotion });
};

export const setPromotionStatus = async (req, res) => {
  const { dangHoatDong } = req.body ?? {};
  if (typeof dangHoatDong !== "boolean") invalid("Trạng thái không hợp lệ");
  const promotion = await prisma.chuongTrinhUuDai.update({
    where: { maUuDai: getId(req) },
    data: { dangHoatDong },
    include,
  });
  return res.json({ promotion });
};

export const handlePromotionError = (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === "INVALID_PROMOTION")
    return res.status(400).json({ message: error.message });
  if (error.code === "P2002")
    return res.status(409).json({ message: "Mã chương trình đã tồn tại" });
  if (error.code === "P2025")
    return res.status(404).json({ message: "Không tìm thấy ưu đãi" });
  if (error.code === "P2003")
    return res.status(409).json({ message: "Gói đăng tin không còn tồn tại" });
  console.error(error);
  return res
    .status(500)
    .json({ message: "Không thể xử lý yêu cầu quản lý ưu đãi" });
};
