import api from "@/lib/axios";
import type { VerificationSummary } from "@/types/post";

export type TuCachXacThuc = "CHINH_CHU" | "MOI_GIOI";
export const roleLabel = (role: TuCachXacThuc | null) =>
  role === "CHINH_CHU" ? "Chính chủ" : role === "MOI_GIOI" ? "Môi giới" : "Chưa phân loại";

type Submission = {
  hoSoPhapLy: File[];
} & (
  | { tuCachXacThuc: "CHINH_CHU"; cccdMatTruoc: File; cccdMatSau: File }
  | { tuCachXacThuc: "MOI_GIOI"; batDongSan: File[] }
);

type VerificationResponse = {
  message: string;
  yeuCau: Omit<VerificationSummary, "lyDoXuLy"> & { lyDoXuLy?: string | null };
};

export const verificationLabels = {
  CHO_XU_LY: "Chờ xác thực",
  DA_XAC_THUC: "Đã xác thực",
  TU_CHOI: "Từ chối",
} satisfies Record<VerificationSummary["trangThai"], string>;

export type PendingVerification = {
  tuCachXacThuc: TuCachXacThuc | null;
  minhChungs: { giayTo: { tenGiayTo: string } | null; moTa: string | null }[];
  maYeuCau: number;
  maTinDang: number;
  ngayGui: string;
  soTep: number;
  nguoiYeuCau: { hoTen: string; anhDaiDienUrl?: string | null; isProfessionalBroker?: boolean; maskedPhone?: string | null };
  tinDang: {
    daXacThuc?: boolean;
    tieuDe: string;
    giaNiemYet: string;
    dienTich: string;
    hinhAnhTinDangs: { hinhAnhUrl: string }[];
  };
};

export type VerificationDetail = Omit<PendingVerification, "minhChungs" | "tinDang" | "soTep"> & {
  trangThai: VerificationSummary["trangThai"];
  lyDoXuLy: string | null;
  tinDang: {
    daXacThuc?: boolean;
    tieuDe: string;
    diaChiChiTiet: string;
    hinhAnhTinDangs: { hinhAnhUrl: string }[];
  };
  coTheXacThuc: boolean;
  minhChungs: {
    maMinhChung: number;
    loaiTep: "ANH" | "VIDEO";
    nhomMinhChung: "HO_SO_PHAP_LY" | "BAT_DONG_SAN_THUC_TE" | "CAN_CUOC_CONG_DAN";
    url: string;
    moTa: string | null;
    giayTo: { tenGiayTo: string } | null;
  }[];
};

export const verifyPostService = {
  list: async (
    trangThai: VerificationSummary["trangThai"],
    signal?: AbortSignal,
  ) =>
    (
      await api.get<{ requests: PendingVerification[] }>(
        "/verify-post/pending",
        { params: { trangThai }, signal },
      )
    ).data.requests,
  detail: async (id: number, signal?: AbortSignal) =>
    (
      await api.get<{ yeuCau: VerificationDetail }>(
        `/verify-post/pending/${id}`,
        { signal },
      )
    ).data.yeuCau,
  submit: async (postId: number, evidence: Submission) => {
    const form = new FormData();
    form.append("tuCachXacThuc", evidence.tuCachXacThuc);
    if (evidence.tuCachXacThuc === "CHINH_CHU") {
      form.append("cccdMatTruoc", evidence.cccdMatTruoc);
      form.append("cccdMatSau", evidence.cccdMatSau);
    } else {
      evidence.batDongSan.forEach((file) => form.append("batDongSan", file));
    }
    evidence.hoSoPhapLy.forEach((file) => form.append("hoSoPhapLy", file));
    const { data } = await api.post<VerificationResponse>(
      `/verify-post/${postId}`,
      form,
    );
    return { ...data.yeuCau, lyDoXuLy: data.yeuCau.lyDoXuLy ?? null };
  },
  accept: async (requestId: number, lyDoXuLy?: string) =>
    (
      await api.put<VerificationResponse>(`/verify-post/${requestId}/accept`, {
        lyDoXuLy,
      })
    ).data,
  reject: async (requestId: number, lyDoXuLy: string) =>
    (
      await api.put<VerificationResponse>(`/verify-post/${requestId}/reject`, {
        lyDoXuLy,
      })
    ).data,
};
