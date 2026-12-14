import prisma from "../libs/prisma.js";

export const requirePackageAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: "Vui lòng đăng nhập" });
  const { maVaiTro, deletedAt, trangThai } = req.user;
  if (maVaiTro !== 2 || deletedAt || trangThai !== "HOAT_DONG") {
    return res
      .status(403)
      .json({ message: "Bạn không có quyền quản lý gói tin" });
  }
  return next();
};

const validNumber = (value, max) =>
  Number.isInteger(value) && value > 0 && value <= max;

const validatePackage = (data, partial = false) => {
  const { tenGoi, gia, soNgay, dangHoatDong } = data;
  if (
    partial &&
    [tenGoi, gia, soNgay, dangHoatDong].every((v) => v === undefined)
  ) {
    return "Chưa có thông tin cần cập nhật";
  }
  if (
    (!partial || tenGoi !== undefined) &&
    (typeof tenGoi !== "string" || !tenGoi.trim() || tenGoi.trim().length > 60)
  ) {
    return "Tên gói phải có từ 1 đến 60 ký tự";
  }
  if ((!partial || gia !== undefined) && !validNumber(gia, 4294967295)) {
    return "Giá gói phải là số nguyên từ 1 đến 4.294.967.295 đồng";
  }
  if ((!partial || soNgay !== undefined) && !validNumber(soNgay, 65535)) {
    return "Thời hạn phải là số nguyên từ 1 đến 65.535 ngày";
  }
  if (dangHoatDong !== undefined && typeof dangHoatDong !== "boolean") {
    return "Trạng thái hoạt động không hợp lệ";
  }
  return null;
};

const packageError = (res, error) => {
  if (error.code === "P2002") {
    return res.status(409).json({
      message: "Mã gói đã tồn tại. Bạn có thể bật lại gói đã ngừng bán.",
    });
  }
  if (error.code === "P2025") {
    return res.status(404).json({ message: "Không tìm thấy gói tin" });
  }
  console.error(error);
  return res
    .status(500)
    .json({ message: "Không thể xử lý yêu cầu quản lý gói tin" });
};

export const fetchPackages = async (req, res) => {
  try {
    const packages = await prisma.goiTinDang.findMany({
      orderBy: [
        { dangHoatDong: "desc" },
        { gia: "asc" },
        { maGoiTinDang: "asc" },
      ],
    });
    return res.status(200).json({ packages });
  } catch (error) {
    return packageError(res, error);
  }
};

export const createPackage = async (req, res) => {
  try {
    const { maGoi, tenGoi, gia, soNgay, dangHoatDong = true } = req.body ?? {};
    if (
      typeof maGoi !== "string" ||
      !/^[a-zA-Z][a-zA-Z0-9_]{0,19}$/.test(maGoi.trim())
    ) {
      return res.status(400).json({
        message:
          "Mã gói bắt đầu bằng chữ cái, tối đa 20 ký tự gồm chữ không dấu, số và dấu gạch dưới",
      });
    }
    const message = validatePackage(req.body);
    if (message) return res.status(400).json({ message });

    const record = await prisma.goiTinDang.create({
      data: {
        maGoi: maGoi.trim().toUpperCase(),
        tenGoi: tenGoi.trim(),
        gia,
        soNgay,
        dangHoatDong,
      },
    });
    return res
      .status(201)
      .json({ message: "Thêm gói tin thành công", package: record });
  } catch (error) {
    return packageError(res, error);
  }
};

export const updatePackage = async (req, res) => {
  try {
    const maGoiTinDang = Number(req.params.maGoiTinDang);
    if (!validNumber(maGoiTinDang, 2147483647)) {
      return res.status(400).json({ message: "ID gói tin không hợp lệ" });
    }
    const { maGoi, tenGoi, gia, soNgay, dangHoatDong } = req.body ?? {};
    const message = validatePackage(req.body ?? {}, true);
    if (message) return res.status(400).json({ message });

    if (maGoi !== undefined) {
      const current = await prisma.goiTinDang.findUnique({
        where: { maGoiTinDang },
      });
      if (!current)
        return res.status(404).json({ message: "Không tìm thấy gói tin" });
      if (maGoi !== current.maGoi) {
        return res.status(400).json({ message: "Không thể thay đổi mã gói" });
      }
    }
    const record = await prisma.goiTinDang.update({
      where: { maGoiTinDang },
      data: { tenGoi: tenGoi?.trim(), gia, soNgay, dangHoatDong },
    });
    return res
      .status(200)
      .json({ message: "Cập nhật gói tin thành công", package: record });
  } catch (error) {
    return packageError(res, error);
  }
};

export const deletePackage = async (req, res) => {
  try {
    const maGoiTinDang = Number(req.params.maGoiTinDang);
    if (!validNumber(maGoiTinDang, 2147483647)) {
      return res.status(400).json({ message: "ID gói tin không hợp lệ" });
    }
    await prisma.goiTinDang.update({
      where: { maGoiTinDang },
      data: { dangHoatDong: false },
    });
    return res.status(200).json({ message: "Đã ngừng bán gói tin" });
  } catch (error) {
    return packageError(res, error);
  }
};
