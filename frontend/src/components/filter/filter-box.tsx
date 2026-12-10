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
  verifiedOnly: boolean;
  onToggleVerified: () => void;
  posts: TinDangDanhSach[];
  selected: Filters;
  countMatches: (criteria: Partial<Filters>) => number;
  onSelect: (criteria: Partial<Filters>) => void;
};

export default function FilterBox({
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
      className="grid min-w-0 gap-4 lg:gap-8 lg:border-b-2 lg:border-[#EBEBEB] lg:pb-5 xl:grid-cols-[auto_minmax(0,1fr)]"
    >
      <button
        type="button"
        role="switch"
        aria-checked={verifiedOnly}
        onClick={onToggleVerified}
        className="flex h-8 items-center justify-start gap-2 rounded-[4px]  bg-white  text-sm font-medium focus-visible:ring-2 focus-visible:ring-primary"
      >
        <BadgeCheck aria-hidden="true" className="size-4 text-emerald-700" />
        Tin xác thực
        <span
          aria-hidden="true"
          className={`flex h-5 w-9 items-center rounded-full px-0.5 ${verifiedOnly ? "bg-emerald-600" : "bg-[#AAAAAA]"}`}
        >
          <span
            className={`size-4 rounded-full bg-white transition-transform ${verifiedOnly ? "translate-x-4" : ""}`}
          />
        </span>
      </button>
      <div className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain scrollbar-none p-0.5 max-lg:-m-0.5 [&>[data-slot=select-trigger]]:w-auto [&>[data-slot=select-trigger]]:shrink-0 [&>[data-slot=select-trigger]]:gap-2 [&>[data-slot=select-trigger]]:whitespace-nowrap xl:grid xl:grid-cols-3">
        <Select
          multiple
          value={selected.category}
          onValueChange={(category) => onSelect({ category })}
        >
          <SelectTrigger
            aria-label="Loại bất động sản"
            className={`h-8 rounded-[4px] border border-[#CCCCCC] px-3 font-medium ${selected.category.length ? "" : "text-[#AAAAAA]"}`}
          >
            <SelectValue>
              {selected.category.join(", ") || "Loại bất động sản"} (
              {countMatches({ category: selected.category })} tin)
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {categories.map((name) => (
              <SelectItem key={name} value={name}>
                {name} ({countMatches({ category: [name] })} tin)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FilterPrice
          hideEmpty={verifiedOnly}
          min={selected.minPrice}
          max={selected.maxPrice}
          count={(minPrice, maxPrice) => countMatches({ minPrice, maxPrice })}
          onSelect={(minPrice, maxPrice) => onSelect({ minPrice, maxPrice })}
        />
        <FilterArea
          hideEmpty={verifiedOnly}
          min={selected.minArea}
          max={selected.maxArea}
          count={(minArea, maxArea) => countMatches({ minArea, maxArea })}
          onSelect={(minArea, maxArea) => onSelect({ minArea, maxArea })}
        />
      </div>
    </div>
  );
}
