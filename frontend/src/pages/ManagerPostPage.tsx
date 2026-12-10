import { Dialog } from "@base-ui/react/dialog";
import ManagerPostCard from "@/components/manager-post/manager-post-card";
import AccountMenu from "@/components/layout/account-menu";
import UserSidebar, { UserMenuTrigger } from "@/components/layout/user-sidebar";
import { useAuthStore } from "@/stores/authStore";
import { Plus } from "lucide-react";
import { Link } from "react-router";

const ManagerPostPage = () => {
  const { user } = useAuthStore();

  return (
    <Dialog.Root>
    <div className="flex min-h-screen flex-col bg-slate-50 md:bg-[#dedede] font-sans text-foreground md:flex-row">
      <UserSidebar key={user?.maNguoiDung} />
      <main className="min-w-0 flex-1">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex  items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-4 sm:py-5">
            <div className="flex items-center gap-2 text-sm font-semibold sm:text-sm">
              <Link to="/" aria-label="Grestate - Trang chủ" className="md:hidden"><img src="/Grestate_Icon.svg" alt="" className="size-7" /></Link>
              <p className="hidden text-[#aaa] md:block">Trang quản lý /</p>
              <h1 className="sr-only md:not-sr-only">Quản lý tin đăng</h1>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to={"/me/create-post"}
                className="flex items-center gap-1 rounded-sm h-10 whitespace-nowrap text-sm bg-primary text-white px-4"
              >
                {" "}
                <Plus className="size-5 " /> Đăng tin mới
              </Link>
              <span className="hidden text-sm font-medium md:inline">
                {user?.hoTen}
              </span>
              <div className="hidden md:block"><AccountMenu /></div>
              <UserMenuTrigger />
            </div>
          </div>
        </header>

        <ManagerPostCard />
      </main>
    </div>
    </Dialog.Root>
  );
};

export default ManagerPostPage;
