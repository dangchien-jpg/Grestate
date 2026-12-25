import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

interface Props {
  placeholder?: string;
  action?: ReactNode;
  query: string;
  newest: boolean;
  disabled?: boolean;
  onFilter: (query: string, newest: boolean) => void;
  title: string;
  statuses: Record<string, string>;
  status: string;
  onStatus: (status: string) => void;
}

export default function QueueToolbar({
  placeholder = "Nhập mã tin, tiêu đề hoặc tên người gửi…",
  title,
  query,
  newest,
  disabled,
  onFilter,
  statuses,
  status,
  onStatus,
  action,
}: Props) {
  return (
    <>
      <div className="flex flex-wrap gap-3 p-4 sm:px-6">
        <div className="relative w-full max-w-lg">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2" />
          <Input
            type="search"
            aria-label="Tìm kiếm"
            disabled={disabled}
            maxLength={150}
            placeholder={placeholder}
            className="h-11 rounded-2xl pl-10 shadow-sm"
            value={query}
            onChange={(event) => onFilter(event.target.value, newest)}
          />
        </div>
        <Select
          disabled={disabled}
          value={newest ? "new" : "old"}
          items={{ old: "Cũ nhất", new: "Mới gửi nhất" }}
          onValueChange={(value) => onFilter(query, value === "new")}
        >
          <SelectTrigger
            aria-label="Thứ tự gửi"
            className="h-11 w-40 rounded-full px-3"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="old">Cũ nhất</SelectItem>
            <SelectItem value="new">Mới gửi nhất</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
        <nav
          aria-label={title}
          className="flex min-w-0 max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1"
        >
          {Object.entries(statuses).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={status === key}
              onClick={() => onStatus(key)}
              className={`shrink-0 rounded-md px-3 py-2 text-xs transition-colors ${status === key ? "bg-white font-medium text-blue-600 shadow-sm ring-1 ring-slate-200" : "text-slate-600 hover:bg-white/60"}`}
            >
              {label}
            </button>
          ))}
        </nav>
        {action}
      </div>
    </>
  );
}
