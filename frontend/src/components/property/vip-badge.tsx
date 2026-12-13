export default function VipBadge() {
  return (
    <span className="pointer-events-none absolute -left-1.5 top-2 z-10 rounded-tl-[4px] rounded-r bg-linear-to-r from-amber-500 to-orange-500 px-4 py-1 text-xs font-bold leading-none text-white shadow-sm after:absolute after:top-full after:left-0 after:border-t-[6px] after:border-l-[6px] after:border-t-orange-700 after:border-l-transparent">
      VIP
    </span>
  );
}
