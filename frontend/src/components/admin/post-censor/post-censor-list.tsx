import { sentAt, WaitingTime } from "../queue-time";
import { toast } from "sonner";
import QueueToolbar from "../queue-toolbar";
import VerifiedBadge from "@/components/verify-post/verified-badge";
import { useEffect, useState } from "react";
import { ArrowRight, ListChecks, LoaderCircle } from "lucide-react";
import {
  adminCensorService,
  censorError,
  censorStatuses,
  censorStatusClasses,
} from "@/services/adminCensorService";
import type { TinDangDanhSach } from "@/types/post";
import { formatPrice } from "@/lib/format-price";
import PostCensorDetail from "./post-censor-detail";

export default function PostCensorList() {
  const [status, setStatus] = useState("CHO_KIEM_DUYET");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<number | null>(() => {
    const id = Number(new URLSearchParams(window.location.search).get("item"));
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  });
  const [result, setResult] = useState<{
    key: string;
    posts: TinDangDanhSach[];
    total: number;
    error: string;
  } | null>(null);
  const [checked, setChecked] = useState<number[]>([]);
  const [approving, setApproving] = useState(false);
  const [query, setQuery] = useState("");
  const [newest, setNewest] = useState(true);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const sort = newest ? "new" : "old";
  const key = JSON.stringify([status, page, revision, query, sort]);
  const current = result?.key === key ? result : null;
  useEffect(() => {
    const controller = new AbortController();
    adminCensorService
      .list({ status, page, q: query, sort }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ ...data, key, error: "" });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setResult({ key, posts: [], total: 0, error: censorError(error) });
      });
    return () => controller.abort();
  }, [status, page, revision, key, query, sort]);
  const pages = Math.max(1, Math.ceil((current?.total ?? 0) / 9));
  const pending =
    current?.posts.filter((post) => post.trangThai === "CHO_KIEM_DUYET") ?? [];
  const selectedIds = pending
    .map((post) => post.maTinDang)
    .filter((id) => checked.includes(id));
  const allChecked =
    pending.length > 0 && selectedIds.length === pending.length;

  async function approveSelected() {
    if (approving || !selectedIds.length) return;
    setApproving(true);
    const failed: number[] = [];
    for (const id of selectedIds) {
      try {
        await adminCensorService.accept(id);
      } catch {
        failed.push(id);
      }
    }
    const approved = selectedIds.length - failed.length;
    if (approved) toast.success(`Đã duyệt ${approved} tin đăng`);
    if (failed.length)
      toast.error(
        `Chưa duyệt được tin: ${failed.map((id) => "#" + id).join(", ")}`,
      );
    setChecked(failed);
    if (status === "CHO_KIEM_DUYET" && current && approved) {
      setPage(
        Math.min(page, Math.max(1, Math.ceil((current.total - approved) / 9))),
      );
    }
    setRevision((value) => value + 1);
    setApproving(false);
  }

  return (
    <section className="flex grow flex-col overflow-hidden bg-white">
      <QueueToolbar
        action={pending.length > 0 && (
              <button
                type="button"
                disabled={approving || !selectedIds.length}
                onClick={approveSelected}
                className="ml-auto shrink-0 rounded-sm bg-blue-600 px-3 py-2.5 text-xs hover:bg-blue-700 font-semibold text-white disabled:opacity-50"
              >
                {approving
                  ? "Đang duyệt…"
                  : `Duyệt đã chọn (${selectedIds.length})`}
              </button>
          )}
        query={query}
        newest={newest}
        onFilter={(value, next) => {
          setPage(1);
          setQuery(value);
          setNewest(next);
          setChecked([]);
        }}
        disabled={approving}
        title="Kiểm duyệt tin đăng"
        statuses={{ ALL: "Tất cả", ...censorStatuses }}
        status={status}
        onStatus={(value) => {
          if (!approving) {
            setChecked([]);
            setStatus(value);
            setPage(1);
          }
        }}
      />
      {!current ? (
        <p
          role="status"
          className="flex grow items-center justify-center gap-2 py-16 text-sm"
        >
          <LoaderCircle className="size-5 animate-spin" />
          Đang tải tin đăng...
        </p>
      ) : current.error ? (
        <div
          role="alert"
          className="rounded-sm border border-red-200 bg-white p-5 text-sm text-red-600"
        >
          {current.error}
          <button
            type="button"
            onClick={() => setRevision((v) => v + 1)}
            className="ml-3 underline"
          >
            Thử lại
          </button>
        </div>
      ) : current.posts.length === 0 ? (
        <div className="flex grow flex-col items-center justify-center bg-white py-16 text-center">
          <ListChecks className="mx-auto mb-3 size-8" />
          <p>Không có tin đăng phù hợp.</p>
          {page > 1 && (
            <button
              type="button"
              onClick={() => setPage(1)}
              className="mt-3 text-sm underline"
            >
              Về trang đầu
            </button>
          )}
        </div>
      ) : (
        <>

          <div className="flex items-center border-y bg-slate-50 uppercase tracking-wide text-slate-500 px-4 py-3 text-xs font-semibold sm:px-6">
            <input
              type="checkbox"
              aria-label="Chọn tất cả tin chờ duyệt trên trang"
              className="size-4 shrink-0 accent-blue-600"
              checked={allChecked}
              disabled={approving || pending.length === 0}
              onChange={() =>
                setChecked(
                  allChecked ? [] : pending.map((post) => post.maTinDang),
                )
              }
            />
            <div className="grid min-w-0 flex-1 pl-4 sm:pl-6 xl:grid-cols-[minmax(0,1fr)_minmax(10rem,19%)_10rem_7rem] xl:gap-5">
              <span>Tin đăng</span>
              <span className="hidden xl:block">Người đăng</span>
              <span className="hidden xl:block">Thời gian gửi</span>
              <span className="hidden text-right xl:block">Xử lý</span>
            </div>
          </div>
          <ul className="divide-y divide-slate-200">
            {current.posts.map((post) => (
              <li
                key={post.maTinDang}
                className="flex items-start pl-4 sm:pl-6"
              >
                <input
                  type="checkbox"
                  aria-label={`Chọn tin #${post.maTinDang}`}
                  className="mt-5 size-4 shrink-0 accent-blue-600"
                  disabled={approving || post.trangThai !== "CHO_KIEM_DUYET"}
                  checked={selectedIds.includes(post.maTinDang)}
                  onChange={(event) => {
                    const add = event.target.checked;
                    setChecked((ids) =>
                      add
                        ? [...ids, post.maTinDang]
                        : ids.filter((id) => id !== post.maTinDang),
                    );
                  }}
                />
                <button
                  type="button"
                  disabled={approving}
                  onClick={() => setSelected(post.maTinDang)}
                  className="group grid min-w-0 flex-1 items-center gap-3 px-4 py-4 text-left sm:grid-cols-2 hover:bg-slate-50 focus-visible:outline-primary sm:px-6 xl:grid-cols-[minmax(0,1fr)_minmax(10rem,19%)_10rem_7rem] xl:gap-5"
                >
                  <span className="flex min-w-0 items-center gap-3 sm:col-span-2 xl:col-span-1">
                    <img
                      src={post.anhDaiDienUrl || "/placeholder.png"}
                      alt=""
                      loading="lazy"
                      className="h-14 w-20 shrink-0 rounded-lg bg-slate-100 object-cover"
                    />
                    <span className="min-w-0">
                      <span className="line-clamp-2 text-sm font-semibold group-hover:text-primary">
                        <VerifiedBadge verified={post.daXacThuc} />
                        {post.tieuDe}
                      </span>
                      <span className="block mt-1 text-xs text-muted-foreground">
                        Tin #{post.maTinDang} · {post.loaiBatDongSan.tenLoai}
                      </span>
                      <span className="block mt-1 text-sm">
                        {formatPrice(post.giaNiemYet)} ·{" "}
                        {post.dienTich.toLocaleString("vi-VN")} m²
                      </span>
                      <span className="block line-clamp-1 text-xs">
                        {[
                          post.diaChiChiTiet,
                          post.phuongXa.tenPhuongXa,
                          post.phuongXa.tinhThanh.tenTinhThanh,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                      <span
                        className={`mt-1 inline-flex rounded-sm border px-2 py-0.5 text-xs ${censorStatusClasses[post.trangThai] ?? ""}`}
                      >
                        {censorStatuses[post.trangThai] ?? post.trangThai}
                      </span>
                    </span>
                  </span>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <img
                      src={post.nguoiDang.anhDaiDienUrl || "/user.png"}
                      alt=""
                      loading="lazy"
                      className="size-9 shrink-0 rounded-full bg-slate-100 object-cover"
                      onError={({ currentTarget }) => {
                        if (currentTarget.getAttribute("src") !== "/user.png")
                          currentTarget.src = "/user.png";
                      }}
                    />
                    <span className="truncate text-sm font-semibold">
                      {post.nguoiDang.hoTen}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-1.5 xl:flex-col xl:items-start">
                    <time
                      dateTime={post.updatedAt}
                      className="text-xs tabular-nums"
                    >
                      {sentAt
                        .format(new Date(post.updatedAt))
                        .replace(/,? (\d{2}\/)/, " · $1")}
                    </time>
                    {post.trangThai === "CHO_KIEM_DUYET" && (
                      <WaitingTime sent={post.updatedAt} now={now} />
                    )}
                  </span>
                  <span className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white group-hover:bg-blue-700 sm:col-span-2 xl:col-span-1">
                    {post.trangThai === "CHO_KIEM_DUYET"
                      ? "Xét duyệt"
                      : "Chi tiết"}{" "}
                    <ArrowRight size={15} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {current && !current.error && current.total > 0 && (
        <nav
          aria-label="Phân trang"
          className="mt-auto flex items-center justify-center gap-4 border-t p-4 text-sm"
        >
          <button
            type="button"
            disabled={approving || page <= 1}
            onClick={() => {
              setChecked([]);
              setPage((v) => v - 1);
            }}
            className="rounded-sm border border-gray-300 bg-white px-3 py-2 disabled:opacity-40"
          >
            Trước
          </button>
          <span>
            Trang {page} / {pages}
          </span>
          <button
            type="button"
            disabled={approving || page >= pages}
            onClick={() => {
              setChecked([]);
              setPage((v) => v + 1);
            }}
            className="rounded-sm border border-gray-300 bg-white px-3 py-2 disabled:opacity-40"
          >
            Sau
          </button>
        </nav>
      )}
      {selected !== null && (
        <PostCensorDetail
          key={selected}
          id={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => {
            setChecked([]);
            setSelected(null);
            setRevision((v) => v + 1);
          }}
        />
      )}
    </section>
  );
}
