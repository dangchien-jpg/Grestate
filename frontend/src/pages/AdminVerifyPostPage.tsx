import { useParams } from "react-router";
import AdminLayout from "@/components/admin/admin-layout";
import VerificationQueue from "@/components/admin/verification/verification-queue";
import VerificationReview from "@/components/admin/verification/verification-review";

export default function AdminVerifyPostPage() {
  const { maYeuCau } = useParams();
  return (
    <AdminLayout
      title={maYeuCau ? "Xét duyệt hồ sơ xác thực" : "Xác thực tin đăng"}
    >
      <div className="flex flex-1 flex-col bg-[#dedede] p-3 sm:p-4 lg:p-4">
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
          {maYeuCau ? (
            <VerificationReview key={maYeuCau} id={Number(maYeuCau)} />
          ) : (
            <VerificationQueue />
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
