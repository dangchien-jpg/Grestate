import api from "@/lib/axios";

type PostStatistics = {
  total: number;
  visible: number;
  pending: number;
  pendingVerification: number;
  expired: number;
};

type PaymentStatistics = {
  tongLuotMienPhi: number;
  soLuotConLai: number;
  coTheSuDung: boolean;
};

export type DashboardOrder = {
  maDonHang: number;
  maTinDang: number;
  maThanhToan: string;
  tinDang: { tieuDe: string };
  goiTinDang: { maGoi: string; tenGoi: string };
  soTienThanhToan: number;
  ngayThanhToan: string | null;
  loaiDonHang: "DANG_MOI" | "GIA_HAN";
  ngayBatDau: string | null;
  ngayKetThuc: string | null;
  luotMienPhi: number | null;
  trangThai: string;
};

type PaymentDetail = DashboardOrder & {
  giaGoc: number;
  giamGia: number;
  soNgay: number;
  giaoDichs: {
    maGiaoDichSePay: string;
    soTien: number;
    ngayGiaoDich: string;
    laGiaoDichThu: boolean;
  }[];
};

export type HistoryFilters = {
  page: number;
  maGoi?: string;
  startDate?: string;
  endDate?: string;
};

type History = {
  orders: DashboardOrder[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

const base = "/user-dashboard";

export const dashboardUserService = {
  getPostStatistics: async (signal: AbortSignal) =>
    (await api.get<PostStatistics>(base + "/posts/statistics", { signal }))
      .data,

  getPaymentStatistics: async (signal: AbortSignal) =>
    (
      await api.get<PaymentStatistics>(base + "/payments/statistics", {
        signal,
      })
    ).data,

  getPaymentHistory: async (filters: HistoryFilters, signal: AbortSignal) =>
    (
      await api.get<History>(base + "/payments/history", {
        params: { ...filters, limit: 5 },
        signal,
      })
    ).data,

  getPaymentDetail: async (id: number, signal: AbortSignal) =>
    (
      await api.get<{ order: PaymentDetail }>(
        base + "/payments/history/" + id,
        { signal },
      )
    ).data.order,
};
