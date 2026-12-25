import Notification from "@/components/notification/notification";
import { Dialog } from "@base-ui/react/dialog";
import { Link, useSearchParams } from "react-router";
import AccountMenu from "@/components/layout/account-menu";
import UserSidebar, { UserMenuTrigger } from "@/components/layout/user-sidebar";
import ProfileForm from "@/components/user/profile-form";
import BrokerPanel from "@/components/user/broker-panel";
import { useState } from "react";
import { useAuthStore } from "@/stores/authStore";

export const ProfilePage = () => {
  const { user } = useAuthStore();
  const [params, setParams] = useSearchParams();
  const broker = params.get("tab") === "broker";
  const setBroker = (enabled: boolean) => {
    if (enabled === broker) return;
    const next = new URLSearchParams(params);
    if (enabled) next.set("tab", "broker");
    else next.delete("tab");
    setParams(next);
  };
  const [sending, setSending] = useState(false);

  return (
    <Dialog.Root>
      <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row md:bg-[#dedede]">
        <UserSidebar key={user?.maNguoiDung} />

        <main className="min-w-0 flex-1 bg-white">
          <header className="flex items-center justify-between gap-2 border-b bg-card px-3 py-2.5 sm:px-4 sm:py-5">
            <div className="flex items-center gap-2 text-sm font-semibold sm:text-sm">
              <Link
                to="/"
                aria-label="Grestate - Trang chủ"
                className="shrink-0 md:hidden"
              >
                <img src="/Grestate_Icon.svg" alt="" className="size-7" />
              </Link>
              <p className="hidden text-muted-foreground md:block">
                Trang quản lý /
              </p>
              <h1 className="sr-only md:not-sr-only">Cài đặt tài khoản</h1>
            </div>
            <div className="flex items-center gap-3">
              {user && <Notification key={user.maNguoiDung} />}
              <h2 className="hidden truncate text-sm font-medium md:block">
                {user?.hoTen}
              </h2>
              <div className="hidden md:block">
                <AccountMenu />
              </div>
              <UserMenuTrigger />
            </div>
          </header>
          <section className="mx-auto w-full max-w-[848px] space-y-6 px-3 py-5 sm:px-6">
            <nav
              aria-label="Tài khoản"
              className="inline-flex w-full rounded-2xl bg-gray-100 p-1 sm:w-auto"
            >
              {["Thông tin tài khoản", "Môi giới chuyên nghiệp"].map(
                (title, index) => {
                  const active = broker === (index === 1);
                  return (
                    <button
                      key={title}
                      type="button"
                      aria-pressed={active}
                      disabled={sending}
                      onClick={() => setBroker(index === 1)}
                      className={`flex-1 rounded-xl px-2 py-2.5 text-xs font-semibold transition sm:flex-none sm:px-4 sm:text-sm ${active ? "bg-[#7F7F7F] text-white shadow-sm" : "text-slate-500 hover:text-slate-900"}`}
                    >
                      {title}
                    </button>
                  );
                },
              )}
            </nav>
            <div hidden={broker}>
              <ProfileForm key={user?.maNguoiDung} personal />
            </div>
            {broker && user && (
              <BrokerPanel
                key={user.maNguoiDung}
                editProfile={() => setBroker(false)}
                sending={sending}
                setSending={setSending}
              />
            )}
          </section>
        </main>
      </div>
    </Dialog.Root>
  );
};
