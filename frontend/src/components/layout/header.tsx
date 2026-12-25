import { Heart, Menu, Plus, UserRound, X } from "lucide-react";
import { Link, useLocation } from "react-router";
import { Dialog } from "@base-ui/react/dialog";
import { useState } from "react";
import { UserAvatar } from "@/components/ui/avatar";
import AccountMenu from "@/components/layout/account-menu";
import Notification from "@/components/notification/notification";

import { useAuthStore } from "@/stores/authStore";
import { useFavoriteStore } from "@/stores/favoriteStore";
import { useFavorites } from "@/hooks/use-favorites";

const Header = () => {
  const [open, setOpen] = useState(false);
  useFavorites();
  const { user } = useAuthStore();
  const savedCount = useFavoriteStore((state) => state.posts.length);
  const favoriteCount = user ? savedCount : 0;
  const location = useLocation();
  const menuItems = [
    { to: "/nha-dat-ban", label: "Nhà đất bán" },
    { to: "/predict", label: "Định giá AI" },
    { to: "/projects", label: "Dự án" },
    { to: "/news", label: "Tin tức" },
    { to: "/contact", label: "Liên hệ" },
  ];
  const isMenuActive = (to: string) => {
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <header className="sticky top-0 z-50 border-b bg-white shadow-sm">
      <div className="mx-auto relative flex h-14 lg:h-20 max-w-7xl items-center justify-between gap-5 px-5 ">
        <Link to="/" className="mx-auto lg:mx-0">
          <img
            src="/Grestate_Logo_Vector.svg"
            alt="Grestate Logo"
            className="w-28 lg:w-44 h-auto"
          />
        </Link>
        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-7 text-sm font-medium lg:flex"
        >
          {menuItems.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              aria-current={isMenuActive(to) ? "page" : undefined}
              className={`relative border-b-2  transition-colors hover:text-primary ${isMenuActive(to) ? "border-primary " : "border-transparent"}`}
            >
              {to === "/predict" && (
                <span className="absolute bottom-4 left-16 text-[10px] font-bold leading-none text-primary">
                  Mới
                </span>
              )}
              {label}
            </Link>
          ))}
        </nav>
        <div className="absolute right-3 flex items-center gap-1 lg:static lg:gap-2">
          <Link
            to="/me/favorite-post"
            aria-label={`Tin đăng đã lưu: ${favoriteCount} tin`}
            className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Heart aria-hidden="true" className="size-6" />
            {favoriteCount > 0 && (
              <span
                aria-live="polite"
                aria-atomic="true"
                className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] leading-none font-semibold text-white ring-2 ring-white"
              >
                {favoriteCount}
              </span>
            )}
          </Link>
          <div className="hidden items-center gap-2 lg:flex">
            {user && <Notification key={user.maNguoiDung} />}
            {user ? (
              <AccountMenu />
            ) : (
              <Link
                to="/signin"
                className="inline-flex items-center gap-2 rounded-full border border-[#ccc] px-3 py-2 text-xs font-semibold"
              >
                <UserRound className="size-5" />
                Đăng nhập
              </Link>
            )}

            <Link
              to="/me/create-post"
              className="flex items-center gap-2 rounded-full bg-primary  px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary/90"
            >
              <Plus className="size-4" />
              Đăng tin
            </Link>
          </div>
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger
              aria-label="Mở điều hướng"
              className="grid size-10 place-items-center lg:hidden"
            >
              <Menu />
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/45" />
              <Dialog.Popup className="fixed inset-y-0 right-0 z-50 w-[min(84vw,22rem)] overflow-y-auto bg-white p-4 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <Dialog.Title className="font-semibold">
                    Điều hướng
                  </Dialog.Title>
                  <Dialog.Close
                    aria-label="Đóng điều hướng"
                    className="grid size-10 place-items-center"
                  >
                    <X />
                  </Dialog.Close>
                </div>
                <div className="grid gap-3 border-b pb-4">
                  {user ? (
                    <div className="flex items-center gap-3">
                      <UserAvatar user={user} />
                      <strong className="min-w-0 flex-1 truncate">
                        {user.hoTen}
                      </strong>
                      <Notification key={user.maNguoiDung} />
                    </div>
                  ) : (
                    <Link
                      to="/signin"
                      state={{ backgroundLocation: location }}
                      onClick={() => setOpen(false)}
                      className="rounded-md border py-3 text-center font-semibold"
                    >
                      Đăng nhập
                    </Link>
                  )}
                  <Link
                    to="/me/create-post"
                    onClick={() => setOpen(false)}
                    className="rounded-md bg-primary py-3 text-center font-semibold text-white"
                  >
                    Đăng tin
                  </Link>
                </div>
                <nav aria-label="Điều hướng di động" className="grid divide-y">
                  {[
                    { to: "/me/favorite-post", label: "Tin đăng đã lưu" },
                    ...menuItems,
                  ].map(({ to, label }) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={() => setOpen(false)}
                      aria-current={isMenuActive(to) ? "page" : undefined}
                      className="py-3 font-medium aria-[current=page]:text-primary"
                    >
                      {label}
                    </Link>
                  ))}
                </nav>
                {user && <AccountMenu onDrawerClose={() => setOpen(false)} />}
              </Dialog.Popup>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>
    </header>
  );
};

export default Header;
