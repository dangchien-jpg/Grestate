import { Building2, Crown, Star } from "lucide-react";
import type { PostPackage } from "@/services/paymentService";

type Props = {
  packages: PostPackage[];
  selectedId: number;
  name: string;
  onSelect: (id: number) => void;
};

export default function PackageOptions({
  packages,
  selectedId,
  name,
  onSelect,
}: Props) {
  const money = (amount: number) => amount.toLocaleString("vi-VN") + " ₫";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {packages.map((item) => {
        const vip = item.maGoi === "VIP";
        const Icon = vip ? Crown : Building2;
        const active = item.maGoiTinDang === selectedId;
        return (
          <label
            key={item.maGoiTinDang}
            className={`relative flex cursor-pointer items-start gap-3 rounded-xl border p-3 shadow-sm transition-colors sm:p-4 ${
              vip
                ? active
                  ? "border-amber-500 bg-amber-50 ring-1 ring-amber-500"
                  : "border-amber-300 bg-linear-to-br from-white to-orange-50 hover:border-amber-500"
                : active
                  ? "border-primary bg-linear-to-br from-blue-50/50 to-blue-100/70 ring-1 ring-primary"
                  : "border-slate-200 bg-white hover:border-primary/60"
            }`}
          >
            {vip ? (
              <>
                <span className="absolute -top-2 right-4 flex items-center gap-1 rounded-t-full rounded-br-full bg-linear-to-r from-amber-500 to-orange-500 px-3 py-0.5 text-[11px] font-bold text-white">
                  <Star aria-hidden className="size-3 fill-current" /> Nổi bật
                </span>
                <Crown
                  aria-hidden
                  className="pointer-events-none absolute right-3 bottom-2 size-14 -rotate-6 text-amber-500/10"
                />
              </>
            ) : (
              <svg
                aria-hidden
                viewBox="0 0 120 48"
                className="pointer-events-none absolute right-0 bottom-0 w-1/3 rounded-br-xl fill-blue-500/10"
              >
                <path d="M0 48C52 48 65 4 120 0V48Z" />
              </svg>
            )}
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-lg ${vip ? "bg-amber-100/80 text-amber-600" : "bg-blue-100 text-primary"}`}
            >
              <Icon aria-hidden className="size-5" />
            </span>
            <span className="relative min-w-0 flex-1 space-y-1.5">
              <span className="flex items-center justify-between gap-2 pt-1 font-bold text-slate-900">
                {vip ? "VIP" : item.tenGoi}
                <input
                  type="radio"
                  name={name}
                  checked={active}
                  className={`size-4 cursor-pointer ${vip ? "accent-amber-500" : "accent-primary"}`}
                  onChange={() => onSelect(item.maGoiTinDang)}
                />
              </span>
              <span className="flex flex-wrap items-baseline gap-x-1.5">
                <span
                  className={`text-xl font-bold ${vip ? "text-amber-600" : "text-primary"}`}
                >
                  {money(item.gia)}
                </span>
                <span className="text-sm text-slate-600">
                  / {item.soNgay} ngày
                </span>
              </span>
              <span className="block text-sm text-slate-600">
                {vip
                  ? "Nhãn VIP và ưu tiên hiển thị"
                  : "Hiển thị theo thời gian đăng"}
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
