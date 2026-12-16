import api from "@/lib/axios";
import type { AdminPackage } from "./adminPackageService";

export type PromotionInput = {
  maChuongTrinh: string;
  tenUuDai: string;
  moTa: string | null;
  maGoiTinDang: number;
  doiTuong: "NGUOI_MOI" | "TAT_CA";
  loaiGiamGia: "PHAN_TRAM" | "SO_TIEN";
  giaTriGiam: number;
  soLuotMoiNguoi: number;
  ngayBatDau: string;
  ngayKetThuc: string | null;
  dangHoatDong: boolean;
};

export type Promotion = PromotionInput & {
  maUuDai: number;
  goiTinDang: Omit<AdminPackage, "maGoiTinDang" | "soNgay">;
  _count: { luotSuDungs: number };
};

type Result = { promotion: Promotion };
const path = "/admin/promotions";

export const adminPromotionService = {
  fetchPromotions: async (signal: AbortSignal) =>
    (await api.get<{ promotions: Promotion[] }>(path, { signal })).data.promotions,
  fetchPromotionDetail: async (id: number, signal: AbortSignal) =>
    (await api.get<Result>(path + "/" + id, { signal })).data.promotion,
  createPromotion: async (data: PromotionInput) =>
    (await api.post<Result>(path, data)).data.promotion,
  updatePromotion: async (id: number, data: Partial<PromotionInput>) =>
    (await api.put<Result>(path + "/" + id, data)).data.promotion,
  setPromotionStatus: async (id: number, dangHoatDong: boolean) =>
    (await api.patch<Result>(path + "/" + id + "/status", { dangHoatDong })).data.promotion,
};
