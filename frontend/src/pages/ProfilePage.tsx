import AccountMenu from "@/components/layout/account-menu";
import UserSidebar from "@/components/layout/user-sidebar";
import ProfileForm from "@/components/user/profile-form";
import { useAuthStore } from "@/stores/authStore";

export const ProfilePage = () => {
  const { user } = useAuthStore();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <UserSidebar key={user?.maNguoiDung} />

      <main className="min-w-0 flex-1 bg-[#dedede] ">
        <header className="flex items-center justify-between border-b bg-card px-4 py-4 sm:px-8">
          <div className="flex items-center gap-2 text-sm font-semibold sm:text-sm">
            <p className="text-[#aaa]">Trang quản lý /</p>
            <p>Trang cá nhân</p>
          </div>
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-medium">{user?.hoTen}</h2>
            <AccountMenu />
          </div>
        </header>
        <ProfileForm />
      </main>
    </div>
  );
};
