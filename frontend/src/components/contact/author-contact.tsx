import { UserAvatar } from "@/components/ui/avatar";
import { Dialog } from "@base-ui/react/dialog";
import ContactRequestForm from "./contact-request-form";
import { useState } from "react";
import { useAuthStore } from "@/stores/authStore";
import { Link, useLocation, useNavigate } from "react-router";
import { Phone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicAuthor } from "@/types/post";

function membership(value: string) {
  const start = new Date(value);
  const now = new Date();
  const months =
    (now.getFullYear() - start.getFullYear()) * 12 +
    now.getMonth() -
    start.getMonth() -
    Number(now.getDate() < start.getDate());
  if (months >= 12) return `${Math.floor(months / 12)} năm`;
  if (months > 0) return `${months} tháng`;
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return `${Math.max(0, (day(now) - day(start)) / 86400000)} ngày`;
}

export default function AuthorContact({
  author,
  postId,
  total,
  name = author.hoTen,
  phone = author.soDienThoai,
  showLink = false,
  requireLogin = false,
}: {
  author: PublicAuthor;
  postId?: number;
  total: number;
  name?: string;
  phone?: string | null;
  showLink?: boolean;
  requireLogin?: boolean;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const userId = useAuthStore((state) => state.user?.maNguoiDung);
  const user = useAuthStore((state) => state.user);
  const needsLogin = requireLogin && !userId;
  const professional = author.isProfessionalBroker;
  const openLogin = () =>
    navigate("/signin", { state: { backgroundLocation: location } });
  const [shown, setShown] = useState<{ phone: string; userId?: number } | null>(
    null,
  );
  let zaloUrl: string | null = null;
  const zaloLink = author.duongDanZalo?.trim();
  if (zaloLink) {
    try {
      const url = new URL(
        /^https?:\/\//i.test(zaloLink) ? zaloLink : `https://${zaloLink}`,
      );
      if (url.protocol === "https:" || url.protocol === "http:") {
        zaloUrl = url.href;
      }
    } catch {
      zaloUrl = null;
    }
  }

  return (
    <section
      className={
        professional
          ? "rounded-xl border-3 border-transparent border-t-[12px] [background:linear-gradient(white,white)_padding-box,linear-gradient(to_right,#12B878,var(--primary))_border-box] p-6 shadow-soft"
          : "rounded-xl border border-slate-200 bg-white p-5 shadow-soft"
      }
    >
      <div className="flex items-center gap-4">
        <UserAvatar user={author} className="size-16" />
        <div className="min-w-0 break-words">
          {professional && (
            <h2 className="mb-1  font-bold text-emerald-700">
              Môi giới chuyên nghiệp
            </h2>
          )}
          <h2 className="font-semibold">{name}</h2>
        </div>
      </div>
      {professional && (
        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="text-center">
            <dt>Tham gia</dt>
            <dd className="font-semibold text-lg">
              {membership(author.createdAt)}
            </dd>
          </div>
          <div className="text-center">
            <dt>Tin đăng hiện có</dt>
            <dd className="font-semibold text-lg">{total} tin</dd>
          </div>
        </dl>
      )}
      {professional && showLink && (
        <Link
          className="mt-4 block text-center text-sm hover:opacity-90  underline"
          to={`/nguoi-dang/${encodeURIComponent(author.profilePath)}`}
        >
          Xem trang cá nhân
        </Link>
      )}
      <div
        className={
          professional
            ? "mt-5 grid gap-3"
            : "mt-5 grid gap-3 border-t border-slate-100 pt-5"
        }
      >
        <Button
          className={
            professional
              ? "w-full h-12 text-sm"
              : "order-1 h-12 w-full bg-primary text-sm text-white "
          }
          disabled={!phone}
          onClick={() => {
            if (needsLogin) openLogin();
            else if (phone) setShown({ phone, userId });
          }}
        >
          <Phone className="size-5" />
          {phone
            ? shown?.phone === phone &&
              (!requireLogin || (!needsLogin && shown.userId === userId))
              ? phone
              : "**********　 Xem số"
            : "Chưa có số điện thoại"}
        </Button>
        {zaloUrl && needsLogin ? (
          <Button
            type="button"
            variant="outline"
            className="h-12 w-full gap-2"
            onClick={openLogin}
          >
            <img
              src="/zalo.png"
              alt=""
              width={24}
              height={24}
              className="size-6 shrink-0 object-contain"
            />
            Chat qua Zalo
          </Button>
        ) : zaloUrl ? (
          <a
            href={zaloUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-sm border border-[#ccc] bg-white px-3 text-sm font-semibold  transition-colors hover:bg-[#ccc]  "
          >
            <img
              src="/zalo.png"
              alt=""
              width={24}
              height={24}
              className="size-6 shrink-0 object-contain"
            />
            Chat qua Zalo
          </a>
        ) : null}
        <div className="contents [&>button]:order-2">
          {postId &&
            userId !== author.maNguoiDung &&
            (user ? (
              <Dialog.Root key={user.maNguoiDung}>
                <Dialog.Trigger
                  render={
                    <Button
                      variant="outline"
                      className="w-full h-11 text-sm font-semibold bg-white border-[#ccc] hover:bg-[#eee]"
                    />
                  }
                >
                  Yêu cầu liên hệ
                </Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/45" />
                  <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-card p-5 text-card-foreground shadow-xl sm:p-6">
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <Dialog.Title className="text-lg font-semibold">
                        Yêu cầu liên hệ
                      </Dialog.Title>
                      <Dialog.Close
                        aria-label="Đóng"
                        className="rounded-md p-2 hover:bg-muted"
                      >
                        <X className="size-5" />
                      </Dialog.Close>
                    </div>
                    <ContactRequestForm
                      postId={postId}
                      name={user.hoTen}
                      phone={user.soDienThoai ?? ""}
                    />
                  </Dialog.Popup>
                </Dialog.Portal>
              </Dialog.Root>
            ) : (
              <Button
                variant="outline"
                className="w-full h-11 text-sm"
                onClick={openLogin}
              >
                Yêu cầu liên hệ
              </Button>
            ))}
        </div>
      </div>
    </section>
  );
}
