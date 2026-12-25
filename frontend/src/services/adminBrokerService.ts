import api from "@/lib/axios";
import type { Eligibility } from "./brokerService";

export const statuses = {
  CHO_XU_LY: "Chờ duyệt",
  DA_DUYET: "Đã duyệt",
  TU_CHOI: "Từ chối",
  THU_HOI: "Đã thu hồi",
  HET_HAN: "Hết hạn",
};

export type Broker = {
  maHoSo: number;
  maNguoiDung: number;
  trangThai: keyof typeof statuses;
  ngayGui: string;
  ngayCapChungChi: string;
  ngayHetHanChungChi: string;
  thoiHanChungChi: number;
  ngayXuLy: string | null;
  nguoiDung: { hoTen: string; soDienThoai: string | null; anhDaiDienUrl: string | null; isProfessionalBroker?: boolean };
};

export type BrokerPage = { items: Broker[]; total: number; totalPages: number };
export type Review = {
  dieuKien: Eligibility["dieuKien"] | null;
  hoSo: Broker & {
    gioiThieu: string | null;
    lyDoXuLy: string | null;
    nguoiXuLy: { hoTen: string } | null;
    minhChungs: {
      maMinhChung: number;
      loaiMinhChung: "CCCD_MAT_TRUOC" | "CCCD_MAT_SAU" | "CHUNG_CHI_HANH_NGHE";
      dinhDangTep: string;
      url: string;
    }[];
  };
};
export type Decision = "approve" | "reject" | "revoke";
const path = "/broker/admin";

export const adminBrokerService = {
  list: async (params: { status: string; page?: number; limit?: number; q?: string; order?: string }, signal: AbortSignal) =>
    (await api.get<BrokerPage>(path, { params, signal })).data,
  detail: async (id: number, signal: AbortSignal) =>
    (await api.get<Review>(`${path}/${id}`, { signal })).data,
  decide: async (id: number, action: Decision, lyDoXuLy: string) =>
    (await api.put<{message: string}>(`${path}/${id}/${action}`, { lyDoXuLy })).data,
};
