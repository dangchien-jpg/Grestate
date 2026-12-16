import { useEffect, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  adminPackageService,
  type AdminPackage,
} from "@/services/adminPackageService";
import {
  adminPromotionService as service,
  type Promotion,
  type PromotionInput,
} from "@/services/adminPromotionService";

type Props = {
  item?: Promotion;
  toggle?: boolean;
  onClose: () => void;
  onSaved: () => void;
};

const localTime = (value?: string) => {
  const date = value ? new Date(value) : new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
};

const message = (error: unknown) =>
  isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : "Không thể kết nối máy chủ. Vui lòng thử lại.";

const field =
  "mt-1.5 h-11 w-full min-w-0 shadow-sm rounded-sm border bg-white px-3 text-sm font-normal disabled:bg-slate-100";

const PromotionDialog = ({ item, toggle, onClose, onSaved }: Props) => {
  const [record, setRecord] = useState(item);
  const [plans, setPlans] = useState<AdminPackage[]>([]);
  const [loading, setLoading] = useState(!toggle);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const welcome = record?.maChuongTrinh === "WELCOME";
  const title = toggle
    ? item?.dangHoatDong
      ? "Tắt ưu đãi"
      : "Bật ưu đãi"
    : item
      ? "Chỉnh sửa ưu đãi"
      : "Thêm ưu đãi";

  useEffect(() => {
    if (toggle) return;
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      adminPackageService.fetchPackages(signal),
      item ? service.fetchPromotionDetail(item.maUuDai, signal) : undefined,
    ])
      .then(([packages, detail]) => {
        if (signal.aborted) return;
        setRecord(detail);
        setPlans(packages);
        if (!packages.length)
          setError("Cần tạo gói đăng tin trước khi thêm ưu đãi.");
      })
      .catch((err) => {
        if (!signal.aborted) setError(message(err));
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [item, toggle]);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || loading) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    setBusy(true);
    setError("");
    try {
      if (toggle && item) {
        await service.setPromotionStatus(item.maUuDai, !item.dangHoatDong);
      } else {
        const data: PromotionInput = {
          maChuongTrinh: text("maChuongTrinh"),
          tenUuDai: text("tenUuDai"),
          moTa: text("moTa") || null,
          maGoiTinDang: welcome
            ? record.maGoiTinDang
            : Number(text("maGoiTinDang")),
          doiTuong:
            welcome || text("doiTuong") === "NGUOI_MOI"
              ? "NGUOI_MOI"
              : "TAT_CA",
          loaiGiamGia:
            text("loaiGiamGia") === "SO_TIEN" ? "SO_TIEN" : "PHAN_TRAM",
          giaTriGiam: Number(text("giaTriGiam")),
          soLuotMoiNguoi: Number(text("soLuotMoiNguoi")),
          ngayBatDau: new Date(text("ngayBatDau")).toISOString(),
          ngayKetThuc: text("ngayKetThuc")
            ? new Date(text("ngayKetThuc")).toISOString()
            : null,
          dangHoatDong: form.has("dangHoatDong"),
        };
        if (record) await service.updatePromotion(record.maUuDai, data);
        else await service.createPromotion(data);
      }
      toast.success(title + " thành công");
      onSaved();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/45" />
        <Dialog.Popup
          className={
            "fixed top-1/2 left-1/2 z-[61] max-h-[90dvh] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white p-5 shadow-xl " +
            (toggle ? "max-w-md" : "max-w-2xl")
          }
        >
          <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 break-words text-sm ">
            {toggle
              ? "Bạn muốn " +
                title.toLowerCase() +
                " “" +
                item?.tenUuDai +
                "”? Lịch sử sử dụng vẫn được giữ lại."
              : welcome
                ? "WELCOME miễn phí 100% gói Thường cho người mới. Thay đổi hạn mức cũng ảnh hưởng đến tài khoản đã dùng ưu đãi."
                : ""}
          </Dialog.Description>
          <form onSubmit={save}>
            {loading && (
              <p className="py-6 text-center" role="status">
                Đang tải...
              </p>
            )}
            {!toggle && !loading && plans.length > 0 && (
              <fieldset
                disabled={busy}
                className="mt-5 grid min-w-0 gap-4 text-sm font-medium sm:grid-cols-2 [&_label]:min-w-0"
              >
                <label>
                  Tên ưu đãi
                  <Input
                    className={field}
                    name="tenUuDai"
                    required
                    maxLength={150}
                    defaultValue={record?.tenUuDai}
                  />
                </label>
                <label>
                  Mã chương trình
                  <Input
                    className={field}
                    name="maChuongTrinh"
                    required
                    readOnly={!!record}
                    maxLength={40}
                    pattern="[A-Za-z][A-Za-z0-9_]{0,39}"
                    placeholder="VD: VIP20"
                    defaultValue={record?.maChuongTrinh}
                  />
                </label>
                <label>
                  Gói đăng tin
                  <select
                    className={field}
                    name="maGoiTinDang"
                    required
                    disabled={welcome}
                    defaultValue={record?.maGoiTinDang}
                  >
                    {plans.map((p) => (
                      <option key={p.maGoiTinDang} value={p.maGoiTinDang}>
                        {p.tenGoi} · {p.gia.toLocaleString("vi-VN")} ₫
                        {!p.dangHoatDong && " (Ngừng bán)"}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Đối tượng
                  <select
                    className={field}
                    name="doiTuong"
                    disabled={welcome}
                    defaultValue={record?.doiTuong}
                  >
                    <option value="NGUOI_MOI">Người mới</option>
                    <option value="TAT_CA">Tất cả người dùng</option>
                  </select>
                </label>
                <label>
                  Loại giảm giá
                  <select
                    className={field}
                    name="loaiGiamGia"
                    disabled={welcome}
                    defaultValue={record?.loaiGiamGia}
                  >
                    <option value="PHAN_TRAM">Phần trăm (%)</option>
                    <option value="SO_TIEN">Số tiền (₫)</option>
                  </select>
                </label>
                <label>
                  Mức giảm
                  <Input
                    className={field}
                    name="giaTriGiam"
                    type="number"
                    required
                    min={1}
                    readOnly={welcome}
                    defaultValue={record?.giaTriGiam}
                  />
                </label>
                <label>
                  Số lượt mỗi người
                  <Input
                    className={field}
                    name="soLuotMoiNguoi"
                    type="number"
                    required
                    min={1}
                    max={65535}
                    defaultValue={record?.soLuotMoiNguoi ?? 1}
                  />
                </label>
                <label className="flex items-center gap-2">
                  <input
                    className="size-4 accent-primary"
                    type="checkbox"
                    name="dangHoatDong"
                    defaultChecked={record?.dangHoatDong ?? false}
                  />
                  Bật chương trình
                </label>
                <label>
                  Bắt đầu
                  <Input
                    className={field}
                    type="datetime-local"
                    name="ngayBatDau"
                    required
                    step={1}
                    defaultValue={localTime(record?.ngayBatDau)}
                  />
                </label>
                <label>
                  Kết thúc (tùy chọn)
                  <Input
                    className={field}
                    type="datetime-local"
                    name="ngayKetThuc"
                    step={1}
                    defaultValue={
                      record?.ngayKetThuc ? localTime(record.ngayKetThuc) : ""
                    }
                  />
                </label>
                <label className="sm:col-span-2">
                  Mô tả (tùy chọn)
                  <textarea
                    className="mt-1.5 block w-full rounded-sm border p-3 font-normal"
                    name="moTa"
                    rows={2}
                    defaultValue={record?.moTa ?? ""}
                  />
                </label>
              </fieldset>
            )}
            {error && (
              <p role="alert" className="mt-4 text-sm text-red-600">
                {error}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={onClose}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                disabled={busy || loading || (!toggle && !plans.length)}
              >
                {busy ? "Đang lưu..." : toggle ? title : "Lưu ưu đãi"}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default PromotionDialog;
