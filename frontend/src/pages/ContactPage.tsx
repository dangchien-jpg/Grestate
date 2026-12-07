import { useState, type FormEvent } from "react";
import { Clock3, Mail } from "lucide-react";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import { Button } from "@/components/ui/button";

const topics = [
  "Tài khoản",
  "Đăng tin và kiểm duyệt",
  "Xác thực tin đăng",
  "Góp ý khác",
];
const field =
  "mt-1 block w-full rounded-md border bg-white px-3 py-2.5 font-normal";

export default function ContactPage() {
  const [preview, setPreview] = useState<{
    name: string;
    email: string;
    topic: string;
    message: string;
  } | null>(null);
  function previewRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPreview({
      name: String(data.get("name")).trim(),
      email: String(data.get("email")).trim(),
      topic: String(data.get("topic")),
      message: String(data.get("message")).trim(),
    });
  }
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Liên hệ Grestate</h1>
        <p className="mt-2 text-muted-foreground">
          Hỗ trợ tài khoản, đăng tin và xác thực bất động sản.
        </p>
        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1fr_1.5fr]">
          <aside className="space-y-6 rounded-xl bg-primary p-7 text-white">
            <h2 className="text-xl font-semibold">Thông tin liên hệ mẫu</h2>
            <div className="flex gap-3">
              <Mail aria-hidden="true" />
              <div>
                <p className="text-sm">Email hỗ trợ</p>
                <p className="font-semibold">hotro@grestate.example</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock3 aria-hidden="true" />
              <div>
                <p className="text-sm">Giờ tiếp nhận</p>
                <p className="font-semibold">
                  Thứ Hai – Thứ Sáu, 08:00 – 17:00
                </p>
              </div>
            </div>
          </aside>
          <section className="rounded-xl border bg-white p-6 sm:p-8">
            <h2 className="text-xl font-semibold">Yêu cầu hỗ trợ</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Biểu mẫu minh họa. Bạn có thể xem trước nội dung ngay trên trang.
            </p>
            <form
              onSubmit={previewRequest}
              onChange={() => setPreview(null)}
              className="mt-5 space-y-4 text-sm font-medium"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label>
                  Họ tên
                  <input
                    className={field}
                    name="name"
                    autoComplete="name"
                    pattern={".*\\S.*"}
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  Email
                  <input
                    className={field}
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                  />
                </label>
              </div>
              <label className="block">
                Chủ đề
                <select name="topic" className={field}>
                  {topics.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                Nội dung
                <textarea
                  name="message"
                  rows={5}
                  maxLength={2000}
                  required
                  className={field}
                />
              </label>
              <Button type="submit">Xem trước yêu cầu</Button>
            </form>
            {preview && (
              <div
                role="status"
                className="mt-5 space-y-2 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm"
              >
                <h3 className="font-semibold">
                  Bản xem trước · {preview.topic}
                </h3>
                <p className="break-words">
                  {preview.name} · {preview.email}
                </p>
                <p className="whitespace-pre-wrap break-words">
                  {preview.message}
                </p>
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
