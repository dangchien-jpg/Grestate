import { UserAvatar } from "@/components/ui/avatar";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { ArrowRight, BadgeCheck } from "lucide-react";
import AdminLayout from "@/components/admin/admin-layout";
import QueueToolbar from "@/components/admin/queue-toolbar";
import { sentAt } from "@/components/admin/queue-date";
import { WaitingTime } from "@/components/admin/queue-time";
import BrokerReview from "@/components/admin/broker/broker-review";
import {
  adminBrokerService,
  statuses,
  type BrokerPage,
} from "@/services/adminBrokerService";

const columns = "xl:grid-cols-[2fr_1.5fr_1.2fr_8rem]";
const date = (value: string) =>
  value.slice(0, 10).split("-").reverse().join("/");

function BrokerQueue() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("status") ?? "";
  const status = Object.hasOwn(statuses, tab) ? tab : "CHO_XU_LY";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "", 10) || 1);
  const query = params.get("q") ?? "";
  const newest = params.get("order") === "desc";
  const [result, setResult] = useState<BrokerPage>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  function change(values: Record<string, string>) {
    setResult(undefined);
    setFailed(false);
    setParams(
      {
        status,
        q: query,
        order: newest ? "desc" : "asc",
        page: "1",
        ...values,
      },
      { replace: true },
    );
  }

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(
      async () => {
        try {
          const data = await adminBrokerService.list(
            {
              status,
              page,
              q: query,
              order: newest ? "desc" : "asc",
            },
            controller.signal,
          );
          if (controller.signal.aborted) return;
          if (page > Math.max(1, data.totalPages)) {
            setParams(
              (previous) => {
                previous.set("page", String(data.totalPages || 1));
                return previous;
              },
              { replace: true },
            );
            return;
          }
          setResult(data);
          setNow(Date.now());
        } catch {
          if (!controller.signal.aborted) setFailed(true);
        }
      },
      query ? 250 : 0,
    );
    const clock = window.setInterval(() => setNow(Date.now()), 60000);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.clearInterval(clock);
    };
  }, [status, page, query, newest, attempt, setParams]);

  return (
    <section className="flex grow flex-col overflow-hidden bg-white text-sm shadow-sm">
      <QueueToolbar
        title="Trạng thái hồ sơ môi giới"
        statuses={statuses}
        status={status}
        placeholder="Nhập mã hồ sơ, họ tên hoặc số điện thoại…"
        query={query}
        newest={newest}
        onStatus={(value) => change({ status: value })}
        onFilter={(q, desc) => change({ q, order: desc ? "desc" : "asc" })}
      />
      <div
        className={`hidden items-center gap-4 border-y  px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 xl:grid ${columns}`}
      >
        <span>Người đăng ký</span>
        <span>Chứng chỉ hành nghề</span>
        <span>Thời gian gửi</span>
        <span className="text-right">Xử lý</span>
      </div>
      {failed ? (
        <p role="alert" className="m-auto p-6">
          Không thể tải hồ sơ.{" "}
          <button
            className="text-blue-600 underline"
            onClick={() => {
              setFailed(false);
              retry((n) => n + 1);
            }}
          >
            Thử lại
          </button>
        </p>
      ) : !result ? (
        <p className="m-auto p-6">Đang tải hồ sơ…</p>
      ) : !result.total ? (
        <div className="m-auto p-8 text-center text-slate-500">
          <BadgeCheck className="mx-auto mb-3 size-10" />
          Không có hồ sơ phù hợp.
        </div>
      ) : (
        <>
          {result.items.map((row) => (
            <article
              key={row.maHoSo}
              className={`grid items-center gap-4 border-b border-slate-100 p-4 hover:bg-slate-50 sm:grid-cols-2 sm:px-6 ${columns}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar user={row.nguoiDung} className="size-11" />
                <div className="min-w-0 break-words">
                  <strong>{row.nguoiDung.hoTen}</strong>
                  <p className="mt-1 text-xs text-slate-500">
                    #{row.maHoSo} · {row.nguoiDung.soDienThoai}
                  </p>
                </div>
              </div>
              <div>
                Cấp ngày {date(row.ngayCapChungChi)}
                <p className="mt-1 text-xs text-slate-500">
                  Hết hạn {date(row.ngayHetHanChungChi)}
                </p>
              </div>
              <div className="space-y-1">
                <p>{sentAt.format(new Date(row.ngayGui))}</p>
                {row.trangThai === "CHO_XU_LY" && (
                  <WaitingTime sent={row.ngayGui} now={now} />
                )}
              </div>
              <Link
                to={`/admin/brokers/${row.maHoSo}?${params}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 sm:justify-self-end"
              >
                {row.trangThai === "CHO_XU_LY" ? "Xét duyệt" : "Chi tiết"}{" "}
                <ArrowRight size={16} />
              </Link>
            </article>
          ))}
          <footer className="mt-auto flex items-center justify-center gap-4 border-t py-4 [&_button]:rounded-lg [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button:disabled]:opacity-40">
            <button
              disabled={page === 1}
              onClick={() => change({ page: String(page - 1) })}
            >
              Trước
            </button>
            Trang {page} / {result.totalPages}
            <button
              disabled={page >= result.totalPages}
              onClick={() => change({ page: String(page + 1) })}
            >
              Sau
            </button>
          </footer>
        </>
      )}
    </section>
  );
}

export default function AdminBrokerPage() {
  const { id } = useParams();
  return (
    <AdminLayout
      title={id ? "Xét duyệt hồ sơ môi giới" : "Môi giới chuyên nghiệp"}
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
        {id ? <BrokerReview key={id} id={Number(id)} /> : <BrokerQueue />}
      </div>
    </AdminLayout>
  );
}
