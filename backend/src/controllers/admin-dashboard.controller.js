import { publicPostWhere } from "../utils/post-visibility.js";
import prisma from "../libs/prisma.js";
import { vietnamDate } from "../services/broker.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

const getDashboardDateRange = (query) => {
  const today = new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 10);
  const parseDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return null;
    }
    const date = new Date(value + "T00:00:00.000Z");
    if (
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      return null;
    }
    return date;
  };
  const end = parseDate(query.endDate === undefined ? today : query.endDate);
  if (!end) return null;
  const start =
    query.startDate === undefined
      ? new Date(end.getTime() - 29 * DAY_MS)
      : parseDate(query.startDate);
  if (!start) return null;
  const days = (end.getTime() - start.getTime()) / DAY_MS + 1;
  if (days < 1 || days > 90) return null;
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    start: new Date(start.getTime() - VN_OFFSET_MS),
    endExclusive: new Date(end.getTime() + DAY_MS - VN_OFFSET_MS),
    days,
  };
};

export const fetchDashboardOverview = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Vui lòng đăng nhập" });
    }
    if (
      req.user.maVaiTro !== 2 ||
      req.user.deletedAt ||
      req.user.trangThai !== "HOAT_DONG"
    ) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền xem dashboard" });
    }
    const range = getDashboardDateRange(req.query);
    if (!range) {
      return res.status(400).json({
        message:
          "Khoảng ngày không hợp lệ. Dùng YYYY-MM-DD, ngày bắt đầu không sau ngày kết thúc và tối đa 90 ngày",
      });
    }
    const now = new Date();
    const [
      publishedPosts,
      pendingPosts,
      overduePendingPosts,
      pendingReports,
      newUsers,
    ] = await prisma.$transaction([
      prisma.tinDang.count({
        where: publicPostWhere(),
      }),
      prisma.tinDang.count({
        where: { deletedAt: null, trangThai: "CHO_KIEM_DUYET" },
      }),
      prisma.tinDang.count({
        where: {
          deletedAt: null,
          trangThai: "CHO_KIEM_DUYET",
          createdAt: { lt: new Date(now.getTime() - DAY_MS) },
        },
      }),
      prisma.phanAnhTinDang.count({
        where: { trangThai: { in: ["CHO_XU_LY", "DANG_XU_LY"] } },
      }),
      prisma.nguoiDung.count({
        where: {
          deletedAt: null,
          createdAt: { gte: range.start, lt: range.endExclusive },
        },
      }),
    ]);
    return res.status(200).json({
      overview: {
        publishedPosts,
        pendingPosts,
        overduePendingPosts,
        pendingReports,
        newUsers,
      },
      startDate: range.startDate,
      endDate: range.endDate,
      timeZone: "Asia/Ho_Chi_Minh",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Lấy thống kê tổng quan thất bại" });
  }
};

export const fetchDashboardPostTrend = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Vui lòng đăng nhập" });
    }
    if (
      req.user.maVaiTro !== 2 ||
      req.user.deletedAt ||
      req.user.trangThai !== "HOAT_DONG"
    ) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền xem dashboard" });
    }
    const range = getDashboardDateRange(req.query);
    if (!range) {
      return res.status(400).json({
        message:
          "Khoảng ngày không hợp lệ. Dùng YYYY-MM-DD, ngày bắt đầu không sau ngày kết thúc và tối đa 90 ngày",
      });
    }
    const counts = await prisma.$transaction(
      Array.from({ length: range.days }, (_, index) =>
        prisma.tinDang.count({
          where: {
            deletedAt: null,
            createdAt: {
              gte: new Date(range.start.getTime() + index * DAY_MS),
              lt: new Date(range.start.getTime() + (index + 1) * DAY_MS),
            },
          },
        }),
      ),
    );
    const data = counts.map((count, index) => ({
      date: new Date(range.start.getTime() + VN_OFFSET_MS + index * DAY_MS)
        .toISOString()
        .slice(0, 10),
      count,
    }));
    return res.status(200).json({
      data,
      startDate: range.startDate,
      endDate: range.endDate,
      timeZone: "Asia/Ho_Chi_Minh",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Lấy biểu đồ tin đăng thất bại" });
  }
};

export const fetchDashboardPostStatuses = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Vui lòng đăng nhập" });
    }
    if (
      req.user.maVaiTro !== 2 ||
      req.user.deletedAt ||
      req.user.trangThai !== "HOAT_DONG"
    ) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền xem dashboard" });
    }
    const filtered =
      req.query.startDate !== undefined || req.query.endDate !== undefined;
    const range = filtered ? getDashboardDateRange(req.query) : null;
    if (filtered && !range)
      return res.status(400).json({ message: "Khoảng ngày không hợp lệ" });
    const groups = await prisma.tinDang.groupBy({
      by: ["trangThai"],
      where: range
        ? {
            deletedAt: null,
            createdAt: { gte: range.start, lt: range.endExclusive },
          }
        : { deletedAt: null },
      _count: { _all: true },
      orderBy: { trangThai: "asc" },
    });
    const counts = new Map(
      groups.map((group) => [group.trangThai, group._count._all]),
    );
    const statuses = new Set([
      "CHO_KIEM_DUYET",
      "DA_DUYET",
      "TU_CHOI",
      "BI_GO",
      "HET_HAN",
      "DA_AN",
      ...counts.keys(),
    ]);
    const data = [...statuses].map((status) => ({
      status,
      count: counts.get(status) ?? 0,
    }));
    return res.status(200).json({
      data,
      total: data.reduce((sum, item) => sum + item.count, 0),
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Lấy thống kê trạng thái tin đăng thất bại" });
  }
};

export const fetchDashboardTopLocations = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Vui lòng đăng nhập" });
    }
    if (
      req.user.maVaiTro !== 2 ||
      req.user.deletedAt ||
      req.user.trangThai !== "HOAT_DONG"
    ) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền xem dashboard" });
    }
    const filtered =
      req.query.startDate !== undefined || req.query.endDate !== undefined;
    const range = filtered ? getDashboardDateRange(req.query) : null;
    if (filtered && !range)
      return res.status(400).json({ message: "Khoảng ngày không hợp lệ" });
    const groups = await prisma.tinDang.groupBy({
      by: ["maPhuongXa"],
      where: range
        ? {
            deletedAt: null,
            createdAt: { gte: range.start, lt: range.endExclusive },
          }
        : publicPostWhere(),
      _count: { _all: true },
    });
    if (groups.length === 0) {
      return res.status(200).json({ data: [] });
    }
    const wards = await prisma.phuongXa.findMany({
      where: { maPhuongXa: { in: groups.map((group) => group.maPhuongXa) } },
      select: {
        maPhuongXa: true,
        tinhThanh: { select: { maTinhThanh: true, tenTinhThanh: true } },
      },
    });
    const wardMap = new Map(
      wards.map((ward) => [ward.maPhuongXa, ward.tinhThanh]),
    );
    const totals = new Map();
    for (const group of groups) {
      const province = wardMap.get(group.maPhuongXa);
      if (!province) continue;
      const item = totals.get(province.maTinhThanh) ?? {
        ...province,
        count: 0,
      };
      item.count += group._count._all;
      totals.set(province.maTinhThanh, item);
    }
    const data = [...totals.values()]
      .sort(
        (a, b) =>
          b.count - a.count || a.maTinhThanh.localeCompare(b.maTinhThanh),
      )
      .slice(0, 5);
    return res.status(200).json({ data });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ message: "Lấy thống kê tỉnh thành thất bại" });
  }
};

const authorizeDashboard = (req, res) => {
  if (!req.user) {
    res.status(401).json({ message: "Vui lòng đăng nhập" });
    return false;
  }
  if (
    req.user.maVaiTro !== 2 ||
    req.user.deletedAt ||
    req.user.trangThai !== "HOAT_DONG"
  ) {
    res.status(403).json({ message: "Bạn không có quyền xem dashboard" });
    return false;
  }
  return true;
};

export const fetchDashboardQueue = async (req, res) => {
  if (!authorizeDashboard(req, res)) return;
  try {
    const pending = { deletedAt: null, trangThai: "CHO_KIEM_DUYET" };
    const verification = { trangThai: "CHO_XU_LY" };
    const broker = { trangThai: "CHO_XU_LY", ngayHetHanChungChi: { gte: vietnamDate(new Date()) } };
    const reports = { trangThai: { in: ["CHO_XU_LY", "DANG_XU_LY"] } };
    const listing = { tieuDe: true, dienTich: true, soPhongNgu: true, giaNiemYet: true };
    const details = (post) => ({
      title: post.tieuDe,
      dienTich: post.dienTich,
      soPhongNgu: post.soPhongNgu,
      giaNiemYet: post.giaNiemYet,
    });
    const [
      posts,
      checks,
      flags,
      brokers,
      pendingBrokers,
      pendingPosts,
      pendingChecks,
      pendingReports,
      live,
      activeUsers,
    ] = await prisma.$transaction([
      prisma.tinDang.findMany({
        where: pending,
        orderBy: [{ updatedAt: "asc" }, { maTinDang: "asc" }],
        take: 5,
        select: { maTinDang: true, ...listing, updatedAt: true },
      }),
      prisma.yeuCauXacThucTinDang.findMany({
        where: verification,
        orderBy: [{ ngayGui: "asc" }, { maYeuCau: "asc" }],
        take: 5,
        select: {
          maYeuCau: true,
          maTinDang: true,
          ngayGui: true,
          tinDang: { select: listing },
        },
      }),
      prisma.phanAnhTinDang.findMany({
        where: reports,
        orderBy: [{ ngayBaoCao: "asc" }, { maBaoCao: "asc" }],
        take: 5,
        select: {
          maBaoCao: true,
          maTinDang: true,
          ngayBaoCao: true,
          tinDang: { select: listing },
        },
      }),
      prisma.hoSoMoiGioi.findMany({
        where: broker,
        orderBy: [{ ngayGui: "asc" }, { maHoSo: "asc" }],
        take: 5,
        select: { maHoSo: true, ngayGui: true, nguoiDung: { select: { hoTen: true } } },
      }),
      prisma.hoSoMoiGioi.count({ where: broker }),
      prisma.tinDang.count({ where: pending }),
      prisma.yeuCauXacThucTinDang.count({ where: verification }),
      prisma.phanAnhTinDang.count({ where: reports }),
      prisma.tinDang.count({ where: publicPostWhere() }),
      prisma.nguoiDung.count({ where: { trangThai: "HOAT_DONG", deletedAt: null } }),
    ]);
    const queue = [
      ...brokers.map((b) => ({
        kind: "broker",
        id: b.maHoSo,
        title: b.nguoiDung.hoTen,
        at: b.ngayGui,
      })),
      ...posts.map((p) => ({
        kind: "post",
        id: p.maTinDang,
        postId: p.maTinDang,
        ...details(p),
        at: p.updatedAt,
      })),
      ...checks.map((p) => ({
        kind: "verification",
        id: p.maYeuCau,
        postId: p.maTinDang,
        ...details(p.tinDang),
        at: p.ngayGui,
      })),
      ...flags.map((p) => ({
        kind: "report",
        id: p.maBaoCao,
        postId: p.maTinDang,
        ...details(p.tinDang),
        at: p.ngayBaoCao,
      })),
    ]
      .sort((a, b) => a.at - b.at || a.id - b.id)
      .slice(0, 5);
    return res.json({
      pendingPosts,
      pendingChecks,
      pendingReports,
      live,
      activeUsers,
      pendingBrokers,
      queue,
      oldest: {
        broker: brokers[0]?.ngayGui,
        post: posts[0]?.updatedAt,
        verification: checks[0]?.ngayGui,
        report: flags[0]?.ngayBaoCao,
      },
      updatedAt: new Date(),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Không thể tải hàng đợi xử lý" });
  }
};

export const fetchDashboardActivity = async (req, res) => {
  if (!authorizeDashboard(req, res)) return;
  try {
    const [decisions, submissions] = await prisma.$transaction([
      prisma.lichSuKiemDuyet.findMany({
        orderBy: [{ ngayKiemDuyet: "desc" }, { maKiemDuyet: "desc" }],
        take: 6,
        select: {
          ngayKiemDuyet: true,
          ketQua: true,
          maTinDang: true,
          nguoiDung: { select: { hoTen: true } },
        },
      }),
      prisma.yeuCauXacThucTinDang.findMany({
        orderBy: [{ ngayGui: "desc" }, { maYeuCau: "desc" }],
        take: 6,
        select: {
          ngayGui: true,
          maTinDang: true,
          nguoiYeuCau: { select: { hoTen: true } },
        },
      }),
    ]);
    const actions = { DA_DUYET: "duyệt", TU_CHOI: "từ chối", BI_GO: "gỡ" };
    const data = [
      ...decisions.map((d) => ({
        at: d.ngayKiemDuyet,
        text: `${d.nguoiDung.hoTen} ${actions[d.ketQua] ?? "xử lý"} tin #${d.maTinDang}`,
      })),
      ...submissions.map((s) => ({
        at: s.ngayGui,
        text: `${s.nguoiYeuCau.hoTen} gửi hồ sơ xác thực tin #${s.maTinDang}`,
      })),
    ]
      .sort((a, b) => b.at - a.at)
      .slice(0, 6);
    return res.json({ data });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Không thể tải hoạt động gần đây" });
  }
};

export const fetchDashboardPeriod = async (req, res) => {
  if (!authorizeDashboard(req, res)) return;
  const range = getDashboardDateRange(req.query);
  if (!range)
    return res
      .status(400)
      .json({ message: "Khoảng ngày không hợp lệ (tối đa 90 ngày)" });
  try {
    const current = { gte: range.start, lt: range.endExclusive };
    const previous = {
      gte: new Date(range.start.getTime() - range.days * DAY_MS),
      lt: range.start,
    };
    const countDecisions = (interval) => prisma.lichSuKiemDuyet.groupBy({
          by: ["ketQua"],
          where: {
            ngayKiemDuyet: interval,
            ketQua: { in: ["DA_DUYET", "TU_CHOI"] },
          },
          _count: { _all: true },
        });
    const [users, previousUsers, previousPosts, decisions, priorDecisions] =
      await prisma.$transaction([
        prisma.nguoiDung.count({
          where: { deletedAt: null, createdAt: current },
        }),
        prisma.nguoiDung.count({
          where: { deletedAt: null, createdAt: previous },
        }),
        prisma.tinDang.count({
          where: { deletedAt: null, createdAt: previous },
        }),
        countDecisions(current),
        countDecisions(previous),
      ]);
    const reviewed = decisions.reduce((sum, d) => sum + d._count._all, 0);
    const approved =
      decisions.find((d) => d.ketQua === "DA_DUYET")?._count._all ?? 0;
    const previousReviewed = priorDecisions.reduce((sum, d) => sum + d._count._all, 0);
    const previousApproved = priorDecisions.find(d => d.ketQua === "DA_DUYET")?._count._all ?? 0;
    return res.json({
      users,
      previousUsers,
      previousPosts,
      reviewed,
      approvalRate: reviewed ? (100 * approved) / reviewed : null,
      approved,
      previousApproved,
      previousApprovalRate: previousReviewed ? 100 * previousApproved / previousReviewed : null,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Không thể tải chỉ số theo kỳ" });
  }
};

export const fetchDashboardRejections = async (req, res) => {
  if (!authorizeDashboard(req, res)) return;
  const range = getDashboardDateRange(req.query);
  if (!range)
    return res.status(400).json({ message: "Khoảng ngày không hợp lệ" });
  try {
    const rows =
      await prisma.$queryRaw`SELECT TRIM(lyDoTuChoi) AS reason, COUNT(*) AS total
      FROM LICHSUKIEMDUYET WHERE ketQua='TU_CHOI' AND TRIM(lyDoTuChoi)<>''
      AND ngayKiemDuyet >= ${range.start} AND ngayKiemDuyet < ${range.endExclusive}
      GROUP BY TRIM(lyDoTuChoi) ORDER BY total DESC, reason ASC LIMIT 5`;
    return res.json({
      data: rows.map((row) => ({
        reason: row.reason,
        count: Number(row.total),
      })),
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Không thể tải lý do từ chối" });
  }
};
