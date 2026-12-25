import {
  BadgeCheck,
  BriefcaseBusiness,
  LayoutDashboard,
  ListCheck,
  LogOut,
  Settings,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { UserAvatar } from "@/components/ui/avatar";
import { useAuthStore } from "@/stores/authStore";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function AccountMenu({
  onDrawerClose,
}: { onDrawerClose?: () => void } = {}) {
  const { user, signOut } = useAuthStore();
  const navigation = useNavigate();
  if (!user) return null;

  const handleSignout = async () => {
    try {
      await signOut();
      onDrawerClose?.();
      navigation("/");
    } catch (error) {
      console.error(error);
      toast.error("Lỗi đăng xuất");
    }
  };
  if (onDrawerClose) {
    const row = "flex items-center gap-3 py-3 font-medium hover:text-primary";
    return (
      <nav aria-label="Tài khoản" className="grid divide-y border-t">
        <Link to="/me/dashboard" onClick={onDrawerClose} className={row}>
          <LayoutDashboard className="size-5" /> Tổng quan
        </Link>
        <Link to="/me/manager-post" onClick={onDrawerClose} className={row}>
          <ListCheck className="size-5" /> Quản lý tin đăng
        </Link>
        <Link to="/me/profile" onClick={onDrawerClose} className={row}>
          <Settings className="size-5" /> Cài đặt tài khoản
        </Link>
        <Link
          to="/me/profile?tab=broker"
          onClick={onDrawerClose}
          className={row}
        >
          <BadgeCheck className="size-5" /> Môi giới chuyên nghiệp
        </Link>
        <button
          type="button"
          onClick={handleSignout}
          className="flex items-center gap-3 py-3 font-medium text-destructive"
        >
          <LogOut className="size-5" /> Đăng xuất
        </button>
      </nav>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Mở menu tài khoản">
        <UserAvatar user={user} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{user.hoTen}</DropdownMenuLabel>
          <DropdownMenuItem>
            <Link
              to="/me/dashboard"
              className="flex items-center gap-2 text-sm"
            >
              <LayoutDashboard /> Tổng quan
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem>
            <Link to="/me/profile" className="flex items-center gap-2 text-sm">
              <Settings /> Cài đặt tài khoản
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Link
              to="/me/profile?tab=broker"
              className="flex w-full items-center gap-2 text-sm"
            >
              <BriefcaseBusiness /> Môi giới chuyên nghiệp
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Link
              to="/me/manager-post"
              className="flex items-center  gap-2 text-sm"
            >
              <ListCheck /> Quản lý đăng tin
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            className="text-destructive text-sm"
            onClick={handleSignout}
          >
            <LogOut /> Đăng xuất
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
