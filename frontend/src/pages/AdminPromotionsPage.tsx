import { useEffect, useState } from "react";
import { Pause, Pencil, Play, Plus } from "lucide-react";
import AdminLayout from "@/components/admin/admin-layout";
import PromotionDialog from "@/components/admin/promotions/promotion-dialog";
import { Button } from "@/components/ui/button";
import {
  adminPromotionService as service,
  type Promotion,
} from "@/services/adminPromotionService";

const filters = ["Tất cả", "Đang bật", "Đã tắt"];
const columns = [
  "Tên ưu đãi",
  "Gói tin",
  "Đối tượng",
  "Mức giảm",
  "Lượt/người",
  "Đã dùng",
  "Thời gian",
  "Trạng thái",
  "Thao tác",
];
const date = (value: string) => new Date(value).toLocaleDateString("vi-VN");

const AdminPromotionsPage = () => {
  const [items, setItems] = useState<Promotion[]>([]);
  const [filter, setFilter] = useState(0);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState("loading");
  const [dialog, setDialog] = useState<{
    item?: Promotion;
    toggle?: boolean;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    service
      .fetchPromotions(signal)
      .then((data) => {
        if (signal.aborted) return;
        setItems(data);
        setState("ready");
      })
      .catch(() => {
        if (!signal.aborted) setState("error");
      });
    return () => controller.abort();
  }, [revision]);

  const reload = () => {
    setState("loading");
    setRevision((n) => n + 1);
  };
  const enabled = items.filter((item) => item.dangHoatDong).length;
  const counts = [items.length, enabled, items.length - enabled];
  const visible = items.filter(
    (item) => !filter || item.dangHoatDong === (filter === 1),
  );

  return (
    <AdminLayout title="Quản lý ưu đãi">
      <section className="m-4 flex min-w-0 grow flex-col rounded-sm border bg-white p-4 sm:m-6 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Danh sách chương trình ưu đãi</h2>
          </div>
          <Button
            className="rounded-sm bg-emerald-700 text-white hover:bg-emerald-800"
            disabled={state !== "ready"}
            onClick={() => setDialog({})}
          >
            <Plus /> Thêm ưu đãi
          </Button>
        </div>
        <div
          className="mb-4 flex gap-2 overflow-x-auto"
          role="group"
          aria-label="Trạng thái ưu đãi"
        >
          {filters.map((label, i) => (
            <button
              key={label}
              aria-pressed={filter === i}
              onClick={() => setFilter(i)}
              className="shrink-0 rounded-full border px-4 py-2 text-sm hover:bg-slate-50 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white"
            >
              {label} {state === "ready" && "(" + counts[i] + ")"}
            </button>
          ))}
        </div>
        {state === "loading" ? (
          <p role="status" className="m-auto p-8">
            Đang tải ưu đãi...
          </p>
        ) : state === "error" ? (
          <div role="alert" className="m-auto space-y-3 text-center">
            <p>Không thể tải danh sách ưu đãi.</p>
            <Button variant="outline" onClick={reload}>
              Thử lại
            </Button>
          </div>
        ) : !visible.length ? (
          <p className="m-auto p-8 text-slate-500">
            Chưa có ưu đãi trong mục này.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table
              aria-label="Chương trình ưu đãi"
              className="w-full min-w-[64rem] text-center text-sm tabular-nums"
            >
              <thead className="border-b bg-slate-50 text-xs text-slate-500">
                <tr>
                  {columns.map((name) => (
                    <th key={name} scope="col" className="whitespace-nowrap px-3 py-3 text-center first:text-left">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => {
                  const on = item.dangHoatDong;
                  const label = on ? "Tắt ưu đãi" : "Bật ưu đãi";
                  return (
                    <tr
                      key={item.maUuDai}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60"
                    >
                      <td className="max-w-60 break-words px-3 py-4 text-left font-medium">
                        {item.tenUuDai}
                        <p className="mt-1 text-xs text-slate-500">
                          {item.maChuongTrinh}
                        </p>
                      </td>
                      <td className="max-w-40 break-words px-3 py-4">{item.goiTinDang.tenGoi}</td>
                      <td className="whitespace-nowrap px-3 py-4">
                        {item.doiTuong === "NGUOI_MOI" ? "Người mới" : "Tất cả"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 font-semibold">
                        {item.giaTriGiam.toLocaleString("vi-VN")}
                        {item.loaiGiamGia === "PHAN_TRAM" ? "%" : " ₫"}
                      </td>
                      <td className="px-3 py-4">{item.soLuotMoiNguoi}</td>
                      <td className="px-3 py-4">{item._count.luotSuDungs}</td>
                      <td className="whitespace-nowrap px-3 py-4 text-xs">
                        Từ {date(item.ngayBatDau)}
                        <p className="mt-1 text-slate-500">
                          {item.ngayKetThuc
                            ? "Đến " + date(item.ngayKetThuc)
                            : "Không giới hạn"}
                        </p>
                      </td>
                      <td className="px-3 py-4">
                        <span
                          className={
                            "whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium " +
                            (on
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-slate-100 text-slate-600")
                          }
                        >
                          {on ? "Đang bật" : "Đã tắt"}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex justify-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-primary"
                            title="Chỉnh sửa"
                            aria-label={"Chỉnh sửa " + item.tenUuDai}
                            onClick={() => setDialog({ item })}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={on ? "text-red-600" : "text-emerald-700"}
                            title={label}
                            aria-label={label + " " + item.tenUuDai}
                            onClick={() => setDialog({ item, toggle: true })}
                          >
                            {on ? <Pause /> : <Play />}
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
        {dialog && (
          <PromotionDialog
            {...dialog}
            onClose={() => setDialog(null)}
            onSaved={() => {
              setDialog(null);
              setFilter(0);
              reload();
            }}
          />
        )}
      </section>
    </AdminLayout>
  );
};

export default AdminPromotionsPage;
