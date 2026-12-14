import { useCallback, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ChevronLeft, ChevronRight, Inbox, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  dashboardUserService as service,
  type DashboardOrder,
  type HistoryFilters,
} from "@/services/dashboardUserService";
import DashboardData from "./dashboard-data";

const money = (value: number) => value.toLocaleString("vi-VN") + " ₫";
const date = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        dateStyle: "short",
        timeStyle: "short",
      })
    : "—";
const code = (order: DashboardOrder) =>
  order.luotMienPhi ? "Ưu đãi #" + order.maDonHang : order.maThanhToan;

function Detail({ id }: { id: number }) {
  const load = useCallback(
    (signal: AbortSignal) => service.getPaymentDetail(id, signal),
    [id],
  );
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/45" />
      <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <Dialog.Title className="text-lg font-semibold">
            Chi tiết giao dịch #{id}
          </Dialog.Title>
          <Dialog.Close
            aria-label="Đóng"
            className="rounded-full p-2 hover:bg-slate-100"
          >
            <X className="size-5" />
          </Dialog.Close>
        </div>
        <DashboardData load={load}>
          {(order) => (
            <>
              <p className="my-3 break-words rounded-sm bg-slate-50 p-3 text-sm font-medium">
                Tin #{order.maTinDang} · {order.tinDang.tieuDe}
              </p>
              <dl className="divide-y text-sm">
                {[
                  [
                    "Gói đăng tin",
                    order.goiTinDang.tenGoi + " · " + order.soNgay + " ngày",
                  ],
                  ["Ngày giao dịch", date(order.ngayThanhToan)],
                  ["Mã thanh toán", code(order)],
                  ["Giá gốc", money(order.giaGoc)],
                  ["Giảm giá", money(order.giamGia)],
                  ["Đã thanh toán", money(order.soTienThanhToan)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 py-3">
                    <dt className="shrink-0 ">{label}</dt>
                    <dd className="text-right font-medium break-all">
                      {value}
                    </dd>
                  </div>
                ))}
                {order.giaoDichs.map((item) => (
                  <div
                    key={item.maGiaoDichSePay}
                    className="flex justify-between gap-3 py-3"
                  >
                    <dt className="text-slate-500">
                      SePay {item.laGiaoDichThu && "(thử nghiệm)"}
                    </dt>
                    <dd className="break-all">{item.maGiaoDichSePay}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </DashboardData>
      </Dialog.Popup>
    </Dialog.Portal>
  );
}

const plans = [
  { value: "ALL", label: "Tất cả gói" },
  { value: "THUONG", label: "Thường" },
  { value: "VIP", label: "VIP" },
];

export default function PaymentHistory() {
  const [filters, setFilters] = useState<HistoryFilters>({ page: 1 });
  const [selected, setSelected] = useState<number>();
  const load = useCallback(
    (signal: AbortSignal) => service.getPaymentHistory(filters, signal),
    [filters],
  );
  const invalid =
    filters.startDate && filters.endDate && filters.startDate > filters.endDate;
  const change = (patch: Partial<HistoryFilters>) =>
    setFilters((old) => ({ ...old, page: 1, ...patch }));

  return (
    <section className="flex flex-1 flex-col  border-b bg-white p-3 shadow-sm sm:p-5">
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-bold">Lịch sử giao dịch gói tin</h2>
      </div>
      <div className="my-4 grid w-full max-w-[44rem] grid-cols-2 items-end gap-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
        <div className="col-span-2 flex min-w-0 flex-col gap-1.5 text-sm  lg:col-span-1">
          <span>Gói đăng tin</span>
          <Select
            items={plans}
            value={filters.maGoi ?? "ALL"}
            onValueChange={(value) =>
              change({ maGoi: value && value !== "ALL" ? value : undefined })
            }
          >
            <SelectTrigger
              aria-label="Gói đăng tin"
              className="h-10! w-full! justify-between rounded-sm px-3! text-sm border-black/40 shadow-none"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {plans.map((plan) => (
                <SelectItem key={plan.value} value={plan.value}>
                  {plan.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {(["startDate", "endDate"] as const).map((field) => (
          <label key={field} className="flex min-w-0 flex-col gap-1.5 text-sm ">
            <span>{field === "startDate" ? "Từ ngày" : "Đến ngày"}</span>
            <Input
              type="date"
              className="h-10 min-w-0 rounded-sm px-2 text-sm border-black/40  shadow-none sm:px-3 md:text-sm"
              value={filters[field] ?? ""}
              onChange={(event) =>
                change({ [field]: event.target.value || undefined })
              }
            />
          </label>
        ))}
        <Button
          variant="outline"
          className="col-span-2 h-10 bg-[#eee] border-[#ddd] rounded-sm px-4 text-sm  lg:col-span-1"
          onClick={() => setFilters({ page: 1 })}
        >
          Xóa lọc
        </Button>
      </div>
      {invalid ? (
        <p role="alert" className="text-sm text-destructive">
          Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.
        </p>
      ) : (
        <DashboardData key={JSON.stringify(filters)} load={load}>
          {(history) =>
            history.total === 0 ? (
              <p
                role="status"
                className="flex flex-1 flex-col items-center justify-center gap-3 border-t py-10 text-center text-sm "
              >
                <span className="rounded-full bg-[#eee] p-4">
                  <Inbox
                    aria-hidden="true"
                    className="size-8 "
                    strokeWidth={1.5}
                  />
                </span>
                {filters.maGoi || filters.startDate || filters.endDate
                  ? "Không có giao dịch phù hợp với bộ lọc."
                  : "Bạn chưa có giao dịch nào."}
              </p>
            ) : (
              <>
                <div className="hidden grid-cols-[1.6fr_1fr_1fr_1.3fr_1fr_auto] gap-3 rounded-md bg-slate-50 px-3 py-3 text-xs font-medium text-slate-600 lg:grid">
                  <span>Mã thanh toán</span>
                  <span>Gói / Mã tin</span>
                  <span>Số tiền</span>
                  <span>Ngày giao dịch</span>
                  <span>Trạng thái</span>
                  <span className="invisible">Chi tiết</span>
                </div>
                <ul className="divide-y border-y text-sm">
                  {history.orders.map((order) => (
                    <li
                      key={order.maDonHang}
                      className="grid grid-cols-[1fr_auto] items-center gap-2 py-4 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr_1fr_auto] lg:gap-3 lg:px-3"
                    >
                      <span className="break-all text-xs font-medium">
                        {code(order)}
                      </span>
                      <span className="col-start-1 row-start-2 lg:col-auto lg:row-auto">
                        {order.goiTinDang.tenGoi} · #{order.maTinDang}
                      </span>
                      <strong className="col-start-2 row-start-1 text-right font-semibold lg:col-auto lg:row-auto lg:text-left">
                        {money(order.soTienThanhToan)}
                      </strong>
                      <span className="col-start-1 row-start-3 text-xs text-slate-500 lg:col-auto lg:row-auto">
                        {date(order.ngayThanhToan)}
                      </span>
                      <span
                        className={`justify-self-end rounded-full px-2 py-1 text-xs font-medium lg:justify-self-start ${order.luotMienPhi ? "bg-blue-50 text-primary" : "bg-emerald-50 text-emerald-700"}`}
                      >
                        {order.luotMienPhi ? "Miễn phí" : "Thành công"}
                      </span>
                      <button
                        className="justify-self-end py-1 text-sm font-medium text-primary hover:underline"
                        aria-label={"Chi tiết giao dịch " + code(order)}
                        onClick={() => setSelected(order.maDonHang)}
                      >
                        Chi tiết
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span>{history.total} giao dịch</span>
                  <div className="flex items-center gap-3">
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label="Trang trước"
                      disabled={history.page <= 1}
                      onClick={() => change({ page: history.page - 1 })}
                    >
                      <ChevronLeft />
                    </Button>
                    Trang {history.page}/{history.totalPages}
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label="Trang sau"
                      disabled={history.page >= history.totalPages}
                      onClick={() => change({ page: history.page + 1 })}
                    >
                      <ChevronRight />
                    </Button>
                  </div>
                </div>
              </>
            )
          }
        </DashboardData>
      )}
      <Dialog.Root
        open={selected !== undefined}
        onOpenChange={(open) => {
          if (!open) setSelected(undefined);
        }}
      >
        {selected !== undefined && <Detail id={selected} />}
      </Dialog.Root>
    </section>
  );
}
