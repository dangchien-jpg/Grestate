import { formatPrice } from "@/lib/format-price";
import VerifiedBadge from "@/components/verify-post/verified-badge";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  ArrowRight,
  Paperclip,
  ShieldCheck,
  CheckCheck,
  FileSearch,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  verificationLabels,
  verifyPostService,
  roleLabel,
  type PendingVerification,
} from "@/services/verifyPostService";
import { errorMessage, reviewPath } from "./review-utils";

import { sentAt, WaitingTime } from "../queue-time";

const queueColumns =
  "xl:grid-cols-[minmax(0,1fr)_minmax(10rem,19%)_10rem_7rem] xl:gap-5";

const fold = (s: string) =>
  s
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

export default function VerificationQueue() {
  const [params] = useSearchParams();
  const tab = params.get("tab");
  const status = tab === "DA_XAC_THUC" || tab === "TU_CHOI" ? tab : "CHO_XU_LY";
  return <QueueList key={status} status={status} />;
}

function QueueList({ status }: { status: keyof typeof verificationLabels }) {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const newest = params.get("sort") === "new";
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (status !== "CHO_XU_LY") return;
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, [status]);
  const [rows, setRows] = useState<PendingVerification[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    verifyPostService
      .list(status, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRows(data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [status]);
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  const search = fold(query.trim()).replace(/^#/, "");
  const matches = rows.filter((item) =>
    [
      String(item.maYeuCau),
      String(item.maTinDang),
      item.tinDang.tieuDe,
      item.nguoiYeuCau.hoTen,
    ].some((text) => fold(text).includes(search)),
  );
  if (newest) matches.reverse();
  return (
    <section className="flex grow flex-col overflow-hidden  bg-white shadow-sm">
      <div className="flex flex-wrap gap-3 p-4 sm:px-6">
        <div className="relative w-full max-w-lg">
          <Search
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
          />
          <Input
            className="h-11 rounded-2xl pl-10 shadow-sm"
            aria-label="Tìm hồ sơ"
            placeholder="Tên tin, người gửi hoặc mã hồ sơ…"
            value={query}
            onChange={(e) => update("q", e.target.value)}
          />
        </div>
        <Select
          value={newest ? "new" : "old"}
          items={{ old: "Chờ lâu nhất", new: "Mới gửi nhất" }}
          onValueChange={(v) => update("sort", v === "new" ? "new" : "")}
        >
          <SelectTrigger
            aria-label="Thứ tự hồ sơ"
            className="h-11 w-40 rounded-full px-3"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="old">Chờ lâu nhất</SelectItem>
            <SelectItem value="new">Mới gửi nhất</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <nav
        aria-label="Trạng thái xác thực"
        className="mx-4 mb-4 flex self-start max-w-[calc(100%-2rem)] overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1 sm:mx-6 sm:max-w-[calc(100%-3rem)]"
      >
        {Object.entries(verificationLabels).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === status}
            onClick={() => update("tab", key)}
            className={`shrink-0 rounded-md px-3 py-2 text-xs transition-colors focus-visible:outline-blue-600 ${
              key === status
                ? "bg-white font-medium text-blue-600 shadow-sm ring-1 ring-slate-200"
                : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>
      <div
        className={`hidden items-center border-y border-slate-200 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 xl:grid ${queueColumns}`}
      >
        <span>Tin đăng &amp; pháp lý</span>
        <span>Người gửi</span>
        <span>Thời gian gửi</span>
        <span className="text-right">Xử lý</span>
      </div>
      {error && (
        <p
          role="alert"
          className="mx-4 mb-4 rounded-sm bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {loading && !rows.length ? (
        <div aria-hidden="true" className="space-y-3 px-6 pb-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 rounded-sm bg-slate-100 motion-safe:animate-pulse"
            />
          ))}
        </div>
      ) : matches.length ? (
        <>
          <ul className="divide-y divide-slate-200">
            {matches.map((item) => {
              const { tinDang: post, nguoiYeuCau: sender, ngayGui } = item;
              const proof = item.minhChungs[0];
              return (
                <li key={item.maYeuCau}>
                  <Link
                    to={{
                      pathname: reviewPath + "/" + item.maYeuCau,
                      search: params.toString(),
                    }}
                    className={`group grid items-center gap-3 px-4 py-4 hover:bg-slate-50 focus-visible:outline-primary sm:grid-cols-2 sm:px-5 ${queueColumns}`}
                  >
                    <div className="flex min-w-0 items-center gap-3 sm:col-span-2 xl:col-span-1">
                      <img
                        src={
                          post.hinhAnhTinDangs?.[0]?.hinhAnhUrl ||
                          "/placeholder.png"
                        }
                        alt=""
                        loading="lazy"
                        className="h-14 w-20 rounded-sm shrink-0 bg-slate-100 object-cover"
                        onError={(event) => {
                          const image = event.currentTarget;
                          if (image.getAttribute("src") !== "/placeholder.png")
                            image.src = "/placeholder.png";
                        }}
                      />
                      <div className="min-w-0">
                        <h3 className="line-clamp-2 break-words text-sm font-semibold group-hover:text-primary">
                          <span className="mr-2 text-xs text-slate-400">
                            #{item.maTinDang}
                          </span>
                          <VerifiedBadge verified={post.daXacThuc} />
                          {post.tieuDe}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-slate-800">
                            <ShieldCheck className="size-3 shrink-0 text-emerald-600" />
                            {proof?.giayTo?.tenGiayTo ??
                              proof?.moTa ??
                              "Chưa có thông tin"}
                          </span>
                          <strong className="text-slate-900">
                            {formatPrice(Number(post.giaNiemYet))}
                          </strong>
                          <span>
                            · {Number(post.dienTich).toLocaleString("vi-VN")} m²
                          </span>
                          <span className="inline-flex items-center gap-1">
                            · <Paperclip className="size-3" /> {item.soTep} tệp
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex min-w-0 items-center gap-2.5">
                      <img
                        src={sender.anhDaiDienUrl || "/user.png"}
                        alt=""
                        loading="lazy"
                        className="size-9 rounded-full shrink-0 bg-slate-100 object-cover"
                        onError={(event) => {
                          const image = event.currentTarget;
                          if (image.getAttribute("src") !== "/user.png")
                            image.src = "/user.png";
                        }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {sender.hoTen}
                        </p>
                        <p className="text-xs text-slate-500">
                          {roleLabel(item.tuCachXacThuc)}
                          {sender.maskedPhone && ` · ${sender.maskedPhone}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 xl:flex-col xl:items-start">
                      <time dateTime={ngayGui} className="text-xs tabular-nums">
                        {sentAt
                          .format(new Date(ngayGui))
                          .replace(/,? (\d{2}\/)/, " · $1")}
                      </time>
                      {status === "CHO_XU_LY" && (
                        <WaitingTime sent={ngayGui} now={now} />
                      )}
                    </div>
                    <span className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white group-hover:bg-blue-700 sm:col-span-2 xl:col-span-1">
                      {status === "CHO_XU_LY" ? "Xét duyệt" : "Chi tiết"}
                      <ArrowRight size={15} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {query && (
            <p className="border-t px-6 py-3 text-xs ">
              Hiển thị {matches.length}/{rows.length} hồ sơ
            </p>
          )}
        </>
      ) : (
        !error && (
          <div className="flex grow flex-col items-center justify-center gap-3 border-t p-10 text-center ">
            {rows.length ? <FileSearch size={30} /> : <CheckCheck size={30} />}
            <p>
              {rows.length
                ? "Không có hồ sơ khớp với từ khóa."
                : "Chưa có hồ sơ trong mục này."}
            </p>
            {!!query && (
              <Button variant="outline" onClick={() => update("q", "")}>
                Xóa tìm kiếm
              </Button>
            )}
          </div>
        )
      )}
    </section>
  );
}
