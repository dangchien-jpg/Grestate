import { BadgeCheck } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Filters } from "@/lib/listing-filters";
import type { TinDangDanhSach } from "@/types/post";
import FilterArea from "./filter-area";
import FilterPrice from "./filter-price";

type Props = {
  brokerOnly: boolean;
  onToggleBroker: () => void;
  verifiedOnly: boolean;
  onToggleVerified: () => void;
  posts: TinDangDanhSach[];
  selected: Filters;
  countMatches: (criteria: Partial<Filters>) => number;
  onSelect: (criteria: Partial<Filters>) => void;
};

export default function FilterBox({
  brokerOnly,
  onToggleBroker,
  verifiedOnly,
  onToggleVerified,
  posts,
  selected,
  countMatches,
  onSelect,
}: Props) {
  const categories = [
    ...new Set([
      ...selected.category,
      ...posts.map((post) => post.loaiBatDongSan.tenLoai),
    ]),
  ].sort();
  return (
    <div
      aria-label="Lọc nhanh"
      className="grid min-w-0 grid-cols-1 gap-3 lg:border-b-2 lg:border-[#EBEBEB] lg:pb-5"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {[
          {
            label: "Tin xác thực",
            checked: verifiedOnly,
            toggle: onToggleVerified,
            icon: (
              <BadgeCheck
                aria-hidden="true"
                className="size-4 text-emerald-700"
              />
            ),
          },
          {
            label: "Môi giới chuyên nghiệp",
            checked: brokerOnly,
            toggle: onToggleBroker,
            icon: <img alt="" src="/huy-hieu-vip.svg" className="size-5" />,
          },
        ].map(({ label, checked, toggle, icon }) => (
          <button
            key={label}
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={toggle}
            className="flex h-8 items-center justify-start gap-2 rounded-[4px]  bg-white  text-sm font-medium focus-visible:ring-2 focus-visible:ring-primary"
          >
            {icon}
            {label}
            <span
              aria-hidden="true"
              className={`flex h-5 w-9 items-center rounded-full px-0.5 ${checked ? "bg-emerald-600" : "bg-[#AAAAAA]"}`}
            >
              <span
                className={`size-4 rounded-full bg-white transition-transform ${checked ? "translate-x-4" : ""}`}
              />
            </span>
          </button>
        ))}
      </div>
      <div className="grid min-w-0 grid-cols-[repeat(3,minmax(15rem,1fr))] gap-2 overflow-x-auto overscroll-x-contain scrollbar-none p-0.5 [&>[data-slot=select-trigger]]:w-full [&>[data-slot=select-trigger]]:gap-2">
        <Select
          multiple
          value={selected.category}
          onValueChange={(category) => onSelect({ category })}
        >
          <SelectTrigger
            aria-label="Loại bất động sản"
            className={`h-8 rounded-[4px] border border-[#CCCCCC] px-3 font-medium ${selected.category.length ? "" : "text-[#AAAAAA]"}`}
          >
            <SelectValue className="block min-w-0 truncate">
              {selected.category.join(", ") || "Loại bất động sản"} (
              {countMatches({ category: selected.category })} tin)
            </SelectValue>
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            className="w-max min-w-(--anchor-width) max-w-(--available-width)"
          >
            {categories.map((name) => (
              <SelectItem key={name} value={name}>
                {name} ({countMatches({ category: [name] })} tin)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FilterPrice
          hideEmpty={verifiedOnly || brokerOnly}
          min={selected.minPrice}
          max={selected.maxPrice}
          count={(minPrice, maxPrice) => countMatches({ minPrice, maxPrice })}
          onSelect={(minPrice, maxPrice) => onSelect({ minPrice, maxPrice })}
        />
        <FilterArea
          hideEmpty={verifiedOnly || brokerOnly}
          min={selected.minArea}
          max={selected.maxArea}
          count={(minArea, maxArea) => countMatches({ minArea, maxArea })}
          onSelect={(minArea, maxArea) => onSelect({ minArea, maxArea })}
        />
      </div>
    </div>
  );
}
