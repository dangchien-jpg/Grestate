import LegalDocumentField from "@/components/create-post/legal-document-field";
import { useLegalDocumentStore } from "@/stores/legalDocumentStore";
import { Fragment, useEffect, useState, type FormEvent } from "react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useLocationStore } from "@/stores/locationStore";
import { locationService } from "@/services/locationService";
import type { PhuongXa } from "@/types/post";
import { Dialog } from "@base-ui/react/dialog";
import { isAxiosError } from "axios";
import { LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { postService } from "@/services/postService";
import type { TinDangDanhSach } from "@/types/post";

export default function ManagerPostEditor({
  post,
  onClose,
  onUpdated,
}: {
  post: TinDangDanhSach;
  onClose: () => void;
  onUpdated: (post: TinDangDanhSach) => void;
}) {
  const [documentId, setDocumentId] = useState(post.maGiayTo);
  const provinces = useLocationStore((state) => state.provinces);
  const fetchProvinces = useLocationStore((state) => state.fetchProvinces);
  const [provinceCode, setProvinceCode] = useState(post.phuongXa.maTinhThanh);
  const [wardId, setWardId] = useState<number | null>(post.maPhuongXa);
  const [wards, setWards] = useState<PhuongXa[]>([post.phuongXa]);
  useEffect(() => {
    if (!provinces.length) {
      fetchProvinces().catch(() => toast.error("Không thể tải tỉnh/thành phố"));
    }
  }, [fetchProvinces, provinces.length]);

  useEffect(() => {
    if (!provinceCode) return;
    let active = true;
    locationService.fetchWardsByProvince(provinceCode).then(
      (data: PhuongXa[]) => {
        if (active) setWards(data);
      },
      () => {
        if (active) toast.error("Không thể tải phường/xã");
      },
    );
    return () => { active = false; };
  }, [provinceCode]);
  const [custom, setCustom] = useState(post.giayToPhapLyKhac ?? null);
  const fetchDocuments = useLegalDocumentStore(
    (state) => state.fetchLegalDocument,
  );
  useEffect(() => {
    fetchDocuments().catch(() =>
      toast.error("Không thể tải danh mục giấy tờ pháp lý"),
    );
  }, [fetchDocuments]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!provinceCode || !wardId) {
      setFieldErrors((prev) => ({
        ...prev,
        provinceCode: provinceCode ? "" : "Vui lòng chọn tỉnh/thành phố",
        wardId: "Vui lòng chọn phường/xã",
      }));
      return;
    }
    const edited = Object.fromEntries(new FormData(event.currentTarget));
    setSaving(true);
    setError("");
    setFieldErrors({});
    const payload = {
      categoryId: post.maLoaiBatDongSan,
      legalDocumentId: documentId,
      giayToPhapLyKhac: custom,
      bedrooms: post.soPhongNgu,
      bathrooms: post.soPhongTam,
      floors: post.soTang,
      houseDirection: post.huongNha,
      huongBanCong: post.huongBanCong,
      noiThat: post.noiThat,
      matTien: post.matTien,
      matDuong: post.matDuong,
      viDo: wardId === post.maPhuongXa ? post.viDo : null,
      kinhDo: wardId === post.maPhuongXa ? post.kinhDo : null,
      ...edited,
      provinceCode,
      wardId,
    };
    const formData = new FormData();
    formData.append("data", JSON.stringify(payload));
    try {
      const updated = await postService.updatePost(post.maTinDang, formData);
      onUpdated({ ...post, ...updated });
      toast.success("Đã cập nhật tin đăng và chuyển về chờ kiểm duyệt");
      onClose();
    } catch (error) {
      const body = isAxiosError(error) ? error.response?.data : null;
      setError(
        typeof body?.message === "string"
          ? body.message
          : "Không thể cập nhật tin đăng. Vui lòng thử lại.",
      );
      if (body?.errors && typeof body.errors === "object") {
        setFieldErrors(
          Object.fromEntries(
            Object.entries(body.errors).filter(
              (entry): entry is [string, string] =>
                typeof entry[1] === "string",
            ),
          ),
        );
      }
    } finally {
      setSaving(false);
    }
  }

  const fields = [
    { name: "title", label: "Tiêu đề", value: post.tieuDe, maxLength: 200 },
    {
      name: "price",
      label: "Giá (VNĐ)",
      value: post.giaNiemYet,
      type: "number",
      min: 0,
      step: "0.01",
    },
    {
      name: "area",
      label: "Diện tích (m²)",
      value: post.dienTich,
      type: "number",
      min: 0.01,
      step: "0.01",
    },
    {
      name: "address",
      label: "Địa chỉ chi tiết",
      value: post.diaChiChiTiet,
      maxLength: 255,
    },
    {
      name: "diaChiHanhChinhCu",
      label: "Địa chỉ hành chính cũ (không bắt buộc)",
      value: post.diaChiHanhChinhCu ?? "",
      maxLength: 255,
      required: false,
    },
    {
      name: "nguoiLienHe",
      label: "Người liên hệ",
      value: post.nguoiLienHe ?? "",
      maxLength: 100,
    },
    {
      name: "soDienThoaiLienHe",
      label: "Số điện thoại liên hệ",
      value: post.soDienThoaiLienHe ?? "",
      type: "tel",
      maxLength: 15,
    },
  ];

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-slate-950/40" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-sm border border-slate-200 bg-white p-5 font-sans shadow-lg outline-none sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="text-lg font-semibold">
              Chỉnh sửa thông tin cơ bản
            </Dialog.Title>
            <button
              type="button"
              aria-label="Đóng chỉnh sửa"
              disabled={saving}
              onClick={onClose}
              className="rounded-sm p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </div>
          <form onSubmit={submit} className="mt-5 space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-600"
              >
                {error}
              </p>
            )}
            <fieldset
              disabled={saving}
              className="space-y-4 disabled:opacity-60"
            >
              <LegalDocumentField
                id={documentId}
                custom={custom}
                error={
                  fieldErrors.legalDocumentId ?? fieldErrors.giayToPhapLyKhac
                }
                onChange={(id, name) => {
                  setDocumentId(id);
                  setCustom(name);
                  setFieldErrors((previous) => ({
                    ...previous,
                    legalDocumentId: "",
                    giayToPhapLyKhac: "",
                  }));
                }}
              />
              {fields.map(
                ({ name, label, value, required = true, ...props }) => (
                  <Fragment key={name}>
                  {name === "address" && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="min-w-0 space-y-2">
                        <label htmlFor="edit-province" className="text-sm font-semibold">
                          Tỉnh/Thành phố <span className="text-red-500">*</span>
                        </label>
                        <SearchableSelect
                          id="edit-province"
                          name="provinceCode"
                          className="rounded-full border-[#ccc]"
                          value={provinceCode}
                          options={(provinces.length ? provinces : [post.phuongXa.tinhThanh]).map(p => ({
                            value: p.maTinhThanh, label: p.tenTinhThanh,
                          }))}
                          placeholder="Chọn tỉnh/thành phố"
                          searchLabel="Tìm tỉnh/thành phố"
                          emptyMessage="Không có tỉnh/thành phố"
                          disabled={saving}
                          invalid={!!fieldErrors.provinceCode}
                          onValueChange={(code) => {
                            if (code === provinceCode) return;
                            setProvinceCode(code ?? "");
                            setWardId(null);
                            setWards([]);
                            setFieldErrors(prev => ({ ...prev, provinceCode: "", wardId: "" }));
                          }}
                        />
                        {fieldErrors.provinceCode && <p role="alert" className="text-xs text-red-600">{fieldErrors.provinceCode}</p>}
                      </div>
                      <div className="min-w-0 space-y-2">
                        <label htmlFor="edit-ward" className="text-sm font-semibold">
                          Phường/Xã <span className="text-red-500">*</span>
                        </label>
                        <SearchableSelect
                          id="edit-ward"
                          name="wardId"
                          className="rounded-full border-[#ccc]"
                          value={wardId}
                          options={wards.map(w => ({ value: w.maPhuongXa, label: w.tenPhuongXa }))}
                          placeholder="Chọn phường/xã"
                          searchLabel="Tìm phường/xã"
                          emptyMessage="Không có phường/xã"
                          disabled={saving || !provinceCode}
                          invalid={!!fieldErrors.wardId}
                          onValueChange={(id) => {
                            setWardId(id);
                            setFieldErrors(prev => ({ ...prev, wardId: "" }));
                          }}
                        />
                        {fieldErrors.wardId && <p role="alert" className="text-xs text-red-600">{fieldErrors.wardId}</p>}
                      </div>
                    </div>
                  )}
                  <label className="block text-sm font-semibold">
                    {label}{" "}
                    {required && <span className="text-red-500">*</span>}
                    <Input
                      name={name}
                      defaultValue={value}
                      required={required}
                      {...props}
                      aria-invalid={!!fieldErrors[name]}
                      className="mt-2 rounded-full text-sm font-normal md:text-sm h-12 shadow-sm border border-[#ccc]"
                    />
                    {fieldErrors[name] && (
                      <span
                        role="alert"
                        className="mt-1 block text-xs font-normal text-red-600"
                      >
                        {fieldErrors[name]}
                      </span>
                    )}
                  </label>
                  </Fragment>
                ),
              )}
              <label className="block text-sm font-semibold">
                Mô tả <span className="text-red-500">*</span>
                <textarea
                  name="description"
                  defaultValue={post.moTa}
                  required
                  maxLength={65535}
                  rows={5}
                  aria-invalid={!!fieldErrors.description}
                  className="mt-2 block w-full resize-y rounded-sm border border-[#ccc] bg-white p-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                {fieldErrors.description && (
                  <span
                    role="alert"
                    className="mt-1 block text-xs font-normal text-red-600"
                  >
                    {fieldErrors.description}
                  </span>
                )}
              </label>
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-sm border border-slate-200 px-4 py-2 text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-sm font-semibold text-white"
                >
                  {saving && (
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  )}
                  {saving ? "Đang cập nhật..." : "Lưu thay đổi"}
                </button>
              </div>
            </fieldset>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
