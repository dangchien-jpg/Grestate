import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { cn } from "@/lib/utils";

export interface SidebarItem {
  icon: ReactNode;
  title: string;
  link: string;
  primary?: boolean;
  badge?: ReactNode;
  /** Match only this URL instead of also matching child routes. */
  end?: boolean;
}

export interface SidebarProps extends ComponentPropsWithoutRef<"aside"> {
  items: SidebarItem[];
  footer?: ReactNode;
  logo?: ReactNode;
  logoLink?: string;
  brandName?: string;
  navigationLabel?: string;
}

export function Sidebar({
  items,
  footer,
  logo,
  logoLink = "/",
  brandName = "Grestate",
  navigationLabel = "Điều hướng chính",
  className,
  ...props
}: SidebarProps) {
  return (
    <aside
      {...props}
      className={cn(
        "sticky top-0 flex h-dvh w-56 px-3 py-4 scrollbar-none shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white font-sans text-[#101314]",
        className,
      )}
    >
      <Link
        to={logoLink}
        aria-label={`${brandName} - Trang chủ`}
        className="flex mb-4 h-12 shrink-0 items-center px-2 "
      >
        {logo ?? (
          <img
            src="/Grestate_Logo_Vector.svg"
            alt=""
            className="h-auto w-30 max-w-full"
          />
        )}
      </Link>

      <nav aria-label={navigationLabel} className="flex-1 pb-6">
        <ul className="space-y-1">
          {items.map((item) => (
            <li
              key={item.link}
              className={
                item.primary ? "border-b border-slate-200 pb-3" : undefined
              }
            >
              <NavLink
                to={item.link}
                end={item.end ?? item.link === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex min-h-10 items-center gap-3 rounded-sm px-3 text-sm ",
                    item.primary
                      ? "justify-center gap-1 bg-primary font-semibold text-white hover:bg-primary/90"
                      : isActive
                        ? "bg-[#eeeeee] font-bold text-[#101314]"
                        : "hover:bg-slate-100",
                  )
                }
              >
                <span aria-hidden="true" className="shrink-0 [&_svg]:size-5">
                  {item.icon}
                </span>
                {item.title}
                {item.badge != null && (
                  <span className="ml-auto min-w-5 rounded-full bg-[#c90000] px-1.5 text-center text-xs font-bold leading-5 text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {footer}
    </aside>
  );
}

export default Sidebar;
