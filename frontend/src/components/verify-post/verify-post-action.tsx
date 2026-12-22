import { useEffect, useRef, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { isAxiosError } from "axios";
import { FileImage, Images, Plus, X } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  roleLabel,
  verifyPostService,
  type TuCachXacThuc,
} from "@/services/verifyPostService";
import type { TinDangDanhSach, VerificationSummary } from "@/types/post";

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const propertyTypes = [
  ...imageTypes,
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

type Props = {
  post: TinDangDanhSach;
  onSubmitted: (request: VerificationSummary) => void;
  onRefresh: () => void;
};

function SelectedFile({ file, remove }: { file: File; remove: () => void }) {
  const media = useRef<HTMLImageElement | HTMLVideoElement | null>(null);
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (media.current) media.current.src = url;
    if (link.current) link.current.href = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <li className="relative min-w-0 overflow-hidden rounded-lg border bg-slate-50">
      {file.type.startsWith("video/") ? (
        <video
          ref={(node) => {
            media.current = node;
          }}
          controls
          playsInline
          preload="metadata"
          aria-label={file.name}
          className="aspect-video w-full bg-black object-contain"
        />
      ) : (
        <a
          ref={link}
          target="_blank"
          rel="noopener noreferrer"
          className="block cursor-zoom-in"
        >
          <img
            ref={(node) => {
              media.current = node;
            }}
            alt={file.name}
            className="aspect-[3/2] w-full object-contain"
          />
        </a>
      )}
      <div className="flex items-center gap-1 bg-white pl-2">
        <span className="flex-1 truncate text-xs" title={file.name}>
          {file.name}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Bỏ ${file.name}`}
          onClick={remove}
        >
          <X />
        </Button>
      </div>
    </li>
  );
}

function UploadStep({
  step,
  title,
  children,
}: {
  step: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <li className="relative min-w-0 pb-7 pl-9 last:pb-0 sm:pl-12">
      {step === 1 && (
        <span
          aria-hidden
          className="absolute top-10 bottom-2 left-4 border-l-2 border-slate-200"
        />
      )}
      <span className="absolute top-0 left-0 grid size-8 place-items-center rounded-full bg-slate-100 font-bold">
        {step}
      </span>
      <h3 className="mb-2 pt-1 text-base font-semibold">
        {title} <span className="text-red-600">(*)</span>
      </h3>
      {children}
    </li>
  );
}

function IdentityPreview({ file, title }: { file: File; title: string }) {
  const link = useRef<HTMLAnchorElement>(null);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (link.current) link.current.href = url;
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <a
      ref={link}
      target="_blank"
      rel="noopener noreferrer"
      className="block min-h-0 w-full flex-1 cursor-zoom-in"
      aria-label={`Xem ảnh: ${title}`}
    >
      <img
        ref={image}
        alt={title}
        draggable={false}
        className="size-full rounded-lg object-contain"
      />
    </a>
  );
}

function EvidencePicker({
  single = false,
  title,
  video = false,
  types,
  files,
  otherCount,
  change,
  report,
}: {
  single?: boolean;
  title: string;
  video?: boolean;
  types: string[];
  files: File[];
  otherCount: number;
  change: (next: File[]) => void;
  report: (message: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  function append(selection: File[]) {
    if (!selection.length || input.current?.matches(":disabled")) return;
    if (single && selection.length > 1)
      return report("Mỗi mặt CCCD chỉ nhận một ảnh.");
    const next = single ? [] : [...files];
    for (const file of selection) {
      if (!types.includes(file.type))
        return report(`Định dạng của ${file.name} không được hỗ trợ.`);
      if (!file.size || file.size > 20 * 1024 * 1024)
        return report(
          `Tệp ${file.name} phải có nội dung và không vượt quá 20 MB.`,
        );
      if (
        !next.some(
          (f) =>
            f.name === file.name &&
            f.size === file.size &&
            f.lastModified === file.lastModified,
        )
      )
        next.push(file);
    }
    if (next.length > 6 || next.length + otherCount > 8)
      return report("Mỗi nhóm tối đa 6 tệp và tổng cộng tối đa 8 tệp.");
    change(next);
    report("");
  }
  const Icon = video ? Images : FileImage;
  return (
    <fieldset className="min-w-0">
      <legend className={single ? "mb-2 font-medium" : "sr-only"}>
        {title}
      </legend>
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!input.current?.matches(":disabled")) setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          append(Array.from(event.dataTransfer.files));
        }}
        className={`flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-2 text-center ${single ? "h-48" : "py-5"} ${dragging ? "border-primary bg-blue-50" : "border-slate-300 bg-white"}`}
      >
        <Input
          ref={input}
          type="file"
          hidden
          multiple={!single}
          accept={types.join(",")}
          aria-label={title}
          onChange={(event) => {
            append(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
        {single && files[0] ? (
          <IdentityPreview file={files[0]} title={title} />
        ) : (
          <>
            <Icon className="size-8" aria-hidden />
            <p className="hidden font-semibold sm:block">Kéo thả tệp vào đây</p>
            <p className="text-xs leading-5 text-slate-500">
              JPG, PNG, WebP{video && ", MP4, WebM, MOV"} · Tối đa 20 MB/tệp
            </p>
          </>
        )}
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full border-slate-500 bg-white shadow-sm"
            aria-label={`${single && files.length ? "Đổi ảnh" : "Tải lên"}: ${title}`}
            onClick={() => input.current?.click()}
          >
            <Plus />{" "}
            {single && files.length ? "Đổi ảnh" : "Tải lên từ thiết bị"}
          </Button>
          {single && files.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="rounded-full text-red-600"
              aria-label={`Xóa ảnh: ${title}`}
              onClick={() => {
                change([]);
                report("");
              }}
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      {!single && files.length > 0 && (
        <ul
          aria-label={title}
          className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {files.map((file) => (
            <SelectedFile
              key={JSON.stringify([file.name, file.size, file.lastModified])}
              file={file}
              remove={() => {
                change(files.filter((f) => f !== file));
                report("");
              }}
            />
          ))}
        </ul>
      )}
    </fieldset>
  );
}

function EvidenceForm({
  post,
  onSubmitted,
  onRefresh,
  pending,
  setPending,
}: Props & {
  pending: boolean;
  setPending: (value: boolean) => void;
}) {
  const documentName =
    post.giayToPhapLy?.tenGiayTo ?? post.giayToPhapLyKhac?.trim();
  const [legalFiles, setLegalFiles] = useState<File[]>([]);
  const [propertyFiles, setPropertyFiles] = useState<File[]>([]);
  const [role, setRole] = useState<TuCachXacThuc | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [front, setFront] = useState<File[]>([]);
  const [back, setBack] = useState<File[]>([]);
  const owner = role === "CHINH_CHU";
  const files = [...legalFiles, ...propertyFiles, ...front, ...back];
  const [error, setError] = useState("");
  const lock = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !agreed) return;
    if (!role) return setError("Vui lòng chọn tư cách xác thực.");
    if (!documentName || !legalFiles.length)
      return setError("Vui lòng gửi ảnh giấy tờ pháp lý.");
    if (owner && (!front.length || !back.length))
      return setError("Vui lòng gửi đủ hai mặt CCCD.");
    if (!owner && !propertyFiles.length)
      return setError("Vui lòng gửi ảnh hoặc video thực tế.");
    if (legalFiles.length > 6 || propertyFiles.length > 6 || files.length > 8) {
      setError("Mỗi nhóm tối đa 6 tệp và tổng cộng tối đa 8 tệp.");
      return;
    }
    if (files.some((f) => !f.size || f.size > 20 * 1024 * 1024)) {
      setError("Tệp phải có nội dung và không vượt quá 20 MB.");
      return;
    }
    if (
      legalFiles.some((f) => !imageTypes.includes(f.type)) ||
      propertyFiles.some((f) => !propertyTypes.includes(f.type))
    ) {
      setError("Kiểm tra định dạng ảnh hoặc video theo hướng dẫn bên dưới.");
      return;
    }
    lock.current = true;
    setPending(true);
    setError("");
    try {
      const request = await verifyPostService.submit(post.maTinDang, {
        ...(role === "CHINH_CHU"
          ? { tuCachXacThuc: role, cccdMatTruoc: front[0], cccdMatSau: back[0] }
          : { tuCachXacThuc: role, batDongSan: propertyFiles }),
        hoSoPhapLy: legalFiles,
      });
      onSubmitted(request);
      toast.success("Đã gửi yêu cầu xác thực");
    } catch (err) {
      setError(
        isAxiosError(err) && typeof err.response?.data?.message === "string"
          ? err.response.data.message
          : "Gửi yêu cầu thất bại. Vui lòng thử lại.",
      );
      if (isAxiosError(err) && err.response?.status === 409) onRefresh();
    } finally {
      lock.current = false;
      setPending(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="mt-4 space-y-4 text-sm"
      aria-busy={pending}
    >
      <fieldset disabled={pending} className="space-y-4">
        <fieldset>
          <legend className="mb-2 font-medium">
            Bạn xác thực với tư cách <span className="text-red-600">(*)</span>
          </legend>
          <div className="grid grid-cols-2 gap-3">
            {(["CHINH_CHU", "MOI_GIOI"] as const).map((value) => (
              <label
                key={value}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 font-semibold ${role === value ? "border-primary bg-blue-50 text-primary ring-1 ring-primary" : "border-slate-200"}`}
              >
                <input
                  type="radio"
                  name="tuCachXacThuc"
                  required
                  value={value}
                  checked={role === value}
                  className="accent-primary"
                  onChange={() => {
                    setRole(value);
                    setPropertyFiles([]);
                    setFront([]);
                    setBack([]);
                    setError("");
                  }}
                />
                {roleLabel(value)}
              </label>
            ))}
          </div>
        </fieldset>
        {role && (
          <>
            <p className="font-semibold text-slate-600">Vui lòng tải lên</p>
            <ol>
              {!owner && (
                <UploadStep
                  step={1}
                  title="Ảnh hoặc video thực tế của bất động sản"
                >
                  <p className="mb-3 leading-6 text-slate-600">
                    Chọn ảnh hoặc video mới nhất, thể hiện rõ hiện trạng và khớp
                    với nội dung tin đăng.
                  </p>
                  <EvidencePicker
                    video
                    title="Ảnh hoặc video bất động sản"
                    types={propertyTypes}
                    files={propertyFiles}
                    otherCount={legalFiles.length}
                    change={setPropertyFiles}
                    report={setError}
                  />
                </UploadStep>
              )}
              <UploadStep step={owner ? 1 : 2} title="Ảnh chụp giấy tờ pháp lý">
                <p className="mb-3 break-words leading-6 text-slate-600">
                  {documentName ? (
                    <>
                      Chụp rõ, đầy đủ các mặt hoặc trang của{" "}
                      <strong>{documentName}</strong>.
                    </>
                  ) : (
                    "Tin đăng chưa có thông tin giấy tờ pháp lý."
                  )}
                </p>
                <EvidencePicker
                  title="Ảnh chụp giấy tờ pháp lý"
                  types={imageTypes}
                  files={legalFiles}
                  otherCount={files.length - legalFiles.length}
                  change={setLegalFiles}
                  report={setError}
                />
              </UploadStep>
              {owner && (
                <UploadStep step={2} title="Ảnh chụp hai mặt CCCD">
                  <p className="mb-3 leading-6 text-slate-600">
                    Tải riêng từng mặt để quản trị viên đối chiếu với giấy tờ
                    pháp lý. Ảnh CCCD không hiển thị công khai.
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[front, back].map((side, index) => (
                      <EvidencePicker
                        key={index}
                        single
                        title={index === 0 ? "Mặt trước CCCD" : "Mặt sau CCCD"}
                        types={imageTypes}
                        files={side}
                        otherCount={files.length - side.length}
                        change={index === 0 ? setFront : setBack}
                        report={setError}
                      />
                    ))}
                  </div>
                </UploadStep>
              )}
            </ol>
          </>
        )}
        <p className="text-xs ">
          Đã chọn {files.length}/8 tệp · Tối đa 20 MB mỗi tệp
        </p>
      </fieldset>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <label className="flex cursor-pointer items-start gap-2.5 leading-5">
        <input
          type="checkbox"
          required
          checked={agreed}
          disabled={pending}
          onChange={(event) => setAgreed(event.target.checked)}
          className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"
        />
        <label
          htmlFor="signup-accept-terms"
          className="cursor-pointer text-xs leading-relaxed [&_a]:underline [&_a]:underline-offset-4"
        >
          Bằng việc “Gửi yêu cầu”, bạn đồng ý với{" "}
          <a
            href="https://sites.google.com/view/trung-tam-tro-giup-grestate/ch%C3%ADnh-s%C3%A1ch-%C4%91i%E1%BB%81u-kho%E1%BA%A3n"
            target="_blank"
            rel="noopener noreferrer"
          >
            Chính sách bảo mật
          </a>{" "}
          và{" "}
          <a
            href="https://sites.google.com/view/trung-tam-tro-giup-grestate/ch%C3%ADnh-s%C3%A1ch-%C4%91i%E1%BB%81u-kho%E1%BA%A3n"
            target="_blank"
            rel="noopener noreferrer"
          >
            Quy định xác thực tin
          </a>{" "}
          của chúng tôi.
        </label>
      </label>
      <Button
        type="submit"
        className="h-12 w-full text-base font-semibold rounded-full"
        disabled={pending || !documentName || !agreed}
      >
        {pending ? "Đang gửi yêu cầu…" : "Gửi yêu cầu"}
      </Button>
    </form>
  );
}

export default function VerifyPostAction({
  post,
  onSubmitted,
  onRefresh,
}: Props) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [retryForm, setRetryForm] = useState(false);
  const request = post.xacThuc;
  if (post.trangThai !== "DA_DUYET") return null;
  if (request?.trangThai === "CHO_XU_LY")
    return (
      <span
        role="status"
        className="inline-flex items-center gap-1 bg-white px-2 py-2 rounded-sm     text-xs text-amber-800"
      >
        Đang chờ xác thực
      </span>
    );
  if (request?.trangThai === "DA_XAC_THUC")
    return (
      <span className="inline-flex items-center gap-1 bg-white px-2 py-2 rounded-sm   text-xs font-medium text-emerald-800">
        Đã xác thực
      </span>
    );
  const rejected = request?.trangThai === "TU_CHOI";
  const showReason = rejected && !retryForm;
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!pending) {
          setOpen(next);
          if (next) setRetryForm(false);
        }
      }}
    >
      <Dialog.Trigger
        render={
          <Button
            type="button"
            variant="outline"
            className={rejected ? "text-red-700 " : "text-primary "}
          />
        }
      >
        {rejected ? "Xác thực bị từ chối · Xem lý do" : "Xác thực tin"}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop
          forceRender
          className="fixed inset-0 z-[100] bg-black/65"
        />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-[101] max-h-[90dvh] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-sm border bg-white p-5 shadow-lg sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="text-lg font-bold">
              {showReason
                ? "Lý do từ chối xác thực"
                : "Gửi minh chứng xác thực"}
            </Dialog.Title>
            <Dialog.Close
              type="button"
              aria-label="Đóng"
              disabled={pending}
              className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-slate-100 disabled:opacity-50"
            >
              <X className="size-5" />
            </Dialog.Close>
          </div>
          {showReason ? (
            <>
              <p className="my-4 whitespace-pre-wrap wrap-break-word rounded-sm text-sm">
                {request.lyDoXuLy || "Chưa có lý do xử lý."}
              </p>
              <div className="flex justify-end gap-2">
                <Button onClick={() => setRetryForm(true)}>Xác thực lại</Button>
              </div>
            </>
          ) : (
            <EvidenceForm
              post={post}
              pending={pending}
              setPending={setPending}
              onRefresh={onRefresh}
              onSubmitted={(result) => {
                setOpen(false);
                onSubmitted(result);
              }}
            />
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
