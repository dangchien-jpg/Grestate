import { Clock } from "lucide-react";
export const sentAt = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function WaitingTime({ sent, now }: { sent: string; now: number }) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(sent)) / 60000));
  const days = Math.floor(minutes / 1440);
  const label = days
    ? `${days} ngày`
    : minutes >= 60
      ? `${Math.floor(minutes / 60)} giờ`
      : `${minutes} phút`;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium ${
        days >= 10
          ? "border-rose-200 bg-rose-50 text-rose-600"
          : "border-amber-200 bg-amber-50 text-amber-700"
      }`}
    >
      <Clock className="size-3" /> Chờ {label}
    </span>
  );
}

