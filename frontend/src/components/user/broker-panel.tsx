import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Check, ChevronDown, Circle, Info, Upload } from "lucide-react";
import { isAxiosError } from "axios";
import { brokerService, type Eligibility } from "@/services/brokerService";
import { useAuthStore } from "@/stores/authStore";
import { Input } from "@/components/ui/input";

type Props = {
  editProfile: () => void;
  sending: boolean;
  setSending: (value: boolean) => void;
};

const policyUrl =
  "https://sites.google.com/view/trung-tam-tro-giup-grestate/ch%C3%ADnh-s%C3%A1ch-%C4%91i%E1%BB%81u-kho%E1%BA%A3n";

const requiredMark = (
  <span aria-hidden="true" className="font-bold text-red-600">
    *
  </span>
);

const labels: Record<string, string> = {
  hoTen: "họ tên",
  soDienThoai: "số điện thoại",
  anhDaiDienUrl: "ảnh đại diện",
  emailDaXacThuc: "xác thực email",
};

function expiryDate(issued: string, years: string) {
  if (!issued || !/^[1-9]\d{0,3}$/.test(years)) return "";
  const date = new Date(issued + "T00:00:00Z");
  const month = date.getUTCMonth();
  date.setUTCFullYear(date.getUTCFullYear() + Number(years));
  if (date.getUTCMonth() !== month) date.setUTCDate(0);
  return date.getUTCFullYear() <= 9999 ? date.toISOString().slice(0, 10) : "";
}

function Evidence({
  name,
  title,
  pdf = false,
}: {
  name: string;
  title: string;
  pdf?: boolean;
}) {
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!preview) return;
    return () => URL.revokeObjectURL(preview);
  }, [preview]);
  const accept =
    "image/jpeg,image/png,image/webp" + (pdf ? ",application/pdf" : "");
  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={name} className="font-bold">
        {title} {requiredMark}
      </label>
      <div className="relative mt-2 flex min-h-36 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center focus-within:ring-2 focus-within:ring-primary">
        {file && preview ? (
          file.type === "application/pdf" ? (
            <span className="truncate px-4">{file.name}</span>
          ) : (
            <img
              src={preview}
              className="h-36 w-full object-contain"
              alt={title}
            />
          )
        ) : (
          <div className="p-3 ">
            <Upload className="mx-auto mb-2 size-5" />
            <p>Chọn hoặc thả tệp vào đây</p>
            <p className="mt-1 text-xs">
              JPG, PNG, WebP{pdf && ", PDF"} · Tối đa 10 MB
            </p>
          </div>
        )}
        <input
          id={name}
          name={name}
          type="file"
          required
          accept={accept}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          onChange={(e) => {
            const selected = e.target.files?.[0];
            const invalid =
              selected &&
              (!selected.size ||
                selected.size > 10485760 ||
                !accept.split(",").includes(selected.type));
            if (invalid) e.target.value = "";
            setError(
              invalid ? "Chọn đúng định dạng và dung lượng tối đa 10 MB." : "",
            );
            const nextFile = invalid ? undefined : selected;
            setFile(nextFile);
            setPreview(nextFile ? URL.createObjectURL(nextFile) : "");
          }}
        />
      </div>
      {file && preview && (
        <a
          href={preview}
          target="_blank"
          rel="noopener noreferrer"
          className="block truncate text-primary underline"
        >
          Xem {file.name}
        </a>
      )}
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default function BrokerPanel({
  editProfile,
  sending,
  setSending,
}: Props) {
  const user = useAuthStore((state) => state.user);
  const [data, setData] = useState<Eligibility>();
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [issued, setIssued] = useState("");
  const [years, setYears] = useState("");
  const expiry = expiryDate(issued, years);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
  const validDates = issued <= today && expiry >= today;
  useEffect(() => {
    const controller = new AbortController();
    brokerService
      .eligibility(controller.signal)
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Không thể tải điều kiện đăng ký.");
      });
    return () => controller.abort();
  }, [attempt]);

  if (!data)
    return error ? (
      <p role="alert">
        {error}{" "}
        <button
          className="text-primary underline"
          onClick={() => {
            setError("");
            setAttempt((n) => n + 1);
          }}
        >
          Thử lại
        </button>
      </p>
    ) : (
      <p role="status">Đang kiểm tra điều kiện…</p>
    );

  const { tinDang, khongViPham, hoSoCaNhan } = data.dieuKien;
  const current = data.hoSoHienTai;
  const conditions = [
    {
      ok: tinDang.dat,
      title: `Tối thiểu ${tinDang.toiThieu} tin đăng hiển thị trong 30 ngày qua`,
      description: `Bạn có ${tinDang.soTin}/${tinDang.toiThieu} tin đăng đáp ứng điều kiện.`,
      detail: (
        <>
          Mỗi tin được tính một lần, kể cả tin đã hết hạn trong kỳ.{" "}
          <Link className="text-primary underline" to="/me/manager-post">
            Quản lý tin đăng
          </Link>
        </>
      ),
    },
    {
      ok: khongViPham.dat,
      title: "Không có tin đăng vi phạm trong 30 ngày qua",
      description: khongViPham.dat
        ? "Bạn đang tuân thủ tốt quy định đăng tin của Grestate."
        : "Có tin đăng đã được xác nhận vi phạm.",
      detail:
        "Chỉ tính báo cáo được quản trị viên xác nhận có vi phạm trong 30 ngày gần nhất.",
    },
    {
      ok: hoSoCaNhan.dat,
      title: "Hồ sơ cung cấp đầy đủ thông tin cá nhân",
      description: hoSoCaNhan.dat
        ? "Bạn đã hoàn thiện thông tin cá nhân."
        : "Cần bổ sung " +
          hoSoCaNhan.conThieu.map((k) => labels[k] ?? k).join(", ") +
          ".",
      detail: (
        <>
          Cần họ tên, ảnh đại diện, số điện thoại và email đã xác thực.{" "}
          <button
            type="button"
            disabled={sending}
            onClick={editProfile}
            className="text-primary underline"
          >
            Cập nhật thông tin
          </button>
        </>
      ),
    },
  ];

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data.coTheDangKy || !agreed || !validDates || sending) return;
    const form = new FormData(event.currentTarget);
    setSending(true);
    setError("");
    try {
      const hoSoHienTai = await brokerService.submit(form);
      setData({ ...data, coTheDangKy: false, hoSoHienTai });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(
        (isAxiosError(err) && err.response?.data?.message) ||
          "Không thể gửi hồ sơ. Vui lòng thử lại.",
      );
      if (isAxiosError(err) && err.response?.status === 409)
        setAttempt((n) => n + 1);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 text-sm text-slate-950">
      {current && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 font-semibold text-emerald-800"
        >
          {current.trangThai === "CHO_XU_LY"
            ? `Hồ sơ đang chờ xét duyệt.`
            : `Danh hiệu Môi giới chuyên nghiệp có hiệu lực đến ${current.ngayHetHanChungChi.slice(0, 10).split("-").reverse().join("/")}.`}
        </p>
      )}
      <h2 className="pb-1 text-base font-bold">
        Bạn đã đạt {data.soDieuKienDat}/{data.tongDieuKien} điều kiện trở thành
        Môi giới chuyên nghiệp
      </h2>
      {conditions.map(({ title, description, detail, ok }) => (
        <details
          key={title}
          className="group rounded-2xl border border-slate-200"
        >
          <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:gap-5 [&::-webkit-details-marker]:hidden">
            <span className="flex-1">
              <strong className="block text-sm sm:text-base">{title}</strong>
              <span className="mt-1 block ">{description}</span>
            </span>
            <span className="sr-only">{ok ? "Đã đạt" : "Chưa đạt"}</span>
            {ok ? (
              <Check className="size-5 rounded-full bg-emerald-700 p-1 text-white" />
            ) : (
              <Circle className="size-5 text-slate-400" />
            )}
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t px-4 py-3 leading-6 ">{detail}</div>
        </details>
      ))}
      {!current && (
        <form onSubmit={submit} className="space-y-5">
          {data.coTheDangKy && (
            <fieldset
              disabled={sending}
              className="grid min-w-0 gap-5 rounded-2xl border p-4 sm:grid-cols-2 sm:p-6"
            >
              <label>
                <strong>Họ và tên</strong>
                <Input
                  readOnly
                  className="mt-2 h-11 rounded-full shadow-sm"
                  value={user?.hoTen ?? ""}
                />
              </label>
              <label>
                <strong>Số điện thoại</strong>
                <Input
                  readOnly
                  className="mt-2 h-11 rounded-full shadow-sm"
                  value={user?.soDienThoai ?? ""}
                />
              </label>
              <Evidence name="cccdMatTruoc" title="Mặt trước CCCD" />
              <Evidence name="cccdMatSau" title="Mặt sau CCCD" />
              <div className="sm:col-span-2">
                <Evidence
                  name="chungChi"
                  title="Chứng chỉ hành nghề môi giới"
                  pdf
                />
              </div>
              <label>
                <strong>Ngày cấp chứng chỉ</strong> {requiredMark}
                <Input
                  className="mt-2 h-11 rounded-full shadow-sm"
                  name="ngayCapChungChi"
                  type="date"
                  max={today}
                  value={issued}
                  onChange={(e) => setIssued(e.target.value)}
                  required
                />
              </label>
              <label>
                <strong>Thời hạn hiệu lực (năm)</strong> {requiredMark}
                <Input
                  className="mt-2 h-11 rounded-full shadow-sm"
                  name="thoiHanChungChi"
                  type="number"
                  min={1}
                  step={1}
                  value={years}
                  onChange={(e) => setYears(e.target.value)}
                  required
                />
              </label>
              {issued && years && (
                <p
                  aria-live="polite"
                  className={`sm:col-span-2 ${validDates ? "text-emerald-700" : "text-red-700"}`}
                >
                  {issued > today || !expiry
                    ? "Kiểm tra lại ngày cấp và số năm hiệu lực."
                    : `${validDates ? "Chứng chỉ có hiệu lực đến" : "Chứng chỉ đã hết hạn ngày"} ${expiry.split("-").reverse().join("/")}.`}
                </p>
              )}
              <label className="sm:col-span-2">
                <strong>Giới thiệu bản thân</strong> (không bắt buộc)
                <textarea
                  className="mt-2 block w-full rounded-xl border p-3"
                  name="gioiThieu"
                  maxLength={1000}
                  rows={4}
                  placeholder="Kinh nghiệm, khu vực hoạt động và lĩnh vực chuyên tư vấn…"
                />
              </label>
            </fieldset>
          )}
          <div className="flex items-start gap-3 rounded-xl bg-gray-100 p-4 leading-6">
            <Info className="mt-1 size-4 shrink-0" />
            <p>
              <strong className="block">
                Lưu ý khi đăng ký Môi giới chuyên nghiệp
              </strong>
              Quản trị viên sẽ đối chiếu thông tin với CCCD và chứng chỉ còn
              hiệu lực. Các tệp minh chứng không hiển thị công khai.
            </p>
          </div>
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-4 rounded-2xl border bg-white p-4 shadow-sm sm:flex-row sm:items-center">
            <label className="flex flex-1 items-start gap-2 ">
              <input
                className="mt-0.5 size-5 shrink-0 accent-primary"
                type="checkbox"
                name="dongY"
                value="true"
                required
                disabled={sending || !data.coTheDangKy}
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
              />
              <span>
                Tôi đồng ý với{" "}
                <a
                  href={policyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline"
                >
                  Điều khoản dịch vụ
                </a>
                ,{" "}
                <a
                  href={policyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline"
                >
                  Chính sách quyền riêng tư
                </a>{" "}
                và quy định môi giới của Grestate. Tôi cam kết thông tin đã
                khai, bao gồm ngày cấp và thời hạn chứng chỉ, là chính xác và
                chịu trách nhiệm về nội dung đã khai. {requiredMark}
              </span>
            </label>
            <button
              type="submit"
              disabled={!data.coTheDangKy || !agreed || !validDates || sending}
              className="rounded-full bg-primary px-6 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-slate-500"
            >
              {sending ? "Đang gửi…" : "Đăng ký tham gia"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
