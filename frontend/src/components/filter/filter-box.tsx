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
      className="grid gap-2 sm:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))_auto] border-b border-[#aaa] pb-5"
    >
      <Select
        multiple
        value={selected.category}
        onValueChange={(category) => onSelect({ category })}
      >
        <SelectTrigger
          aria-label="Loại bất động sản"
          className="h-8 rounded-[4px] font-medium  px-3 border border-[#aaa]"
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
      <button
        type="button"
        role="switch"
        aria-checked={verifiedOnly}
        onClick={onToggleVerified}
        className="flex h-8 items-center justify-between gap-2 rounded-[4px] border border-[#aaa] bg-white px-3 text-sm font-medium focus-visible:ring-2 focus-visible:ring-primary"
      >
        <BadgeCheck aria-hidden="true" className="size-4 text-emerald-700" />
        Tin xác thực
        <span
          aria-hidden="true"
          className={`flex h-5 w-9 items-center rounded-full px-0.5 ${verifiedOnly ? "bg-emerald-600" : "bg-slate-400"}`}
        >
          <span
            className={`size-4 rounded-full bg-white transition-transform ${verifiedOnly ? "translate-x-4" : ""}`}
          />
        </span>
      </button>
    </div>
  );
}
