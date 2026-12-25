import api from "@/lib/axios";
import { isAxiosError } from "axios";

export type DashboardDateRange = { startDate: string; endDate: string };
export type DashboardOverview = {
  publishedPosts: number;
  pendingPosts: number;
  overduePendingPosts: number;
  pendingReports: number;
  newUsers: number;
};
export type DashboardTrend = { date: string; count: number };
export type DashboardStatus = { status: string; count: number };
export type DashboardLocation = {
  maTinhThanh: string;
  tenTinhThanh: string;
  count: number;
};
type DateMetadata = DashboardDateRange & { timeZone: string };

export function dashboardError(error: unknown) {
  return isAxiosError(error) &&
    typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : "Không thể tải dashboard. Vui lòng thử lại.";
}

type QueueKind = "post" | "verification" | "report" | "broker";
type Snapshot = {
  pendingPosts:number; pendingChecks:number; pendingReports:number; live:number; activeUsers:number; updatedAt:string;
  pendingBrokers: number;
  oldest: Partial<Record<QueueKind,string>>;
  queue: {kind:QueueKind; id:number; postId?:number; title:string; at:string; dienTich?:string; soPhongNgu?:number|null; giaNiemYet?:string}[];
};
export type PeriodStats = {users:number; previousPosts:number; previousUsers:number; reviewed:number; approvalRate:number|null; approved:number; previousApproved:number; previousApprovalRate:number|null};

export const dashboardService = {
  current: async (signal: AbortSignal) => {
    const [queue, activity] = await Promise.all([
      api.get<Snapshot>("/admin/dashboard/queue",{signal}),
      api.get<{data:{at:string;text:string}[]}>("/admin/dashboard/activity",{signal}),
    ]);
    const snapshot = queue.data;
    if (!Number.isSafeInteger(snapshot.activeUsers) || snapshot.activeUsers < 0) {
      const { data } = await api.get<{ total: number }>("/admin/users/active", { signal });
      if (!Number.isSafeInteger(data.total) || data.total < 0) {
        throw new Error("Invalid active user count");
      }
      return { snapshot: { ...snapshot, activeUsers: data.total }, activity: activity.data.data };
    }
    return { snapshot, activity: activity.data.data };
  },
  period: async (params: DashboardDateRange, signal: AbortSignal) =>
    (await api.get<PeriodStats>("/admin/dashboard/period",{params,signal})).data,
  reasons: async (params: DashboardDateRange, signal: AbortSignal) =>
    (await api.get<{data:{reason:string;count:number}[]}>("/admin/dashboard/rejections",{params,signal})).data.data,
  overview: async (params: DashboardDateRange, signal?: AbortSignal) =>
    (
      await api.get<DateMetadata & { overview: DashboardOverview }>(
        "/admin/dashboard/overview",
        { params, signal },
      )
    ).data,
  postTrend: async (params: DashboardDateRange, signal?: AbortSignal) =>
    (
      await api.get<DateMetadata & { data: DashboardTrend[] }>(
        "/admin/dashboard/post-trend",
        { params, signal },
      )
    ).data,
  postStatuses: async (signal?: AbortSignal, params?: DashboardDateRange) =>
    (
      await api.get<{ data: DashboardStatus[]; total: number }>(
        "/admin/dashboard/post-statuses",
        { signal, params },
      )
    ).data,
  topLocations: async (signal?: AbortSignal, params?: DashboardDateRange) =>
    (
      await api.get<{ data: DashboardLocation[] }>(
        "/admin/dashboard/top-locations",
        { signal, params },
      )
    ).data,

};

