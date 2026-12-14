import { Dialog } from "@base-ui/react/dialog";
import type { ReactNode } from "react";
import AccountMenu from "@/components/layout/account-menu";
import UserSidebar, { UserMenuTrigger } from "@/components/layout/user-sidebar";
import { useAuthStore } from "@/stores/authStore";
import Notification from "@/components/notification/notification";
import { Link } from "react-router";

export default function ManagementLayout({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { user } = useAuthStore();

  return (
    <Dialog.Root>
      <div className="flex min-h-dvh flex-col bg-slate-50 md:bg-[#dedede] font-sans text-foreground md:flex-row">
        <UserSidebar key={user?.maNguoiDung} />
        <main className="min-w-0 flex-1 has-[>:is(.user-dashboard,.manager-posts)]:flex has-[>:is(.user-dashboard,.manager-posts)]:flex-col">
          <header className="border-b border-border bg-card">
            <div className="mx-auto flex items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-5">
              <div className="flex items-center gap-2 text-sm font-semibold sm:text-sm">
                <Link
                  to="/"
                  aria-label="Grestate - Trang chủ"
                  className="md:hidden"
                >
                  <img src="/Grestate_Icon.svg" alt="" className="size-7" />
                </Link>
                <p className="hidden text-[#aaa] md:block">Trang quản lý /</p>
                <h1 className="sr-only md:not-sr-only">{title}</h1>
              </div>
              <div className="flex items-center gap-3">
                {user && <Notification key={user.maNguoiDung} />}
                <span className="hidden text-sm font-medium md:inline">
                  {user?.hoTen}
                </span>
                <div className="hidden md:block">
                  <AccountMenu />
                </div>
                <UserMenuTrigger />
              </div>
            </div>
          </header>

          {children}
        </main>
      </div>
    </Dialog.Root>
  );
}
