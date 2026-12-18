import { useCallback, useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { isAxiosError } from "axios";
import { LoaderCircle, X } from "lucide-react";
import { toast } from "sonner";
import Backdrop from "@/components/backdrop/backdrop";
import PackageOptions from "@/components/create-post/package-options";
import ContinuePayment from "@/components/create-post/continue-payment";
import { Button } from "@/components/ui/button";
import type { PaymentInfo, PostPackage } from "@/services/paymentService";
import { postRenewalService as service } from "@/services/postRenewalService";

type Props = { id: number; onClose: () => void; onRenewed: () => void };
const money = (value: number) => value.toLocaleString("vi-VN") + " ₫";
const message = (error: unknown) =>
  isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : "Không thể kết nối máy chủ. Vui lòng thử lại.";

export default function RenewalDialog({ id, onClose, onRenewed }: Props) {
  const [title, setTitle] = useState("");
  const [plans, setPlans] = useState<PostPackage[]>([]);
  const [planId, setPlanId] = useState<number>();
  const [payment, setPayment] = useState<PaymentInfo>();
  const [received, setReceived] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const selected = plans.find((p) => p.maGoiTinDang === planId);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    service
      .getRenewalInfo(id, signal)
      .then(({ post, packages: list }) => {
        if (signal.aborted) return;
        setTitle(post.tieuDe);
        setPlans(list);
        const current = list.find((p) => p.maGoiTinDang === post.maGoiTinDang);
        setPlanId((current ?? list[0])?.maGoiTinDang);
        if (!list.length) setError("Hiện chưa có gói gia hạn khả dụng.");
      })
      .catch((failure) => {
        if (!signal.aborted) setError(message(failure));
      });
    return () => controller.abort();
  }, [id, retry]);

  const checkStatus = useCallback(
    (plan: number, code: string) => service.getRenewalStatus(id, plan, code),
    [id],
  );

  const confirm = async ({ order }: PaymentInfo) => {
    setReceived(true);
    setBusy(true);
    setError("");
    try {
      const result = await service.confirmRenewal(
        id,
        order.maGoiTinDang,
        order.maThanhToan,
      );
      toast.success(result.message);
      onRenewed();
    } catch (failure) {
      setError(message(failure));
      setBusy(false);
    }
  };

  const checkout = async () => {
    if (!selected || busy) return;
    setError("");
    setBusy(true);
    try {
      const info = await service.createRenewalQR(id, selected.maGoiTinDang);
      setPayment(info);
      if (info.order.paid) return await confirm(info);
    } catch (failure) {
      setError(message(failure));
    } finally {
      setBusy(false);
    }
  };

  if (payment && !received) {
    return (
      <ContinuePayment
        title={"Thanh toán gia hạn tin "}
        info={payment}
        checkStatus={checkStatus}
        onPaid={() => void confirm(payment)}
        onClose={onClose}
      />
    );
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop render={<Backdrop />} />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[min(94vw,40rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold">
              Gia hạn tin đăng
            </Dialog.Title>
            <Dialog.Close
              disabled={busy}
              aria-label="Đóng"
              className="rounded-full p-2 hover:bg-slate-100"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="my-4 rounded-lg bg-slate-50 p-3 text-sm font-medium break-words">
            Tin #{id}
            {title && " · " + title}
          </Dialog.Description>
          {received && payment ? (
            <div role="status" className="space-y-2 text-sm">
              <p className="font-semibold text-emerald-700">
                Đã nhận thanh toán · {payment.order.maThanhToan}
              </p>
              <p>
                {busy
                  ? "Đang xác nhận gia hạn…"
                  : "Vui lòng thử xác nhận lại. Không chuyển tiền lần nữa."}
              </p>
            </div>
          ) : selected ? (
            <>
              <fieldset disabled={busy}>
                <legend className="mb-3 font-semibold">Chọn gói gia hạn</legend>
                <PackageOptions
                  packages={plans}
                  selectedId={selected.maGoiTinDang}
                  name="renewalPlan"
                  onSelect={(id) => {
                    setPlanId(id);
                    setError("");
                  }}
                />
              </fieldset>
              <p className="my-4 text-sm text-slate-600">
                Tin hiển thị lại ngay khi gia hạn thành công. Nội dung và trạng
                thái xác thực được giữ nguyên.
              </p>
              <div className="flex justify-between border-t pt-4 font-semibold">
                Tổng thanh toán{" "}
                <span className="text-primary">{money(selected.gia)}</span>
              </div>
            </>
          ) : (
            !error && <p role="status">Đang tải gói gia hạn…</p>
          )}
          {error && (
            <p role="alert" className="mt-4 text-sm text-red-600">
              {error}
            </p>
          )}
          {(selected || error) && (
            <Button
              className="mt-5 h-11 w-full"
              disabled={busy}
              onClick={() => {
                if (received && payment) void confirm(payment);
                else if (selected) void checkout();
                else {
                  setError("");
                  setRetry((n) => n + 1);
                }
              }}
            >
              {busy && <LoaderCircle className="size-4 animate-spin" />}
              {busy
                ? "Đang xử lý…"
                : received
                  ? "Xác nhận lại"
                  : selected
                    ? "Tiếp tục thanh toán"
                    : "Thử lại"}
            </Button>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
