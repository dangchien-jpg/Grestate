import { Link } from "react-router";
import { Building2, ChevronRight, Crown, Gift, Layers, ListChecks, Star } from "lucide-react";
import ManagementLayout from "@/components/layout/management-layout";
import { dashboardUserService as service } from "@/services/dashboardUserService";
import { useAuthStore } from "@/stores/authStore";
import { paymentService } from "@/services/paymentService";
import DashboardData from "./dashboard-data";
import PaymentHistory from "./payment-history";

function ListingOverview() {
  return (
    <section className="flex flex-col items-start rounded-sm bg-[#eeeeee] p-4 text-slate-950">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <ListChecks className="size-5" aria-hidden="true" />
        Tin đăng
      </h2>
      <DashboardData load={service.getPostStatistics}>
        {({ visible }) => (
          <div className="my-4">
            <p className="text-2xl font-bold">{visible} tin</p>
            <p className="text-sm">Đang hiển thị</p>
          </div>
        )}
      </DashboardData>
      <Link
        to="/me/create-post"
        className="inline-flex items-center gap-1 text-sm underline underline-offset-2 hover:text-primary"
      >
        Đăng tin <ChevronRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  );
}

function ListingPackages() {
  return (
    <section className="flex flex-col @container gap-4 rounded-sm border border-slate-200 bg-white p-4 text-slate-950">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <Layers aria-hidden="true" className="size-5" />
        Gói đăng tin
      </h2>
      <DashboardData load={paymentService.getPostPackages}>
        {(plans) => plans.length ? (
          <div className="grid gap-3 pt-1 @min-[23rem]:grid-cols-2">
            {plans.map((plan) => {
              const vip = plan.maGoi === "VIP";
              const Icon = vip ? Crown : Building2;
              return (
                <article
                  key={plan.maGoiTinDang}
                  className={`relative flex flex-col gap-2 rounded-xl border bg-linear-to-br p-3 shadow-sm ${
                    vip
                      ? "border-amber-300 from-white to-orange-50"
                      : "border-blue-300 from-blue-50/50 to-blue-100/70"
                  }`}
                >
                  {vip ? (
                    <>
                      <span className="absolute -top-2.5 right-3 flex items-center gap-1 rounded-t-full rounded-br-full bg-linear-to-r from-amber-500 to-orange-500 px-2 py-0.5 text-[11px] font-bold text-white">
                        <Star aria-hidden className="size-3 fill-current" />
                        Nổi bật
                      </span>
                      <Crown aria-hidden className="absolute right-3 bottom-2 size-14 -rotate-6 text-amber-500/10" />
                    </>
                  ) : (
                    <svg aria-hidden viewBox="0 0 120 48" className="absolute right-0 bottom-0 w-1/3 rounded-br-xl fill-blue-500/10">
                      <path d="M0 48C52 48 65 4 120 0V48Z" />
                    </svg>
                  )}
                  <h3 className="flex items-center gap-2 font-bold">
                    <span className={`grid size-8 place-items-center rounded-lg ${vip ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-primary"}`}>
                      <Icon aria-hidden className="size-5" />
                    </span>
                    {plan.tenGoi}
                  </h3>
                  <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm text-slate-600">
                    <strong className={vip ? "text-lg text-amber-600" : "text-lg text-primary"}>
                      {plan.gia.toLocaleString("vi-VN")} ₫
                    </strong>
                    / {plan.soNgay} ngày
                  </p>
                  <p className="relative text-sm text-slate-700">
                    {vip ? "Gắn nhãn VIP và ưu tiên hiển thị" : "Hiển thị theo thời gian đăng"}
                  </p>
                </article>
              );
            })}
          </div>
        ) : <p className="text-sm text-slate-600">Hiện chưa có gói đăng tin khả dụng.</p>}
      </DashboardData>
      <Link to="/me/create-post" className="mt-auto inline-flex items-center gap-1 self-start text-sm underline underline-offset-4 hover:text-primary">
        Đăng tin ngay <ChevronRight aria-hidden="true" className="size-4" />
      </Link>
    </section>
  );
}

export default function UserDashboard() {
  const userId = useAuthStore((state) => state.user?.maNguoiDung);
  return (
    <ManagementLayout title="Tổng quan">
      {userId && (
        <div key={userId} className="user-dashboard flex flex-1 flex-col">
          <div className="space-y-2  bg-white sm:p-6">
            <h1 className="text-xl font-bold">Tổng quan tài khoản</h1>
            <div className="grid items-stretch gap-4 md:grid-cols-2">
              <ListingOverview />
              <DashboardData load={service.getPaymentStatistics}>
                {({ soLuotConLai, tongLuotMienPhi, coTheSuDung }) => soLuotConLai > 0 ? (
                  <section className="relative isolate flex flex-col items-start gap-2 overflow-hidden rounded-sm border border-amber-200 bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 p-4">
                    <Gift
                      aria-hidden="true"
                      className="absolute -right-5 -bottom-5 -z-10 size-36 rotate-12 text-amber-500/15"
                    />
                    <h2 className="flex items-center gap-2 text-base font-semibold">
                      <Gift
                        aria-hidden="true"
                        className="size-6 shrink-0 text-orange-600"
                      />
                      Ưu đãi cho người mới
                    </h2>
                    <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-200">
                      Gói Thường
                    </span>
                    <p className="flex flex-wrap items-baseline gap-x-2 text-sm ">
                      <strong className="text-3xl font-bold tabular-nums ">
                        {soLuotConLai}/{tongLuotMienPhi}
                      </strong>
                      lượt miễn phí còn lại
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
                      <Link
                        to="/me/create-post"
                        className="inline-flex items-center gap-1 text-sm  underline underline-offset-4 "
                      >
                        Đăng tin ngay{" "}
                        <ChevronRight aria-hidden="true" className="size-4" />
                      </Link>
                      {!coTheSuDung && (
                        <Link
                          to="/me/profile"
                          className="text-sm  underline underline-offset-2"
                        >
                          Xác minh email để nhận ưu đãi
                        </Link>
                      )}
                    </div>
                  </section>
                ) : <ListingPackages />}
              </DashboardData>
            </div>
          </div>
          <PaymentHistory />
        </div>
      )}
    </ManagementLayout>
  );
}
