import AdminLayout from "@/components/admin/admin-layout";
import PostCensorList from "@/components/admin/post-censor/post-censor-list";

const AdminCensorPage = () => (
  <AdminLayout title="Trang kiểm duyệt tin">
    <div className="flex flex-1 flex-col bg-[#dedede] p-3 sm:p-4">
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
        <PostCensorList />
      </div>
    </div>
  </AdminLayout>
);

export default AdminCensorPage;
