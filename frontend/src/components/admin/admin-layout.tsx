import Notification from "@/components/notification/notification";
import PendingReportBadge from "@/components/admin/post-report/pending-report-badge";
import PendingPostBadge from "@/components/admin/pending-post-badge";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import type { ReactNode } from "react";
import type { SidebarItem } from "@/components/ui/sidebar";
import { useAuthStore } from "@/stores/authStore";
import {
  ChartNoAxesCombined,
  Layers,
  Gift,
  Building2,
  FileText,
  CircleUserRound,
  Flag,
  ListChecks,
  ShieldCheck,
  LogOut,
  Settings,
  Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Link, NavLink, useNavigate } from "react-router";
import { toast } from "sonner";

interface AdminLayoutProps {
  title: string;
  children?: ReactNode;
}

const navigationGroups: { title: string; items: SidebarItem[] }[] = [
  {
    title: "",
    items: [
      {
        title: "Tổng quan",
        link: "/admin/dashboard",
        icon: <ChartNoAxesCombined />,
      },
    ],
  },
  {
    title: "Kiểm duyệt",
    items: [
      {
        title: "Tin chờ duyệt",
        link: "/admin/censor",
        icon: <ListChecks />,
        badge: <PendingPostBadge />,
      },
      {
        title: "Tin chờ xác thực",
        link: "/admin/verify-post",
        icon: <ShieldCheck />,
        badge: <PendingPostBadge verification />,
      },
      {
        title: "Báo cáo",
        link: "/admin/reports",
        icon: <Flag />,
        badge: <PendingReportBadge />,
      },
    ],
  },
  {
    title: "Quản lý",
    items: [
      { title: "Người dùng", link: "/admin/users", icon: <Users /> },
      { title: "Gói đăng tin", link: "/admin/packages", icon: <Layers /> },
      { title: "Ưu đãi", link: "/admin/promotions", icon: <Gift /> },
      {
        title: "Loại bất động sản",
        link: "/admin/categories",
        icon: <Building2 />,
      },
      {
        title: "Giấy tờ pháp lý",
        link: "/admin/legal-documents",
        icon: <FileText />,
      },
    ],
  },
  {
    title: "Hệ thống",
    items: [
      {
        title: "Cài đặt tài khoản",
        link: "/admin/profile",
        icon: <CircleUserRound />,
      },
    ],
  },
];

const AdminLayout = ({ title, children }: AdminLayoutProps) => {
  const { user, signOut } = useAuthStore();
  const navigation = useNavigate();

  const handleSignout = async () => {
    try {
      await signOut();
      navigation("/signin");
    } catch (error) {
      console.error(error);
      toast.error("Lỗi đăng xuất");
    }
  };
  return (
    <div className="flex min-h-dvh bg-background font-sans">
      <aside className="sticky border-r border-slate-200 text-slate-600 top-0 h-dvh w-16 shrink-0 overflow-y-auto  bg-white px-2 py-4 md:w-56 md:px-3">
        <Link
          to="/"
          aria-label="Grestate - Trang chủ"
          className="mb-4 flex h-12 items-center justify-center gap-2 md:justify-start md:px-2"
        >
          <img
            src="/Grestate_Logo_Vector.svg"
            alt=""
            className="w-30"
          />
          <span className="hidden text-xs  md:inline">Quản trị</span>
        </Link>
        <nav aria-label="Điều hướng quản trị" className="space-y-5">
          {navigationGroups.map((group) => (
            <div key={group.title}>
              {group.title && (
                <h2 className="mb-2 border-t pt-3 text-[13px] font-semibold uppercase tracking-wide text-slate-400 md:border-0 md:px-3 md:pt-0">
                  <span className="text-sm sr-only md:not-sr-only">
                    {group.title}
                  </span>
                </h2>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => (
                  <li key={item.link}>
                    <NavLink
                      to={item.link}
                      title={item.title}
                      aria-label={item.title}
                      className={({ isActive }) =>
                        `relative flex min-h-10 items-center justify-center gap-3 rounded-lg px-2 text-sm md:justify-start md:px-3 ${isActive ? "bg-blue-50 font-semibold text-blue-600" : "hover:bg-slate-50 hover:text-blue-600"}`
                      }
                    >
                      <span
                        aria-hidden="true"
                        className="shrink-0 [&_svg]:size-5"
                      >
                        {item.icon}
                      </span>
                      <span className="hidden flex-1 md:inline">
                        {item.title}
                      </span>
                      {item.badge && (
                        <span className="absolute right-0 top-0 md:static md:[&>span]:static">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col bg-[#dedede]">
        <header className="flex justify-between items-center w-full min-h-20 bg-white  border border-slate-200 p-6">
          <h1 className="text-sm font-semibold">
            <span className="text-[#aaa]">Quản trị / </span>
            {title}
          </h1>
          <div className="flex items-center gap-3">
            {user && <Notification key={user.maNguoiDung} />}
            <h2 className="text-sm font-semibold">{user?.hoTen}</h2>
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Avatar>
                  {user?.anhDaiDienUrl ? (
                    <AvatarImage src={user.anhDaiDienUrl} />
                  ) : (
                    <AvatarImage src="/user.png" />
                  )}
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuGroup>
                  <DropdownMenuLabel>{user?.hoTen}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <Link to="/admin/profile" className="flex gap-2">
                      <Settings /> Cài đặt tài khoản
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    className="text-destructive"
                    onClick={handleSignout}
                  >
                    <LogOut /> Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="flex flex-1 flex-col">{children}</div>
      </main>
    </div>
  );
};

export default AdminLayout;
