import { useState, type Ref } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useLegalDocumentStore } from "@/stores/legalDocumentStore";

type Props = {
  id: number | null;
  custom: string | null;
  onChange: (id: number | null, custom: string | null) => void;
  error?: string;
  triggerRef?: Ref<HTMLButtonElement>;
  onBlur?: () => void;
  className?: string;
};

export default function LegalDocumentField({
  id,
  custom,
  onChange,
  error,
  triggerRef,
  onBlur,
  className,
}: Props) {
  const documents = useLegalDocumentStore((state) => state.legalDocuments);
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft?.trim() ?? "";
  const length = [...value].length;
  const label =
    custom ?? documents.find((doc) => doc.maGiayTo === id)?.tenGiayTo;
  const valid = length > 0 && length <= 150;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-sm font-medium" htmlFor="legalDocumentId">
          Giấy tờ pháp lý <span className="text-red-500">*</span>
        </label>
        {custom && (
          <button
            type="button"
            className="h-11 text-sm text-primary underline"
            onClick={() => setDraft(custom)}
          >
            Sửa nội dung
          </button>
        )}
      </div>
      <Select
        value={custom ? 0 : id}
        onValueChange={(next) => {
          if (next === 0) setDraft(custom ?? "");
          else if (next != null) onChange(next, null);
        }}
      >
        <SelectTrigger
          id="legalDocumentId"
          ref={triggerRef}
          onBlur={onBlur}
          aria-required="true"
          aria-invalid={!!error}
          aria-describedby={error ? "legalDocumentId-error" : undefined}
          className={
            className ?? "h-11 w-full pl-4 rounded-full shadow-sm border-[#ccc]"
          }
        >
          <SelectValue
            className="min-w-0 truncate"
            placeholder="Chọn giấy tờ pháp lý"
          >
            <span className="truncate" title={label}>
              {label ?? "Chọn giấy tờ pháp lý"}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {documents.map((doc) => (
            <SelectItem key={doc.maGiayTo} value={doc.maGiayTo}>
              {doc.tenGiayTo}
            </SelectItem>
          ))}
          <SelectItem value={0}>Khác</SelectItem>
        </SelectContent>
      </Select>
      {error && (
        <p
          id="legalDocumentId-error"
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <Dialog.Root
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-[70] bg-black/45" />
          <Dialog.Popup className="fixed top-1/2 left-1/2 z-[71] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-5 shadow-xl">
            <Dialog.Title className="text-lg font-semibold">
              Giấy tờ pháp lý khác
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-slate-600">
              Tên giấy tờ chỉ hiển thị trên tin đăng này.
            </Dialog.Description>
            <form
              className="mt-4"
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (!valid) return;
                onChange(null, value);
                setDraft(null);
              }}
            >
              <label htmlFor="custom-document" className="text-sm font-medium">
                Tên giấy tờ <span className="text-red-500">*</span>
              </label>
              <Input
                id="custom-document"
                className="mt-2 h-11 text-base md:text-sm"
                placeholder="Ví dụ: Giấy tờ viết tay"
                required
                value={draft ?? ""}
                onChange={(event) => setDraft(event.target.value)}
                aria-invalid={length > 150}
                aria-describedby="document-length"
              />
              <p
                id="document-length"
                className={`mt-1 text-right text-xs ${length > 150 ? "text-red-600" : "text-slate-500"}`}
              >
                {length}/150 ký tự
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDraft(null)}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={!valid}>
                  Xác nhận
                </Button>
              </div>
            </form>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
