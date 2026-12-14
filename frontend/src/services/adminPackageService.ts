import api from "@/lib/axios";
import type { PostPackage } from "./paymentService";

export type AdminPackage = PostPackage & { dangHoatDong: boolean };
type PackageInput = Omit<AdminPackage, "maGoiTinDang">;
type Result = { message: string; package: AdminPackage };
const path = "/admin/packages";

export const adminPackageService = {
  fetchPackages: async (signal: AbortSignal) =>
    (await api.get<{ packages: AdminPackage[] }>(path, { signal })).data
      .packages,
  createPackage: async (data: PackageInput) =>
    (await api.post<Result>(path, data)).data,
  updatePackage: async (
    id: number,
    data: Partial<Omit<PackageInput, "maGoi">>,
  ) => (await api.put<Result>(path + "/" + id, data)).data,
  deletePackage: async (id: number) =>
    (await api.delete<{ message: string }>(path + "/" + id)).data,
};
