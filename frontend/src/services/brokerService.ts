import api from "@/lib/axios";

type Application = {
  maHoSo: number;
  trangThai: "CHO_XU_LY" | "DA_DUYET";
  ngayHetHanChungChi: string;
};

export type Eligibility = {
  soDieuKienDat: number;
  tongDieuKien: number;
  coTheDangKy: boolean;
  hoSoHienTai: Application | null;
  dieuKien: {
    tinDang: { dat: boolean; soTin: number; toiThieu: number };
    khongViPham: { dat: boolean };
    hoSoCaNhan: { dat: boolean; conThieu: string[] };
  };
};

export const brokerService = {
  eligibility: async (signal: AbortSignal) =>
    (await api.get<Eligibility>("/broker/eligibility", { signal })).data,
  submit: async (data: FormData) =>
    (await api.post<{ hoSo: Application }>("/broker", data)).data.hoSo,
};
