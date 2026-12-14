import AdminLayout from "@/components/admin/admin-layout";
import ManagerPackages from "@/components/admin/manager-packages/manager-packages";

const AdminPackagesPage = () => (
  <AdminLayout title="Quản lý gói đăng tin">
    <ManagerPackages />
  </AdminLayout>
);

export default AdminPackagesPage;
