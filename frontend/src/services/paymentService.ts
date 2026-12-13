import api from "@/lib/axios";

export type PostPackage = {
  maGoiTinDang: number;
  maGoi: string;
  tenGoi: string;
  gia: number;
  soNgay: number;
};

export type PostingBenefits = {
  maGoiApDung: string;
  emailDaXacThuc: boolean;
  soLuotConLai: number;
  coTheSuDung: boolean;
};

export type Order = {
  maDonHang: number;
  maThanhToan: string;
  soTienThanhToan: number;
  trangThai: string;
};

export type PaymentInfo = {
  order: Pick<Order, "maThanhToan" | "soTienThanhToan"> & {
    maGoiTinDang: number;
    paid: boolean;
  };
  qrUrl: string | null;
  bankCode?: string;
  accountNumber?: string;
  accountName?: string | null;
  description?: string;
  testMode?: boolean;
};

export const paymentService = {
  getPostPackages: async (signal: AbortSignal) =>
    (
      await api.get<{ packages: PostPackage[] }>("/payment/packages", {
        signal,
      })
    ).data.packages,
  getPostingBenefits: async (signal: AbortSignal) =>
    (await api.get<PostingBenefits>("/payment/benefits", { signal })).data,
  getPaymentInfo: async (id: number) =>
    (await api.get<PaymentInfo>(`/payment/packages/${id}/qr`)).data,
  getPaymentStatus: async (id: number, code: string) =>
    (
      await api.get<{ paid: boolean }>(`/payment/packages/${id}/status`, {
        params: { code },
      })
    ).data,
};
