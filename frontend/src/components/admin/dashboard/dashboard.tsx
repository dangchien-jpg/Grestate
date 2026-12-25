import { formatPrice } from "@/lib/format-price";
import { createPortal } from "react-dom";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import {
  ArrowUp,
  ArrowDown,
  Download,
  Clock,
  LoaderCircle,
  RefreshCw,
  CircleCheck,
  TriangleAlert,
  ShieldCheck,
  House,
  UsersRound,
} from "lucide-react";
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
  "#6366f1",
  "#0ea5e9",
];
const quickFilters = [
  { label: "Hôm nay", days: 1, offset: 0 },
  { label: "Hôm qua", days: 1, offset: 1 },
  { label: "7 ngày", days: 7, offset: 0 },
  { label: "30 ngày", days: 30, offset: 0 },
];

function presetRange(days: number, offset = 0): DashboardDateRange {
  const today = new Date(Date.now() + 7 * 3600000 - offset * DAY)
    .toISOString()
    .slice(0, 10);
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
  badge,
  children,
}: {
  title: string;
  description?: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-sm border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        {badge}
      </div>
      {description && (
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      )}
      <div className="mt-5 flex flex-1 flex-col">{children}</div>
    </section>
  );
}
function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-h-36 flex-1 items-center justify-center text-center text-sm ">
      {children}
    </p>
  );
}

function TrendChart({ data }: { data: DashboardTrend[] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);
  const max = Math.max(1, ...data.map((item) => item.count));
  const step = 640 / Math.max(data.length, 1);
  return (
    <>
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
                <line
                  x1="48"
                  x2="695"
                  y1={y}
                  y2={y}
                  stroke="#dbe5f2"
                  strokeDasharray={tick ? "4 5" : undefined}
                />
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
            const width = Math.min(40, step * 0.7);
            const x = 50 + index * step;
            return (
              <g key={item.date}>
                <rect
                  x={x + (step - width) / 2}
                  y={210 - height}
                  width={width}
                  height={height}
                  rx="2"
                  fill="#2563eb"
                  tabIndex={0}
                >
                  <title>
                    {item.date.split("-").reverse().join("/")}: {item.count} tin
                  </title>
                </rect>
                {item.count > 0 && step >= 20 && (
                  <text
                    x={x + step / 2}
                    y={204 - height}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#334155"
                  >
                    {item.count}
                  </text>
                )}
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
      <details className="mt-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <summary className="cursor-pointer font-medium">
          Xem số liệu theo ngày
        </summary>
        <div className="mt-2 max-h-48 overflow-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="py-2">Ngày</th>
                <th>Số tin mới</th>
                <th className="text-right">Tỉ trọng</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.date}>
                  <td className="py-1">
                    {item.date.split("-").reverse().join("/")}
                  </td>
                  <td>{number.format(item.count)}</td>
                  <td className="text-right">
                    {total ? ((item.count * 100) / total).toFixed(1) : "0.0"}%
                  </td>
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
  const stops: string[] = [];
  let cumulative = 0;
  for (const [index, item] of data.entries()) {
    if (!item.count) continue;
    const start = (cumulative / total) * 100;
    cumulative += item.count;
    stops.push(
      `${colors[index % colors.length]} ${start}% ${(cumulative / total) * 100}%`,
    );
  }

  return (
    <div className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-x-6 gap-y-4 py-2">
      <div
        className="grid size-48 shrink-0 place-items-center rounded-full"
        style={{
          background: total ? `conic-gradient(${stops.join(", ")})` : "#e2e8f0",
        }}
        role="img"
        aria-label={`Phân bố trạng thái của ${total} tin đăng`}
      >
        <div className="grid size-34 place-content-center rounded-full bg-white text-center">
          <strong className="text-3xl">{number.format(total)}</strong>
          <span className="text-xs text-muted-foreground">Tổng tin đăng</span>
        </div>
      </div>
      <ul className="min-w-0 max-w-sm grow basis-48 text-xs">
        {data.map((item, index) => (
          <li
            key={item.status}
            className="grid grid-cols-[0.625rem_minmax(0,1fr)_auto_3.5rem] items-center gap-x-2 py-1"
            style={{ opacity: item.count ? 1 : 0.45 }}
          >
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: colors[index % colors.length] }}
            />
            <span className="min-w-0">
              {statusLabels[item.status] ?? item.status}
            </span>
            <strong className="text-right tabular-nums">
              {number.format(item.count)}
            </strong>
            <span className="text-right text-xs tabular-nums text-muted-foreground">
              {(total ? (item.count * 100) / total : 0).toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const queueLabels = {
  broker: "Hồ sơ môi giới",
  post: "Chờ duyệt",
  verification: "Chờ xác thực",
  report: "Báo cáo",
};
const paths = {
  post: "/admin/censor",
  verification: "/admin/verify-post",
  broker: "/admin/brokers",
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
  const pending =
    snapshot.pendingPosts +
    snapshot.pendingChecks +
    snapshot.pendingReports +
    snapshot.pendingBrokers;
  const cleared = [
    !snapshot.pendingPosts && "Tin chờ duyệt",
    !snapshot.pendingChecks && "Tin chờ xác thực",
    !snapshot.pendingBrokers && "Hồ sơ môi giới",
    !snapshot.pendingReports && "Báo cáo",
  ].filter(Boolean);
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
      title: "Hồ sơ môi giới chờ duyệt",
      count: snapshot.pendingBrokers,
      at: snapshot.oldest.broker,
      link: paths.broker,
      empty: "Không có hồ sơ chờ",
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
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {cards.map((card, index) => {
          const waiting = "at" in card && card.count > 0;
          const Icon = waiting
            ? TriangleAlert
            : [CircleCheck, CircleCheck, ShieldCheck, House, UsersRound][index];
          const iconTone = waiting
            ? "bg-amber-50 text-amber-600"
            : index === 4
              ? "bg-indigo-50 text-indigo-600"
              : index === 3
                ? "bg-blue-50 text-blue-600"
                : "bg-emerald-50 text-emerald-600";
          const content = (
            <>
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-sm text-slate-600">{card.title}</p>
                <span
                  className={`grid size-9 shrink-0 place-items-center rounded-sm ${iconTone}`}
                >
                  <Icon className="size-6" aria-hidden="true" />
                </span>
              </div>
              <strong className="my-2 block text-3xl font-bold text-slate-950">
                {Number.isFinite(card.count)
                  ? number.format(card.count)
                  : "\u2014"}
              </strong>
              {card.at ? (
                <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                  <Clock className="mr-1 size-3.5" />
                  Chờ lâu nhất {formatWait(card.at, snapshot.updatedAt)}
                </span>
              ) : "at" in card ? (
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${card.count > 0 ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}
                >
                  <span className="mr-1 self-center size-1.5 rounded-full bg-emerald-500" />
                  {card.empty}
                </span>
              ) : index === 4 ? (
                <span className="text-sm font-medium text-blue-600">
                  {"Xem danh s\u00e1ch \u2192"}
                </span>
              ) : (
                <span className="text-sm text-slate-500">{card.empty}</span>
              )}
            </>
          );
          const style = `group rounded-sm border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${waiting ? "border-l-4 border-l-amber-500" : ""}`;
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
      <div className="grid items-stretch gap-6 xl:grid-cols-[2fr_1fr]">
        <Panel
          title="Hàng đợi xử lý"
          description="Chờ lâu nhất xếp trên"
          badge={
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs text-amber-700">
              {pending} mục cần xử lý
            </span>
          }
        >
          {!snapshot.queue.length && <Empty>Đã xử lý hết hàng đợi.</Empty>}
          {snapshot.queue.map((row) => (
            <div
              key={row.kind + row.id}
              className="flex flex-wrap items-center gap-3 border-t border-slate-100 py-4 text-sm transition-colors hover:bg-slate-50"
            >
              <div className="min-w-32 flex-1">
                <p className="break-words font-semibold">
                  <span className="mr-2 inline-block rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                    {queueLabels[row.kind]}
                  </span>
                  {row.title}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  #{row.postId ?? row.id}
                  {row.dienTich != null && (
                    <span>· {number.format(Number(row.dienTich))} m²</span>
                  )}
                  {!!row.soPhongNgu && <span>· {row.soPhongNgu} PN</span>}
                  {row.giaNiemYet != null && (
                    <span>· {formatPrice(Number(row.giaNiemYet))}</span>
                  )}
                  <span className="inline-flex items-center gap-1 rounded bg-rose-50 px-2 py-0.5 text-rose-600">
                    <Clock className="size-3" /> Chờ{" "}
                    {formatWait(row.at, snapshot.updatedAt)}
                  </span>
                </div>
              </div>
              <Link
                className="rounded-sm bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                to={
                  row.kind === "verification" || row.kind === "broker"
                    ? paths[row.kind] + "/" + row.id
                    : paths[row.kind] + "?item=" + row.id
                }
              >
                Xử lý
              </Link>
            </div>
          ))}
          {pending > 0 && cleared.length > 0 && (
            <p className="-mx-5 -mb-5 mt-auto flex items-center gap-2 rounded-b-xl border-t border-slate-100 bg-slate-50 px-5 py-3 text-xs text-slate-500">
              <CircleCheck className="size-4 shrink-0 text-emerald-500" />
              Không còn mục cần xử lý trong các nhóm {cleared.join(", ")}.
            </p>
          )}
        </Panel>
        <Panel
          title="Hoạt động gần đây"
          badge={
            <span className="text-xs text-slate-400">
              {activity.length} mục mới nhất
            </span>
          }
        >
          {!activity.length && <Empty>Chưa có hoạt động.</Empty>}
          {activity.map((a, i) => (
            <div
              key={i}
              className="relative flex items-start flex-wrap gap-x-3 py-2 text-sm before:absolute before:bottom-0 before:left-1 before:top-0 before:w-px before:bg-slate-200"
            >
              <span
                className="relative z-10 mt-1.5 size-2 shrink-0 rounded-full bg-emerald-500 ring-4 ring-white"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                {a.text.split(/(#[0-9]+)/).map((part, index) =>
                  part.startsWith("#") ? (
                    <strong key={index} className="text-blue-600">
                      {part}
                    </strong>
                  ) : (
                    part
                  ),
                )}
              </span>
              <time className="shrink-0 text-xs text-slate-400">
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
    if (current == null || previous == null)
      return { text: "Chưa đủ dữ liệu so sánh", direction: 0 };
    const direction = Math.sign(current - previous);
    if (previous === 0 && current > 0)
      return { text: "Mới phát sinh", direction };
    const percent = previous
      ? (Math.abs(current - previous) / previous) * 100
      : 0;
    return {
      text: percent.toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "%",
      direction,
    };
  };
  const period = data.period;
  const metricCards = [
    {
      label: "Tin mới",
      value: newPosts,
      ...comparison(newPosts, period.previousPosts),
    },
    {
      label: "Người dùng mới",
      value: period.users,
      ...comparison(period.users, period.previousUsers),
    },
    {
      label: "Tỉ lệ duyệt",
      value:
        period.approvalRate == null
          ? "—"
          : period.approvalRate.toLocaleString("vi-VN", {
              maximumFractionDigits: 1,
            }) + "%",
      ...comparison(period.approvalRate, period.previousApprovalRate),
    },
    {
      label: "Lượt duyệt tin thành công",
      value: period.approved,
      ...comparison(period.approved, period.previousApproved),
    },
  ];
  const exportCsv = () => {
    const rows = [
      ["Từ ngày", range.startDate, "Đến ngày", range.endDate],
      ...metricCards.map((card) => [
        card.label,
        card.value,
        (card.direction > 0 ? "Tăng " : card.direction < 0 ? "Giảm " : "") +
          card.text,
      ]),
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
              className="bg-white rounded-sm border-slate-200"
              onClick={exportCsv}
            >
              <Download className="text-emerald-600" />
              Xuất báo cáo
            </Button>
          </>,
          actionsTarget,
        )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map(({ label, value, text, direction }) => (
          <div
            key={label}
            className="rounded-sm border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <strong className="my-2 block text-3xl text-slate-950">
              {value}
            </strong>
            <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 font-medium ${direction > 0 ? "bg-emerald-50 text-emerald-700" : direction < 0 ? "bg-rose-50 text-rose-700" : "text-slate-500"}`}
              >
                {direction > 0 && (
                  <ArrowUp aria-label="Tăng" className="size-4" />
                )}
                {direction < 0 && (
                  <ArrowDown aria-label="Giảm" className="size-4" />
                )}
                {text}
              </span>
              {text !== "Chưa đủ dữ liệu so sánh" && "so với kỳ trước"}
            </p>
          </div>
        ))}
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-5">
        <div className="grid min-w-0 xl:col-span-3">
          <Panel
            title="Tin mới theo ngày"
            badge={
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-600">
                Tổng cộng {number.format(newPosts)} tin mới
              </span>
            }
          >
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
    <div className="space-y-6 bg-slate-50 p-4 sm:p-6">
      <CurrentDashboard key={revision} retry={refresh} />
      <h2 className="text-lg font-semibold text-slate-900">
        Thống kê theo thời gian
      </h2>
      <div className="rounded-sm border border-slate-200 bg-white p-4 shadow-sm">
        <form
          onSubmit={applyRange}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="flex max-w-full overflow-x-auto rounded-sm border bg-slate-100 p-0.5">
            {quickFilters.map(({ label, days, offset }) => {
              const preset = presetRange(days, offset);
              const selected =
                range.startDate === preset.startDate &&
                range.endDate === preset.endDate;
              return (
                <Button
                  type="button"
                  key={label}
                  aria-pressed={selected}
                  variant="ghost"
                  className={
                    selected
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-600"
                  }
                  onClick={() => selectPreset(days, offset)}
                >
                  {label}
                </Button>
              );
            })}
          </div>
          <div className="flex max-w-full items-center gap-1 rounded-sm border px-2 text-xs text-slate-600">
            <label className="min-w-0">
              <span className="sr-only">Từ ngày</span>
              <input
                required
                type="date"
                value={draft.startDate}
                onChange={(event) =>
                  setDraft({ ...draft, startDate: event.target.value })
                }
                className="h-9 w-full min-w-0 bg-transparent"
              />
            </label>
            →{" "}
            <label className="min-w-0">
              <span className="sr-only">Đến ngày</span>
              <input
                required
                type="date"
                value={draft.endDate}
                onChange={(event) =>
                  setDraft({ ...draft, endDate: event.target.value })
                }
                className="h-9 w-full min-w-0 bg-transparent"
              />
            </label>
          </div>
          <Button type="submit" className="h-9 rounded-sm bg-blue-600 px-4">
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
            className="ml-auto flex flex-wrap items-center justify-end gap-3 text-xs text-slate-500"
          />
        </form>
        {filterError && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {filterError}
          </p>
        )}
        <p className="sr-only" aria-live="polite">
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
