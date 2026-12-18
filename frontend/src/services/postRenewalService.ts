import api from "@/lib/axios";
import type { Order, PaymentInfo, PostPackage } from "./paymentService";

type RenewalInfo = {
  post: { maTinDang: number; tieuDe: string; maGoiTinDang: number | null };
  packages: PostPackage[];
};

const path = (id: number) => "/posts/" + id + "/renewal";

export const postRenewalService = {
  getRenewalInfo: async (id: number, signal: AbortSignal) =>
    (await api.get<RenewalInfo>(path(id), { signal })).data,
  createRenewalQR: async (id: number, maGoiTinDang: number) =>
    (await api.post<PaymentInfo>(path(id) + "/qr", { maGoiTinDang })).data,
  getRenewalStatus: async (id: number, maGoiTinDang: number, code: string) =>
    (await api.get<{ paid: boolean }>(path(id) + "/status", {
      params: { maGoiTinDang, code },
    })).data,
  confirmRenewal: async (id: number, maGoiTinDang: number, maThanhToan: string) =>
    (await api.post<{ message: string; order: Order }>(path(id) + "/confirm", {
      maGoiTinDang, maThanhToan,
    })).data,
};
