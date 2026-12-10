import { useEffect, useState } from "react";
import { CircleUserRound, ListChecks, Plus, UsersRound, Menu, X, LogOut } from "lucide-react";
import { Dialog } from "@base-ui/react/dialog";
import { useAuthStore } from "@/stores/authStore";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { NavLink, useNavigate } from "react-router";
import Sidebar, { type SidebarItem } from "@/components/ui/sidebar";
import { fetchPendingContactCount } from "@/services/contactService";

export function UserMenuTrigger() {
  return (
    <Dialog.Trigger aria-label="Mở điều hướng" className="grid size-10 place-items-center rounded-md md:hidden">
      <Menu aria-hidden="true" />
    </Dialog.Trigger>
  );
}

export function UserNavigation({ pending }: { pending?: number }) {
  const { user, signOut } = useAuthStore();
  const navigate = useNavigate();
  async function handleSignOut() {
    try {
      await signOut();
      navigate("/", { replace: true });
    } catch {
      toast.error("Lỗi đăng xuất");
    }
  }
  const items: SidebarItem[] = [
        {
          icon: <Plus />,
          title: "Đăng tin",
          link: "/me/create-post",
          variant: "primary",
        },
        { icon: <ListChecks />, title: "Tin đăng", link: "/me/manager-post" },
        {
          icon: <UsersRound />,
          title: "Khách hàng",
          link: "/me/customers",
          badgeClassName: "-top-1 left-full",
          badge: pending ? (
            <span aria-label={`${pending} yêu cầu chờ liên hệ`}>{pending}</span>
          ) : undefined,
        },
        { icon: <CircleUserRound />, title: "Tài khoản", link: "/me/profile" },
  ];

  return (
    <>
      <Sidebar className="hidden md:flex" items={items} />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/45" />
        <Dialog.Popup className="fixed inset-y-0 right-0 z-50 w-[min(84vw,22rem)] overflow-y-auto bg-white p-4 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="sr-only">Điều hướng tài khoản</Dialog.Title>
            <div className="flex min-w-0 items-center gap-3">
              <Avatar><AvatarImage src={user?.anhDaiDienUrl || "/user.png"} alt="" /></Avatar>
              <strong className="truncate">{user?.hoTen}</strong>
            </div>
            <Dialog.Close aria-label="Đóng điều hướng" className="grid size-10 place-items-center"><X /></Dialog.Close>
          </div>
          <nav aria-label="Điều hướng quản lý" className="grid divide-y">
            {items.map(item => (
              <Dialog.Close
                key={item.link}
                nativeButton={false}
                render={<NavLink to={item.link} />}
                className="flex min-h-12 items-center gap-3 py-3 font-medium aria-[current=page]:text-primary [&_svg]:size-5"
              >
                {item.icon}{item.title}
                {item.badge && <span className="ml-auto rounded-full bg-red-600 px-2 text-xs leading-5 text-white">{item.badge}</span>}
              </Dialog.Close>
            ))}
            {user && (
              <button type="button" onClick={handleSignOut} className="flex min-h-12 items-center gap-3 py-3 font-medium text-destructive">
                <LogOut aria-hidden="true" className="size-5" /> Đăng xuất
              </button>
            )}
          </nav>
        </Dialog.Popup>
      </Dialog.Portal>
    </>
  );
}

export default function UserSidebar() {
  const [pending, setPending] = useState<number>();
  useEffect(() => {
    let active = true;
    let loading = false;
    async function refresh() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const count = await fetchPendingContactCount();
        if (active) setPending(count);
      } catch (err) {
        console.error(err);
      } finally {
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return <UserNavigation pending={pending} />;
}
