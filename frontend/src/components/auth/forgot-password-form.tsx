import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useLocation } from "react-router";
import { isAxiosError } from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authService } from "@/services/authService";

function PasswordField({
  name,
  label,
}: {
  name: "password" | "confirm";
  label: string;
}) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? Eye : EyeOff;
  return (
    <div className="space-y-2">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <Input
          id={name}
          name={name}
          type={visible ? "text" : "password"}
          className="block h-12 rounded-full pr-12 text-base md:text-base"
          autoComplete="new-password"
          minLength={6}
          placeholder={name === "password" ? "Ít nhất 6 ký tự" : undefined}
          required
        />
        <button
          type="button"
          aria-label={`${visible ? "Ẩn" : "Hiện"} ${label.toLowerCase()}`}
          onClick={() => setVisible((value) => !value)}
          className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:text-foreground"
        >
          <Icon aria-hidden="true" className="size-5" />
        </button>
      </div>
    </div>
  );
}

const resendDeadlines = new Map<string, number>();

export default function ForgotPasswordForm() {
  const location = useLocation();
  const [step, setStep] = useState<"email" | "reset" | "done">("email");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!remaining) return;
    const timer = window.setTimeout(() => {
      const deadline = resendDeadlines.get(email) ?? 0;
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) resendDeadlines.delete(email);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [remaining, email]);

  async function sendCode() {
    if (busy || (step === "reset" && remaining > 0)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const address = email.trim().toLowerCase();
      const seconds = Math.ceil(
        ((resendDeadlines.get(address) ?? 0) - Date.now()) / 1000,
      );
      if (seconds > 0) {
        setEmail(address);
        setRemaining(seconds);
        setStep("reset");
        setNotice("Bạn có thể nhập mã OTP đã yêu cầu cho email này.");
        return;
      }
      const { data } = await authService.sendForgotPasswordOTP(address);
      resendDeadlines.set(address, Date.now() + 30_000);
      setEmail(address);
      setStep("reset");
      setNotice(data.message);
      setRemaining(30);
    } catch (err) {
      setError(
        (isAxiosError(err) && err.response?.data?.message) ||
          "Không thể gửi yêu cầu. Vui lòng thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (step === "email") return sendCode();

    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password"));
    setError("");
    if (password !== fields.get("confirm")) {
      setError("Mật khẩu xác nhận chưa khớp.");
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError(
        "Mật khẩu mới vượt quá 72 byte. Vui lòng chọn mật khẩu ngắn hơn.",
      );
      return;
    }
    setBusy(true);
    try {
      await authService.forgotPassword(
        email,
        String(fields.get("otp")),
        password,
      );
      setStep("done");
      setNotice("Bạn có thể đăng nhập bằng mật khẩu mới.");
    } catch (err) {
      setError(
        (isAxiosError(err) && err.response?.data?.message) ||
          "Không thể đặt lại mật khẩu. Vui lòng thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5 rounded-sm border bg-card p-6 shadow-lg sm:p-8">
      <h1 className="pr-7 text-xl font-semibold">
        {step === "done"
          ? "Đặt lại mật khẩu thành công"
          : step === "reset"
            ? "Đặt lại mật khẩu"
            : "Quên mật khẩu?"}
      </h1>
      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      {step !== "done" && (
        <form onSubmit={submit} className="space-y-4">
          {step === "email" ? (
            <label className="block space-y-2 text-sm font-medium">
              <span>Email đã đăng ký</span>
              <Input
                type="email"
                autoComplete="email"
                className="h-12 rounded-full text-base md:text-base"
                required
                value={email}
                disabled={busy}
                onChange={(e) => setEmail(e.target.value)}
              />
              <span className="block text-xs font-normal text-muted-foreground">
                Nhập email đã xác minh của tài khoản bạn muốn khôi phục.
              </span>
            </label>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="break-all">{email}</span>
                <button
                  type="button"
                  disabled={busy}
                  className="text-primary underline"
                  onClick={() => {
                    setStep("email");
                    setNotice("");
                    setError("");
                  }}
                >
                  Đổi email
                </button>
              </div>
              <label className="block space-y-2 text-sm font-medium">
                <span>Mã OTP</span>
                <Input
                  name="otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  className="h-12 rounded-full text-lg md:text-base mt-2"
                  required
                  placeholder="Nhập 6 chữ số"
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">
                  Mã có hiệu lực 10 phút.
                </span>
                <button
                  type="button"
                  className="text-primary disabled:text-muted-foreground"
                  disabled={busy || remaining > 0}
                  onClick={sendCode}
                >
                  {remaining ? `Gửi lại sau ${remaining}s` : "Gửi lại mã"}
                </button>
              </div>
              <PasswordField name="password" label="Mật khẩu mới" />
              <PasswordField name="confirm" label="Xác nhận mật khẩu mới" />
            </>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button
            type="submit"
            disabled={busy}
            className="w-full h-12 rounded-full text-sm"
          >
            {busy
              ? "Đang xử lý…"
              : step === "email"
                ? "Gửi mã OTP"
                : "Đặt lại mật khẩu"}
          </Button>
        </form>
      )}
      <Link
        to="/signin"
        state={location.state}
        replace
        className="block text-center text-sm font-medium text-primary hover:underline"
      >
        {step === "done" ? "Đăng nhập" : "Quay lại đăng nhập"}
      </Link>
    </section>
  );
}
