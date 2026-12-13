import VipBadge from "@/components/property/vip-badge";
import VerifiedBadge from "@/components/verify-post/verified-badge";
import { Bath, BedDouble, Clock3, LandPlot, MapPin } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "react-router";
import FavoriteButton from "@/components/favorite-post/favorite-button";
import { getPostUrl } from "@/lib/post-url";
import { formatPrice } from "@/lib/format-price";
import type { TinDangDanhSach } from "@/types/post";
import SafeImage from "./safe-image";
import { formatDate, numberFormat } from "../../types/format";

export default function PropertyCard({
  property,
  compact = false,
  featured = false,
}: {
  property: TinDangDanhSach;
  compact?: boolean;
  featured?: boolean;
}) {
  const unitPrice = property.giaNiemYet / property.dienTich;
  return (
    <Card className="group relative overflow-visible min-w-0 w-full gap-0 rounded-sm py-0 shadow-md transition-shadow hover:shadow-lg">
      <Link
        className={
          compact
            ? "grid grid-cols-[35%_minmax(0,1fr)]"
            : "grid grid-cols-[32%_minmax(0,1fr)] gap-x-3 gap-y-2 p-3 sm:block sm:p-0"
        }
        to={getPostUrl(property)}
      >
        <div
          className={
            compact
              ? "relative rounded-l-sm"
              : `relative row-start-2 aspect-[4/3] self-start rounded-sm sm:rounded-b-none ${featured ? "sm:aspect-video" : "sm:aspect-[2.6]"}`
          }
        >
          <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
            <SafeImage
              src={property.anhDaiDienUrl ?? ""}
              alt={property.tieuDe}
              className="transition-transform duration-500 motion-safe:group-hover:scale-105"
            />
          </div>
          {property.goiTinDang?.maGoi === "VIP" && <VipBadge />}
        </div>
        <CardContent
          className={
            !compact
              ? `contents sm:flex sm:flex-col sm:gap-3 ${featured ? "sm:p-4" : "sm:p-3"}`
              : featured
                ? "space-y-3.5 p-4 sm:space-y-0 sm:flex sm:flex-col sm:gap-3"
                : "space-y-2 p-3 sm:space-y-0 sm:flex sm:flex-col sm:gap-3"
          }
        >
          <h3
            title={property.tieuDe}
            className={`col-span-2 row-start-1 line-clamp-2 wrap-break-word text-sm font-bold tracking-tight transition-colors ${featured ? "leading-6" : "leading-5"}`}
          >
            <VerifiedBadge verified={property.daXacThuc} />
            {property.tieuDe}
          </h3>
          <div
            className={
              !compact
                ? "col-start-2 row-start-2 flex min-w-0 flex-col gap-1 sm:contents"
                : "contents"
            }
          >
            <p className="flex items-center gap-1 text-xs ">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">
                {[
                  property.diaChiChiTiet,
                  property.phuongXa.tenPhuongXa,
                  property.phuongXa.tinhThanh.tenTinhThanh,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </p>
            <div
              className={
                compact
                  ? "flex flex-wrap gap-3 text-xs"
                  : "hidden flex-wrap gap-3 text-xs sm:flex"
              }
            >
              <span className="flex items-center gap-1">
                <LandPlot className="size-3.5" />
                {numberFormat.format(property.dienTich)} m²
              </span>
              {property.soPhongNgu != null && (
                <span className="flex items-center gap-1">
                  <BedDouble className="size-3.5" />
                  {property.soPhongNgu} PN
                </span>
              )}
              {property.soPhongTam != null && (
                <span className="flex items-center gap-1">
                  <Bath className="size-3.5" />
                  {property.soPhongTam} WC
                </span>
              )}
            </div>
            <div className="contents sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
              <div className="-order-1 flex flex-wrap items-baseline gap-x-2">
                <span className="text-base font-bold text-red-600">
                  {formatPrice(property.giaNiemYet)}
                  {!compact && (
                    <span className="sm:hidden">
                      {" "}
                      · {numberFormat.format(property.dienTich)} m²
                    </span>
                  )}
                </span>
                {Number.isFinite(unitPrice) && unitPrice > 0 && (
                  <span className="text-xs text-red-600">
                    {""}~{""}
                    {unitPrice < 1e6
                      ? `${numberFormat.format(Math.round(unitPrice))} đ`
                      : formatPrice(unitPrice)}
                    /m²
                  </span>
                )}
              </div>
              <span className="flex items-center gap-1 pr-8 sm:pr-0 text-[10px] text-[#666] font-semibold">
                <Clock3 className="size-3" />
                {formatDate(property.ngayDang)}
              </span>
            </div>
          </div>
        </CardContent>
      </Link>
      <FavoriteButton
        post={property}
        className={`absolute right-3 size-8 rounded-sm bg-white/50 shadow-sm hover:bg-white ${compact ? "top-3" : "bottom-2 sm:top-3 sm:bottom-auto"}`}
      />
    </Card>
  );
}
