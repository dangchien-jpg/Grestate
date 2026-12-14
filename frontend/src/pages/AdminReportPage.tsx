import PostReportList from "@/components/admin/post-report/post-report-list";
import AdminLayout from "@/components/admin/admin-layout";

const AdminReportPage = () => {
  return (
    <AdminLayout title="Trang danh sách tin đăng bị báo cáo">
      <div className="flex flex-1 flex-col bg-[#dedede] p-3 sm:p-4">
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
          <PostReportList />
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminReportPage;
