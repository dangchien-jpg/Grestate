import { isAxiosError } from "axios";
import { Download, LoaderCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { toast } from "sonner";
import Backdrop from "@/components/backdrop/backdrop";
import { paymentService, type PaymentInfo } from "@/services/paymentService";

export default function ContinuePayment({
  info,
  onClose,
  onPaid,
  title = "Thanh toán đăng tin",
  checkStatus = paymentService.getPaymentStatus,
}: {
  title?: string;
  checkStatus?: typeof paymentService.getPaymentStatus;
  info: PaymentInfo;
  onClose: () => void;
  onPaid: () => void;
}) {
  const [error, setError] = useState(false);
  const callbacks = useRef({ onClose, onPaid });
  useEffect(() => {
    callbacks.current = { onClose, onPaid };
  });
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const check = async () => {
      try {
        const { paid } = await checkStatus(
          info.order.maGoiTinDang,
          info.order.maThanhToan,
        );
        if (stopped) return;
        if (paid) {
          callbacks.current.onPaid();
          return;
        }
        setError(false);
      } catch (failure) {
        if (stopped) return;
        if (isAxiosError(failure) && failure.response?.status === 409) {
          toast.error(
            "Mã thanh toán đã thay đổi. Vui lòng kiểm tra lại gói tin.",
          );
          callbacks.current.onClose();
          return;
        }
        setError(true);
      }
      timer = setTimeout(check, 3000);
    };
    timer = setTimeout(check, 3000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [info, checkStatus]);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop render={<Backdrop />} />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[92dvh] w-[min(94vw,48rem)] -translate-x-1/2 -translate-y-1/2 space-y-4 overflow-y-auto rounded-xl bg-white p-4 text-sm shadow-xl sm:p-6">
          <div className="flex items-center justify-between border-b pb-3">
            <Dialog.Title className="text-lg font-semibold">
              {title}
            </Dialog.Title>
            <Dialog.Close
              aria-label="Đóng"
              className="rounded-full p-2 hover:bg-slate-100"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>

          <div className="grid items-center gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:gap-7">
            <div className="flex flex-col items-center gap-2">
              {info.qrUrl && (
                <>
                  <img
                    key={info.qrUrl}
                    src={info.qrUrl}
                    alt="Mã QR chuyển khoản SePay"
                    referrerPolicy="no-referrer"
                    className="w-48 max-w-full object-contain sm:w-56"
                    onError={() =>
                      toast.error(
                        "Không tải được mã QR. Vui lòng kiểm tra kết nối.",
                      )
                    }
                  />
                  <a
                    href={info.qrUrl + "&download=1"}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 font-medium text-primary hover:bg-blue-50"
                  >
                    <Download className="size-4" /> Tải QR
                  </a>
                </>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="mb-2 text-base font-semibold">
                Thông tin chuyển khoản
              </h3>
              <dl className="divide-y divide-slate-200">
                {[
                  ["Ngân hàng", info.bankCode],
                  ["Số tài khoản", info.accountNumber],
                  ["Chủ tài khoản", info.accountName],
                  [
                    "Số tiền",
                    info.order.soTienThanhToan.toLocaleString("vi-VN") + " ₫",
                  ],
                  ["Nội dung", info.description ?? info.order.maThanhToan],
                  ["Mã thanh toán", info.order.maThanhToan],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-[6.5rem_1fr] items-baseline gap-2 py-2.5"
                  >
                    <dt className="text-slate-500">{label}</dt>
                    <dd
                      className={`min-w-0 break-words font-medium select-all ${label === "Số tiền" ? "text-lg font-bold text-emerald-700" : label === "Mã thanh toán" ? "text-primary" : "text-slate-900"}`}
                    >
                      {value || "Chưa cập nhật"}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <p role="status" className="flex items-center gap-2 text-primary">
              <LoaderCircle className="size-4 motion-safe:animate-spin" />
              {error ? "Đang kết nối lại…" : "Đang chờ xác nhận thanh toán…"}
            </p>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
