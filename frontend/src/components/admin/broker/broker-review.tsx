import { UserAvatar } from "@/components/ui/avatar";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import {
  ArrowLeft,
  CheckCircle2,
  CircleX,
  FileText,
  RefreshCw,
  X,
} from "lucide-react";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import {
  adminBrokerService,
  statuses,
  type Decision,
  type Review,
} from "@/services/adminBrokerService";
import { sentAt } from "../queue-date";

const titles = {
  CCCD_MAT_TRUOC: "Mặt trước CCCD",
  CCCD_MAT_SAU: "Mặt sau CCCD",
  CHUNG_CHI_HANH_NGHE: "Chứng chỉ hành nghề",
};
const actions = {
  approve: "Duyệt hồ sơ",
  reject: "Từ chối hồ sơ",
  revoke: "Thu hồi danh hiệu",
};
const date = (value: string) =>
  value.slice(0, 10).split("-").reverse().join("/");
const errorText = (err: unknown) =>
  (isAxiosError(err) && err.response?.data?.message) ||
  "Không thể xử lý hồ sơ. Vui lòng thử lại.";

export default function BrokerReview({ id }: { id: number }) {
  const navigate = useNavigate();
  const back = "/admin/brokers" + useLocation().search;
  const admin = useAuthStore((state) => state.user?.maNguoiDung);
  const [review, setReview] = useState<Review>();
  const [attempt, retry] = useState(0);
  const [error, setError] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [decision, setDecision] = useState<Decision>();
  const [image, setImage] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    adminBrokerService
      .detail(id, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setReview(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(errorText(err));
      });
    return () => controller.abort();
  }, [id, attempt]);

  function reload() {
    setError("");
    setReview(undefined);
    retry((n) => n + 1);
  }

  async function decide(action: Decision) {
    if (busy || (action !== "approve" && !reason.trim())) return;
    setBusy(true);
    try {
      const result = await adminBrokerService.decide(id, action, reason.trim());
      window.dispatchEvent(new Event("admin-broker-updated"));
      toast.success(result.message);
      navigate(back, { replace: true });
    } catch (err) {
      toast.error(errorText(err));
      if (isAxiosError(err) && err.response?.status === 409) reload();
    } finally {
      setDecision(undefined);
      setBusy(false);
    }
  }

  const header = (
    <div className="flex items-center justify-between gap-3 border-b bg-white px-5 py-4">
      <Link
        to={back}
        className="flex items-center gap-2 font-medium text-blue-600"
      >
        <ArrowLeft size={17} /> Danh sách hồ sơ
      </Link>
      <button
        disabled={busy}
        onClick={reload}
        className="flex items-center gap-2"
      >
        <RefreshCw size={15} /> Tải lại
      </button>
    </div>
  );
  if (!review)
    return (
      <div className="grow bg-white">
        {header}
        <p role="status" className="p-8 text-center">
          {error || "Đang tải hồ sơ…"}
        </p>
      </div>
    );

  const { hoSo: row, dieuKien: conditions } = review;
  const pending = row.trangThai === "CHO_XU_LY";
  const checks = conditions
    ? [
        {
          ok: conditions.tinDang.dat,
          label: `${conditions.tinDang.soTin}/${conditions.tinDang.toiThieu} tin hiển thị trong 30 ngày qua`,
        },
        {
          ok: conditions.khongViPham.dat,
          label: "Không có tin vi phạm trong 30 ngày qua",
        },
        { ok: conditions.hoSoCaNhan.dat, label: "Thông tin cá nhân đầy đủ" },
      ]
    : [];
  const eligible =
    checks.length > 0 &&
    checks.every((check) => check.ok) &&
    row.minhChungs.length === 3;

  return (
    <div className="flex grow flex-col text-sm">
      {header}
      <div className="grid grow lg:grid-cols-[2fr_1fr]">
        <section className="min-w-0 space-y-5 bg-white p-5">
          <div className="flex items-center gap-3">
            <UserAvatar user={row.nguoiDung} className="size-14" />
            <div className="min-w-0 break-words">
              <p className="">
                Hồ sơ #{id} · {statuses[row.trangThai]}
              </p>
              <h2 className="text-xl font-bold">{row.nguoiDung.hoTen}</h2>
              <p>
                {row.nguoiDung.soDienThoai} · Gửi lúc{" "}
                {sentAt.format(new Date(row.ngayGui))}
              </p>
            </div>
          </div>
          {row.gioiThieu && (
            <p className="whitespace-pre-wrap break-words">{row.gioiThieu}</p>
          )}
          <div className="rounded-xl bg-slate-50 p-4 leading-6">
            <strong>Chứng chỉ hành nghề · {row.thoiHanChungChi} năm</strong>
            <p>
              Ngày cấp {date(row.ngayCapChungChi)} · Hết hạn{" "}
              {date(row.ngayHetHanChungChi)}
            </p>
          </div>
          <h3 className="border-t pt-4 text-base font-bold">
            Minh chứng đã gửi
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {row.minhChungs.map((file) => {
              const title = titles[file.loaiMinhChung];
              const style =
                "flex aspect-[1.65] w-full flex-col items-center justify-center gap-2 rounded-xl border bg-slate-50 text-blue-600 hover:border-blue-500";
              return (
                <div key={file.maMinhChung}>
                  <h4 className="mb-2 font-semibold">{title}</h4>
                  {file.dinhDangTep.toLowerCase() === "pdf" ? (
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={style}
                    >
                      <FileText /> Mở chứng chỉ PDF
                    </a>
                  ) : (
                    <button
                      className={style}
                      onClick={() => setImage(file.url)}
                    >
                      <img
                        className="size-full rounded-xl object-contain"
                        src={file.url}
                        alt={title}
                      />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-xs ">
            Liên kết minh chứng có hiệu lực 15 phút. Chọn Tải lại nếu liên kết
            hết hạn.
          </p>
        </section>
        <aside className="space-y-4 bg-white p-5">
          <h3 className="text-base font-bold">Điều kiện hiện tại</h3>
          {!checks.length && <p>Không xác định được điều kiện.</p>}
          {checks.map(({ ok, label }) => (
            <p key={label} className="flex items-start gap-2">
              {ok ? (
                <CheckCircle2
                  className="size-5 shrink-0 text-emerald-600"
                  aria-label="Đạt"
                />
              ) : (
                <CircleX
                  className="size-5 shrink-0 text-red-600"
                  aria-label="Chưa đạt"
                />
              )}
              {label}
            </p>
          ))}
          {row.ngayXuLy && (
            <div className="break-words border-t pt-4">
              <strong>{row.nguoiXuLy?.hoTen}</strong> ·{" "}
              {sentAt.format(new Date(row.ngayXuLy))}
              {row.lyDoXuLy && (
                <p className="mt-2 whitespace-pre-wrap">{row.lyDoXuLy}</p>
              )}
            </div>
          )}
          {(pending || row.trangThai === "DA_DUYET") &&
            (admin === row.maNguoiDung ? (
              <p>Bạn không thể tự xử lý hồ sơ của mình.</p>
            ) : (
              <fieldset disabled={busy} className="space-y-3 border-t pt-4">
                <label className="block font-semibold">
                  Lý do {pending ? "từ chối" : "thu hồi"}{" "}
                  <span className="text-red-600">*</span>
                  <textarea
                    rows={5}
                    maxLength={2000}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="mt-2 block w-full rounded-lg border p-3 font-normal"
                    placeholder="Nhập lý do để thông báo cho người đăng ký…"
                  />
                </label>
                {pending && (
                  <button
                    disabled={!eligible}
                    onClick={() => setDecision("approve")}
                    className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white disabled:opacity-50"
                  >
                    Duyệt hồ sơ
                  </button>
                )}
                <button
                  disabled={!reason.trim()}
                  onClick={() => setDecision(pending ? "reject" : "revoke")}
                  className="w-full rounded-lg border border-red-500 py-3 font-semibold text-red-600 disabled:opacity-50"
                >
                  {pending ? actions.reject : actions.revoke}
                </button>
              </fieldset>
            ))}
        </aside>
      </div>
      {decision && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          aria-labelledby="broker-confirm-title"
          onCancel={(event) => {
            if (busy) event.preventDefault();
          }}
          onClose={() => setDecision(undefined)}
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-slate-950 shadow-xl backdrop:bg-slate-950/50"
        >
          <h2 id="broker-confirm-title" className="text-lg font-bold">
            {actions[decision]}?
          </h2>
          <p className="mt-3 break-words text-sm leading-6 text-slate-600">
            Hồ sơ #{id} · {row.nguoiDung.hoTen}
          </p>
          {decision !== "approve" && (
            <p className="mt-3 max-h-40 overflow-auto rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-wrap break-words">
              <strong>Lý do gửi cho người đăng ký</strong>
              {"\n"}
              {reason.trim()}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3 text-sm font-semibold">
            <button
              disabled={busy}
              onClick={(event) =>
                event.currentTarget.closest("dialog")?.close()
              }
              className="rounded-lg border px-5 py-2.5 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              disabled={busy}
              onClick={() => decide(decision)}
              className={`rounded-lg px-4 py-2.5 text-white disabled:opacity-60 ${decision === "approve" ? "bg-blue-600 hover:bg-blue-700" : "bg-red-600 hover:bg-red-700"}`}
            >
              {busy ? "Đang xử lý…" : actions[decision]}
            </button>
          </div>
        </dialog>
      )}
      {image && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onClose={() => setImage(undefined)}
          className="m-auto bg-transparent backdrop:bg-black/85"
        >
          <button
            aria-label="Đóng ảnh"
            className="fixed right-5 top-5 rounded-full bg-white p-2"
            onClick={() => setImage(undefined)}
          >
            <X />
          </button>
          <img
            src={image}
            alt="Minh chứng phóng to"
            className="max-h-[90dvh] max-w-[92vw] object-contain"
          />
        </dialog>
      )}
    </div>
  );
}
