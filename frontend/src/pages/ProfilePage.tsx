import Notification from "@/components/notification/notification";
import { Dialog } from "@base-ui/react/dialog";
import { Link } from "react-router";
import AccountMenu from "@/components/layout/account-menu";
import UserSidebar, { UserMenuTrigger } from "@/components/layout/user-sidebar";
import ProfileForm from "@/components/user/profile-form";
import { useAuthStore } from "@/stores/authStore";

export const ProfilePage = () => {
  const { user } = useAuthStore();

  return (
    <Dialog.Root>
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row md:bg-[#dedede]">
      <UserSidebar key={user?.maNguoiDung} />

      <main className="min-w-0 flex-1">
        <header className="flex items-center justify-between gap-2 border-b bg-card px-3 py-2.5 sm:px-4 sm:py-5">
          <div className="flex items-center gap-2 text-sm font-semibold sm:text-sm">
            <Link to="/" aria-label="Grestate - Trang chủ" className="shrink-0 md:hidden"><img src="/Grestate_Icon.svg" alt="" className="size-7" /></Link>
            <p className="hidden text-muted-foreground md:block">Trang quản lý /</p>
            <h1 className="sr-only md:not-sr-only">Cài đặt tài khoản</h1>
          </div>
          <div className="flex items-center gap-3">
            {user && <Notification key={user.maNguoiDung} />}
            <h2 className="hidden truncate text-sm font-medium md:block">{user?.hoTen}</h2>
            <div className="hidden md:block"><AccountMenu /></div>
              <UserMenuTrigger />
          </div>
        </header>
        <section className="px-2 py-3 sm:p-4">
          <ProfileForm />
        </section>
      </main>
    </div>
    </Dialog.Root>
  );
};
