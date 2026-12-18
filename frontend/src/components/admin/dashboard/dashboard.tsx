import { createPortal } from "react-dom";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowUp, ArrowDown, FileUp, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  dashboardService,
  dashboardError,
  type DashboardDateRange,
  type PeriodStats,
  type DashboardTrend,
  type DashboardStatus,
  type DashboardLocation,
} from "@/services/dashboardService";

const DAY = 86400000;
const number = new Intl.NumberFormat("vi-VN");
const statusLabels: Record<string, string> = {
  CHO_KIEM_DUYET: "Chờ kiểm duyệt",
  DA_DUYET: "Đang hiển thị",
  TU_CHOI: "Từ chối",
  HET_HAN: "Hết hạn",
  DA_AN: "Đã ẩn",
  BI_GO: "Bị gỡ",
};
const colors = [
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#64748b",
  "#8b5cf6",
  "#0ea5e9",
];
const quickFilters = [
  { label: "Hôm nay", days: 1, offset: 0 },
  { label: "Hôm qua", days: 1, offset: 1 },
  { label: "7 ngày", days: 7, offset: 0 },
  { label: "30 ngày", days: 30, offset: 0 },
];

function presetRange(days: number, offset = 0): DashboardDateRange {
  const today = new Date(Date.now() + 7 * 3600000 - offset * DAY).toISOString().slice(0, 10);
  return {
    startDate: new Date(Date.parse(today) - (days - 1) * DAY)
      .toISOString()
      .slice(0, 10),
    endDate: today,
  };
}
function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-sm  bg-white p-5 shadow-sm">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 text-sm ">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-h-36 items-center justify-center text-center text-sm ">
      {children}
    </p>
  );
}

function TrendChart({ data }: { data: DashboardTrend[] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  if (!total) return <Empty>Chưa có tin mới trong khoảng thời gian này.</Empty>;
  const max = Math.max(1, ...data.map((item) => item.count));
  const step = 640 / Math.max(data.length, 1);
  return (
    <>
      <p className="mb-3 text-sm ">
        Tổng cộng{" "}
        <strong className="text-slate-900">{number.format(total)}</strong> tin
        mới
      </p>
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 720 250"
          role="img"
          aria-label="Số tin đăng mới theo ngày"
          className="w-full min-w-100"
        >
          {[0, 1, 2, 3, 4].map((tick) => {
            const value = Math.ceil(max / 4) * tick;
            const ceiling = Math.ceil(max / 4) * 4;
            const y = 210 - (value / ceiling) * 180;
            return (
              <g key={tick}>
                <line x1="48" x2="695" y1={y} y2={y} stroke="#e2e8f0" />
                <text
                  x="39"
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748b"
                >
                  {number.format(value)}
                </text>
              </g>
            );
          })}
          {data.map((item, index) => {
            const height = (item.count / (Math.ceil(max / 4) * 4)) * 180;
            const x = 50 + index * step;
            return (
              <g key={item.date}>
                <rect
                  x={x + step * 0.15}
                  y={210 - height}
                  width={step * 0.7}
                  height={height}
                  rx="2"
                  fill="var(--primary)"
                  tabIndex={0}
                >
                  <title>
                    {item.date.split("-").reverse().join("/")}: {item.count} tin
                  </title>
                </rect>
                {(index % Math.max(1, Math.ceil(data.length / 7)) === 0 ||
                  index === data.length - 1) && (
                  <text
                    x={x + step / 2}
                    y="232"
                    textAnchor="middle"
                    fontSize="11"
                    fill="#64748b"
                  >
                    {item.date.slice(8)}/{item.date.slice(5, 7)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <details className="mt-2 text-sm ">
        <summary className="cursor-pointer">Xem số liệu theo ngày</summary>
        <div className="mt-2 max-h-48 overflow-auto">
          <table className="w-full text-left">
            <thead>
              <tr>
                <th className="py-2">Ngày</th>
                <th>Số tin mới</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.date}>
                  <td className="py-1">
                    {item.date.split("-").reverse().join("/")}
                  </td>
                  <td>{number.format(item.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

function StatusChart({
  data,
  total,
}: {
  data: DashboardStatus[];
  total: number;
}) {
  if (!total) return <Empty>Chưa có tin đăng.</Empty>;
  const stops: string[] = [];
  let cumulative = 0;
  for (const [index, item] of data.entries()) {
    if (!item.count) continue;
    const start = (cumulative / total) * 100;
    cumulative += item.count;
    stops.push(`${colors[index % colors.length]} ${start}% ${(cumulative / total) * 100}%`);
  }

  return (
    <div className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-x-6 gap-y-4 py-2">
      <div
        className="grid size-44 shrink-0 place-items-center rounded-full"
        style={{ background: `conic-gradient(${stops.join(", ")})` }}
        role="img"
        aria-label={`Phân bố trạng thái của ${total} tin đăng`}
      >
        <div className="grid size-32 place-content-center rounded-full bg-white text-center">
          <strong className="text-3xl">{number.format(total)}</strong>
          <span className="text-xs text-muted-foreground">Tổng tin đăng</span>
        </div>
      </div>
      <ul className="min-w-0 max-w-sm grow basis-56 divide-y divide-border/60 text-sm">
        {data.map((item, index) => (
          <li key={item.status} className="grid grid-cols-[0.625rem_minmax(0,1fr)_auto_3.5rem] items-center gap-x-2 py-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: colors[index % colors.length] }}
            />
            <span className="min-w-0">
              {statusLabels[item.status] ?? item.status}
            </span>
            <strong className="text-right tabular-nums">{number.format(item.count)}</strong>
            <span className="text-right text-xs tabular-nums text-muted-foreground">
              {((item.count / total) * 100).toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const queueLabels = {
  post: "Chờ duyệt",
  verification: "Chờ xác thực",
  report: "Báo cáo",
};
const paths = {
  post: "/admin/censor",
  verification: "/admin/verify-post",
  report: "/admin/reports",
};
const formatWait = (at: string, now: string) => {
  const minutes = Math.max(
    0,
    Math.floor((Date.parse(now) - Date.parse(at)) / 60000),
  );
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} giờ` : `${Math.floor(hours / 24)} ngày`;
};

function CurrentDashboard({ retry }: { retry: () => void }) {
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof dashboardService.current>
  > | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    dashboardService
      .current(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setResult(value);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(dashboardError(err));
      });
    return () => controller.abort();
  }, []);
  if (error)
    return (
      <p role="alert">
        {error} <Button onClick={retry}>Thử lại</Button>
      </p>
    );
  if (!result) return <p role="status">Đang tải tổng quan…</p>;
  const { snapshot, activity } = result;
  const cards = [
    {
      title: "Tin chờ duyệt",
      count: snapshot.pendingPosts,
      at: snapshot.oldest.post,
      link: paths.post,
      empty: "Không có tin chờ",
    },
    {
      title: "Tin chờ xác thực",
      count: snapshot.pendingChecks,
      at: snapshot.oldest.verification,
      link: paths.verification,
      empty: "Không có hồ sơ chờ",
    },
    {
      title: "Báo cáo chưa xử lý",
      count: snapshot.pendingReports,
      at: snapshot.oldest.report,
      link: paths.report,
      empty: "Không có báo cáo chờ",
    },
    {
      title: "Tin đăng đang hiển thị",
      count: snapshot.live,
      empty:
        snapshot.live > 0
          ? "Đang công khai và còn hạn"
          : "Chưa có tin đang hiển thị",
    },
    {
      title: "Người dùng đang hoạt động",
      count: snapshot.activeUsers,
      link: "/admin/users",
      empty: "Xem danh sách người dùng",
    },
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5 ">
        {cards.map((card) => {
          const content = (
            <>
              <p className="text-sm ">{card.title}</p>
              <strong className="my-2 block text-3xl text-primary">
                {Number.isFinite(card.count) ? number.format(card.count) : "—"}
              </strong>
              <span
                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                  card.count > 0
                    ? "bg-amber-50 text-amber-800"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {card.at
                  ? "Chờ lâu nhất " + formatWait(card.at, snapshot.updatedAt)
                  : card.empty}
              </span>
            </>
          );
          const style =
            "rounded-sm border p-5 shadow-sm " +
            (card.at ? "bg-card" : "bg-card");
          return card.link ? (
            <Link key={card.title} to={card.link} className={style}>
              {content}
            </Link>
          ) : (
            <div key={card.title} className={style}>
              {content}
            </div>
          );
        })}
      </div>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Panel title="Hàng đợi xử lý" description="Chờ lâu nhất xếp trên">
          {!snapshot.queue.length && <Empty>Đã xử lý hết hàng đợi.</Empty>}
          {snapshot.queue.map((row) => (
            <div
              key={row.kind + row.id}
              className="flex flex-wrap items-center gap-3 border-t py-3 text-sm"
            >
              <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">
                {queueLabels[row.kind]}
              </span>
              <span className="min-w-32 flex-1 break-words">
                #{row.postId} · {row.title}
              </span>
              <span className="text-xs ">
                {formatWait(row.at, snapshot.updatedAt)}
              </span>
              <Link
                className="rounded-md bg-primary px-3 py-2 text-primary-foreground"
                to={
                  row.kind === "verification"
                    ? paths.verification + "/" + row.id
                    : paths[row.kind] + "?item=" + row.id
                }
              >
                Xử lý
              </Link>
            </div>
          ))}
        </Panel>
        <Panel title="Hoạt động gần đây">
          {!activity.length && <Empty>Chưa có hoạt động.</Empty>}
          {activity.map((a, i) => (
            <div
              key={i}
              className="flex items-start justify-between gap-3 border-t py-3 text-sm"
            >
              <span>{a.text}</span>
              <time className="shrink-0 text-xs ">
                {new Date(a.at).toLocaleString("vi-VN", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            </div>
          ))}
        </Panel>
      </div>
    </>
  );
}

type DashboardData = {
  period: PeriodStats;
  reasons: { reason: string; count: number }[];
  loadedAt: string;
  trend: DashboardTrend[];
  statuses: DashboardStatus[];
  total: number;
  locations: DashboardLocation[];
};

function DashboardContent({
  range,
  onRefresh,
  actionsTarget,
}: {
  range: DashboardDateRange;
  onRefresh: () => void;
  actionsTarget: HTMLDivElement | null;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    Promise.all([
      dashboardService.period(range, signal),
      dashboardService.postTrend(range, signal),
      dashboardService.postStatuses(signal, range),
      dashboardService.topLocations(signal, range),
      dashboardService.reasons(range, signal),
    ])
      .then(([period, trend, statuses, locations, reasons]) => {
        if (!signal.aborted)
          setData({
            period,
            reasons,
            loadedAt: new Date().toISOString(),
            trend: trend.data,
            statuses: statuses.data,
            total: statuses.total,
            locations: locations.data,
          });
      })
      .catch((failure: unknown) => {
        if (!signal.aborted) setError(dashboardError(failure));
      });
    return () => controller.abort();
  }, [range]);
  if (error)
    return (
      <div
        role="alert"
        className="rounded-sm border border-red-200 bg-red-50 p-6 text-sm text-red-700"
      >
        <p>{error}</p>
        <Button variant="outline" className="mt-3" onClick={onRefresh}>
          Thử lại
        </Button>
      </div>
    );
  if (!data)
    return (
      <div
        role="status"
        className="flex min-h-80 items-center justify-center gap-2 "
      >
        <LoaderCircle className="size-5 animate-spin" />
        Đang tải dashboard...
      </div>
    );
  const newPosts = data.trend.reduce((sum, day) => sum + day.count, 0);
  const comparison = (current: number | null, previous: number | null) => {
    if (current == null || previous == null) return { text: "Chưa đủ dữ liệu so sánh", direction: 0 };
    const direction = Math.sign(current - previous);
    if (previous === 0 && current > 0) return { text: "Mới phát sinh", direction };
    const percent = previous ? Math.abs(current - previous) / previous * 100 : 0;
    return { text: percent.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "%", direction };
  };
  const period = data.period;
  const metricCards = [
    { label: "Tin mới", value: newPosts, ...comparison(newPosts, period.previousPosts) },
    { label: "Người dùng mới", value: period.users, ...comparison(period.users, period.previousUsers) },
    { label: "Tỉ lệ duyệt", value: period.approvalRate == null ? "—" : period.approvalRate.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "%", ...comparison(period.approvalRate, period.previousApprovalRate) },
    { label: "Lượt duyệt tin thành công", value: period.approved, ...comparison(period.approved, period.previousApproved) },
  ];
  const exportCsv = () => {
    const rows = [
      ["Từ ngày", range.startDate, "Đến ngày", range.endDate],
      ...metricCards.map(card => [card.label, card.value, (card.direction > 0 ? "Tăng " : card.direction < 0 ? "Giảm " : "") + card.text]),
      ["Ngày", "Tin mới"],
      ...data.trend.map((x) => [x.date, x.count]),
      ["Trạng thái", "Số tin"],
      ...data.statuses.map((x) => [
        statusLabels[x.status] ?? x.status,
        x.count,
      ]),
      ["Lý do từ chối", "Số lần"],
      ...data.reasons.map((x) => [x.reason, x.count]),
      ["Tỉnh/thành", "Số tin"],
      ...data.locations.map((x) => [x.tenTinhThanh, x.count]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((cell) => {
            const value = String(cell);
            return (
              '"' +
              (/^[=+@\-\t\r]/.test(value) ? "'" : "") +
              value.replaceAll('"', '""') +
              '"'
            );
          })
          .join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `grestate-${range.startDate}-${range.endDate}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      {actionsTarget &&
        createPortal(
          <>
            <span>
              Cập nhật lúc {new Date(data.loadedAt).toLocaleTimeString("vi-VN")}
            </span>
            <Button
              type="button"
              variant="outline"
              className="bg-emerald-700 text-white rounded-sm"
              onClick={exportCsv}
            >
              <FileUp />
              Xuất báo cáo
            </Button>
          </>,
          actionsTarget,
        )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map(({label, value, text, direction}) => (
          <div key={label} className="rounded-sm border bg-card p-5">
            <p className="text-sm ">{label}</p>
            <strong className="my-2 block text-3xl text-primary">
              {value}
            </strong>
            <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              <span className={direction ? "inline-flex items-center gap-1 font-semibold text-emerald-700" : ""}>
                {direction > 0 && <ArrowUp aria-label="Tăng" className="size-4" />}
                {direction < 0 && <ArrowDown aria-label="Giảm" className="size-4" />}
                {text}
              </span>
              {text !== "Chưa đủ dữ liệu so sánh" && "so với kỳ trước"}
            </p>
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-5">
        <div className="grid min-w-0 xl:col-span-3">
          <Panel title="Tin mới theo ngày" description="">
            <TrendChart data={data.trend} />
          </Panel>
        </div>
        <div className="grid min-w-0 xl:col-span-2">
          <Panel
            title="Trạng thái tin đăng"
            description={`${data.total} tin được tạo trong kỳ, chưa bị xóa`}
          >
            <StatusChart data={data.statuses} total={data.total} />
          </Panel>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Lý do từ chối phổ biến">
          {!data.reasons.length && (
            <Empty>Chưa ghi nhận lý do từ chối trong kỳ.</Empty>
          )}
          {data.reasons.map((row) => (
            <div
              key={row.reason}
              className="flex justify-between gap-4 border-t py-3 text-sm"
            >
              <span className="break-words min-w-0">{row.reason}</span>
              <strong>{row.count}</strong>
            </div>
          ))}
        </Panel>
        <Panel
          title="Top 5 tỉnh/thành có nhiều tin"
          description="Theo số tin được tạo trong kỳ."
        >
          {!data.locations.length ? (
            <Empty>Chưa có tin trong khoảng thời gian này.</Empty>
          ) : (
            <ol className="space-y-4">
              {data.locations.map((item, index) => (
                <li key={item.maTinhThanh} className="flex items-center gap-3">
                  <span className="w-5 text-sm text-slate-400">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex justify-between gap-3 text-sm">
                      <span>{item.tenTinhThanh}</span>
                      <strong>{number.format(item.count)} tin</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{
                          width:
                            (item.count /
                              Math.max(
                                1,
                                ...data.locations.map(
                                  (location) => location.count,
                                ),
                              )) *
                              100 +
                            "%",
                        }}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </>
  );
}

export default function Dashboard() {
  const [actionsTarget, setActionsTarget] = useState<HTMLDivElement | null>(
    null,
  );
  const [range, setRange] = useState(() => presetRange(1));
  const [draft, setDraft] = useState(range);
  const [filterError, setFilterError] = useState("");
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision((value) => value + 1);
  function applyRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const days =
      (Date.parse(draft.endDate) - Date.parse(draft.startDate)) / DAY + 1;
    if (!Number.isFinite(days) || days < 1 || days > 90) {
      setFilterError("Vui lòng chọn khoảng ngày hợp lệ, tối đa 90 ngày.");
      return;
    }
    setFilterError("");
    setRange({ ...draft });
  }
  function selectPreset(days: number, offset: number) {
    const next = presetRange(days, offset);
    setDraft(next);
    setRange(next);
    setFilterError("");
  }
  return (
    <div className="space-y-5 bg-[#dedede] p-4 sm:p-6">
      <CurrentDashboard key={revision} retry={refresh} />
      <h2 className="text-sm font-semibold ">Thống kê theo thời gian</h2>
      <div className="rounded-sm border border-slate-200 bg-white p-4">
        <form onSubmit={applyRange} className="flex flex-wrap items-end gap-3">
          <div className="flex flex-wrap gap-2 self-end">
            {quickFilters.map(({ label, days, offset }) => {
              const preset = presetRange(days, offset);
              const selected = range.startDate === preset.startDate && range.endDate === preset.endDate;
              return (
                <Button
                  type="button"
                  key={label}
                  aria-pressed={selected}
                  variant={selected ? "default" : "outline"}
                  onClick={() => selectPreset(days, offset)}
                >
                  {label}
                </Button>
              );
            })}
          </div>
          <label className="grid gap-1 text-xs font-medium ">
            Từ ngày
            <input
              required
              type="date"
              value={draft.startDate}
              onChange={(event) =>
                setDraft({ ...draft, startDate: event.target.value })
              }
              className="h-8 rounded-sm border border-[#ccc] bg-white px-2 text-sm"
            />
          </label>
          <label className="grid gap-1 text-xs font-medium ">
            Đến ngày
            <input
              required
              type="date"
              value={draft.endDate}
              onChange={(event) =>
                setDraft({ ...draft, endDate: event.target.value })
              }
              className="h-8 rounded-sm border border-[#ccc] bg-white px-2 text-sm"
            />
          </label>
          <Button type="submit" className="px-4">
            Áp dụng
          </Button>
          <div className="flex flex-wrap items-end justify-end gap-4">
            <Button
              variant="outline"
              className="rounded-sm bg-white"
              type="button"
              onClick={refresh}
            >
              <RefreshCw className="size-4" />
              Làm mới
            </Button>
          </div>
          <div
            ref={setActionsTarget}
            className="ml-auto flex items-center justify-end gap-3 whitespace-nowrap text-xs"
          />
        </form>
        {filterError && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {filterError}
          </p>
        )}
        <p className="mt-3 text-xs ">
          Đang xem: {range.startDate.split("-").reverse().join("/")} –{" "}
          {range.endDate.split("-").reverse().join("/")}.
        </p>
      </div>
      <DashboardContent
        key={range.startDate + range.endDate + revision}
        range={range}
        actionsTarget={actionsTarget}
        onRefresh={refresh}
      />
    </div>
  );
}
