import { useEffect, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { isAxiosError } from "axios";
import { Pause, Pencil, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  adminPackageService as service,
  type AdminPackage,
} from "@/services/adminPackageService";

type Action =
  | { kind: "create"; plan?: undefined }
  | { kind: "edit" | "toggle"; plan: AdminPackage };

const errorText = (error: unknown) =>
  isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : "Không thể kết nối với máy chủ. Vui lòng thử lại.";

const filters = ["Tất cả", "Đang bán", "Ngừng bán"] as const;
const inputStyle = "mt-1.5 h-11 rounded-sm bg-white text-base md:text-sm";

const ManagerPackages = () => {
  const [plans, setPlans] = useState<AdminPackage[]>([]);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<string>(filters[0]);
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    service
      .fetchPackages(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPlans(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(errorText(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  const reload = () => {
    setLoading(true);
    setError("");
    setRevision((n) => n + 1);
  };
  const open = (value: Action) => {
    setFormError("");
    setAction(value);
  };
  const active = plans.filter((p) => p.dangHoatDong).length;
  const visible = plans.filter(
    (p) => filter === filters[0] || p.dangHoatDong === (filter === filters[1]),
  );
  const plan = action?.plan;
  const toggle = action?.kind === "toggle";
  const title = toggle
    ? plan?.dangHoatDong
      ? "Ngừng bán"
      : "Bán lại"
    : plan
      ? "Chỉnh sửa gói"
      : "Thêm gói";

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!action || busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setFormError("");
    try {
      let result;
      if (action.kind === "toggle") {
        const { maGoiTinDang, dangHoatDong } = action.plan;
        result = dangHoatDong
          ? await service.deletePackage(maGoiTinDang)
          : await service.updatePackage(maGoiTinDang, { dangHoatDong: true });
      } else {
        const data = {
          tenGoi: String(form.get("tenGoi")).trim(),
          gia: Number(form.get("gia")),
          soNgay: Number(form.get("soNgay")),
        };
        result =
          action.kind === "edit"
            ? await service.updatePackage(action.plan.maGoiTinDang, data)
            : await service.createPackage({
                ...data,
                maGoi: String(form.get("maGoi")).trim().toUpperCase(),
                dangHoatDong: form.has("active"),
              });
      }
      toast.success(result.message);
      setAction(null);
      setFilter(filters[0]);
      reload();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="m-4 flex grow flex-col rounded-sm border bg-white p-4 sm:m-6 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Danh sách gói đăng tin</h2>
          {!loading && !error && (
            <p className="mt-1 text-sm text-slate-500">
              {plans.length} gói đăng tin
            </p>
          )}
        </div>
        <Button
          className="rounded-sm border bg-emerald-700 text-white hover:bg-emerald-800"
          disabled={loading || !!error}
          onClick={() => open({ kind: "create" })}
        >
          <Plus /> Thêm mới
        </Button>
      </div>
      <div
        className="mb-4 flex gap-2 overflow-x-auto"
        role="group"
        aria-label="Trạng thái gói"
      >
        {filters.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-pressed={filter === label}
            onClick={() => setFilter(label)}
            className="shrink-0 rounded-full border px-4 py-2 text-sm hover:bg-slate-50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white"
          >
            {label}{" "}
            {!loading &&
              !error &&
              `(${[plans.length, active, plans.length - active][i]})`}
          </button>
        ))}
      </div>
      {loading ? (
        <p role="status" className="grid grow place-items-center p-10 text-center">
          Đang tải gói tin...
        </p>
      ) : error ? (
        <div role="alert" className="space-y-3 p-8 text-center">
          <p>{error}</p>
          <Button variant="outline" onClick={reload}>
            Thử lại
          </Button>
        </div>
      ) : !visible.length ? (
        <p className="grid grow place-items-center p-10 text-center text-slate-500">
          Chưa có gói tin trong mục này.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[44rem] text-left text-sm"
            aria-label="Danh sách gói đăng tin"
          >
            <thead className="border-b bg-slate-50 text-xs text-slate-500">
              <tr>
                <th scope="col" className="px-3 py-3">
                  Mã
                </th>
                <th scope="col" className="px-3 py-3">
                  Tên gói
                </th>
                <th scope="col" className="px-3 py-3">
                  Giá gói
                </th>
                <th scope="col" className="px-3 py-3">
                  Thời hạn
                </th>
                <th scope="col" className="px-3 py-3">
                  Trạng thái
                </th>
                <th scope="col" className="px-3 py-3 text-right">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const toggleLabel = item.dangHoatDong ? "Ngừng bán" : "Bán lại";
                return (
                  <tr
                    key={item.maGoiTinDang}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                  >
                    <td className="px-3 py-4 text-slate-500">
                      #{item.maGoiTinDang}
                    </td>
                    <td className="max-w-64 break-words px-3 py-4 font-medium">
                      {item.tenGoi}
                      <p className="text-xs font-normal text-slate-500">
                        {item.maGoi}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 tabular-nums">
                      {item.gia.toLocaleString("vi-VN")} ₫
                    </td>
                    <td className="whitespace-nowrap px-3 py-4">
                      {item.soNgay} ngày
                    </td>
                    <td className="whitespace-nowrap px-3 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${item.dangHoatDong ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-600"}`}
                      >
                        {item.dangHoatDong ? "Đang bán" : "Ngừng bán"}
                      </span>
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-primary hover:text-primary"
                          aria-label={"Chỉnh sửa " + item.tenGoi}
                          title="Chỉnh sửa"
                          onClick={() => open({ kind: "edit", plan: item })}
                        >
                          <Pencil className="size-5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={
                            item.dangHoatDong
                              ? "text-red-600 hover:text-red-600"
                              : "text-emerald-700 hover:text-emerald-700"
                          }
                          aria-label={toggleLabel + " " + item.tenGoi}
                          title={toggleLabel}
                          onClick={() => open({ kind: "toggle", plan: item })}
                        >
                          {item.dangHoatDong ? (
                            <Pause className="size-5" />
                          ) : (
                            <Play className="size-5" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Dialog.Root
        open={!!action}
        onOpenChange={(value) => {
          if (!value && !busy) setAction(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/45" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-[61] max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
            <Dialog.Title className="break-words text-lg font-semibold">
              {title}
              {toggle && " gói " + plan?.tenGoi}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm ">
              {toggle
                ? plan?.dangHoatDong
                  ? "Gói sẽ được ẩn khỏi danh sách đăng tin. Tin và đơn hàng đã tạo vẫn được giữ lại."
                  : "Người dùng sẽ có thể chọn mua gói này khi đăng tin."
                : plan
                  ? "Mã gói được giữ cố định. Giá và thời hạn mới áp dụng cho lần đặt mua tiếp theo."
                  : "Mã gói gồm chữ không dấu, số và dấu gạch dưới, bắt đầu bằng chữ cái. Không thể đổi mã sau khi tạo."}
            </Dialog.Description>
            <form className="mt-5 space-y-4 text-sm" onSubmit={submit}>
              {toggle ? (
                plan?.dangHoatDong &&
                active === 1 && (
                  <p className="rounded-sm bg-amber-50 p-3 text-amber-900">
                    Đây là gói cuối cùng đang bán. Người dùng sẽ không thể đăng
                    tin mới cho đến khi có gói được mở bán.
                  </p>
                )
              ) : (
                <fieldset disabled={busy} className="space-y-4 font-medium">
                  <label className="block">
                    Mã gói
                    <Input
                      className={inputStyle + " uppercase"}
                      name="maGoi"
                      defaultValue={plan?.maGoi}
                      disabled={!!plan}
                      required
                      maxLength={20}
                      pattern="[A-Za-z][A-Za-z0-9_]{0,19}"
                      placeholder="VD: PLUS"
                    />
                  </label>
                  <label className="block">
                    Tên gói
                    <Input
                      className={inputStyle}
                      name="tenGoi"
                      defaultValue={plan?.tenGoi}
                      required
                      maxLength={60}
                      pattern=".*\S.*"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label>
                      Giá (đồng)
                      <Input
                        className={inputStyle}
                        name="gia"
                        type="number"
                        defaultValue={plan?.gia}
                        min={1}
                        max={4294967295}
                        required
                      />
                    </label>
                    <label>
                      Thời hạn (ngày)
                      <Input
                        className={inputStyle}
                        name="soNgay"
                        type="number"
                        defaultValue={plan?.soNgay}
                        min={1}
                        max={65535}
                        required
                      />
                    </label>
                  </div>
                  {!plan && (
                    <label className="flex items-center gap-2">
                      <input
                        className="size-4 accent-primary"
                        name="active"
                        type="checkbox"
                        defaultChecked
                      />{" "}
                      Mở bán ngay
                    </label>
                  )}
                </fieldset>
              )}
              {formError && (
                <p role="alert" className="text-red-600">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-2 border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setAction(null)}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  disabled={busy}
                  variant={
                    toggle && plan?.dangHoatDong ? "destructive" : "default"
                  }
                >
                  {busy
                    ? "Đang xử lý..."
                    : action?.kind === "edit"
                      ? "Lưu thay đổi"
                      : title}
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
};

export default ManagerPackages;
