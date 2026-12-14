import type { NguoiDung } from "./user";

export interface TinDang {
  maTinDang: number;
  maNguoiDung: number;
  maLoaiBatDongSan: number;
  maGiayTo: number | null;
  giayToPhapLyKhac: string | null;
  maPhuongXa: number;
  tieuDe: string;
  moTa: string;
  videoUrl: string | null;
  diaChiChiTiet: string;
  diaChiHanhChinhCu: string | null;
  viDo: number | null;
  kinhDo: number | null;
  giaNiemYet: number;
  dienTich: number;
  soPhongNgu: number | null;
  soPhongTam: number | null;
  soTang: number | null;
  huongNha: string | null;
  huongBanCong: string | null;
  noiThat: string | null;
  matTien: number | null;
  matDuong: number | null;
  nguoiLienHe: string | null;
  soDienThoaiLienHe: string | null;
  ngayDang: string | null;
  ngayHetHan: string | null;
  trangThai: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export type NhomBatDongSan = "NHA" | "DAT";

export interface LoaiBatDongSan {
  maLoaiBatDongSan: number;
  tenLoai: string;
  nhomBatDongSan: NhomBatDongSan;
  moTa: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GiayToPhapLy {
  maGiayTo: number;
  tenGiayTo: string;
  moTa: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TinhThanh {
  maTinhThanh: string;
  tenTinhThanh: string;
}

export interface PhuongXa {
  maPhuongXa: number;
  maTinhThanh: string;
  tenPhuongXa: string;
}

export interface HinhAnhTinDang {
  maHinhAnh: number;
  maTinDang: number;
  hinhAnhUrl: string;
  hinhAnhId: string | null;
  thuTuHienThi: number;
  laAnhDaiDien: boolean;
  createdAt: string;
}

export interface TinDangYeuThich {
  maNguoiDung: number;
  maTinDang: number;
  ngayLuu: string;
}

export interface PhanAnhTinDang {
  maBaoCao: number;
  maTinDang: number;
  maNguoiDung: number;
  noiDung: string;
  ngayBaoCao: string;
  ngayXuLy: string | null;
  hanhDongXuLy: string | null;
  ghiChu: string | null;
  trangThai: string;
  updatedAt: string;
}

export interface LichSuKiemDuyet {
  maKiemDuyet: number;
  maTinDang: number;
  maNguoiDung: number;
  ketQua: string;
  ghiChu: string | null;
  lyDoTuChoi: string | null;
  ngayKiemDuyet: string;
}

export interface ThongBao {
  maThongBao: number;
  maNguoiDung: number;
  maTinDang: number | null;
  tieuDe: string;
  noiDung: string;
  daDoc: boolean;
  ngayDoc: string | null;
  createdAt: string;
}

export interface VerificationSummary {
  maYeuCau: number;
  trangThai: "CHO_XU_LY" | "DA_XAC_THUC" | "TU_CHOI";
  lyDoXuLy: string | null;
}

export interface TinDangDanhSach extends TinDang {
  goiTinDang?: { maGoi: string } | null;
  soLuotLuu?: number;
  soKhachHang?: number;
  lyDoKiemDuyet?: string | null;
  daXacThuc?: boolean;
  xacThuc?: VerificationSummary | null;
  nguoiDang: Pick<
    NguoiDung,
    "maNguoiDung" | "hoTen" | "soDienThoai" | "anhDaiDienUrl" | "duongDanZalo"
  >;
  loaiBatDongSan: Pick<LoaiBatDongSan, "maLoaiBatDongSan" | "tenLoai">;
  giayToPhapLy: Pick<GiayToPhapLy, "maGiayTo" | "tenGiayTo"> | null;
  phuongXa: PhuongXa & { tinhThanh: TinhThanh };
  hinhAnhTinDangs: Pick<
    HinhAnhTinDang,
    "maHinhAnh" | "hinhAnhUrl" | "thuTuHienThi" | "laAnhDaiDien"
  >[];
  anhDaiDienUrl: string | null;
}

export interface FetchPostResponse {
  posts: TinDangDanhSach[];
  total: number;
}

export type PublicAuthor = TinDangDanhSach["nguoiDang"] & { createdAt: string; profilePath: string };
export type PublicAuthorPosts = FetchPostResponse & { author: PublicAuthor };
