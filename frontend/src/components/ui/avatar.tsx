import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cn } from "cn";

function Avatar({
  className,
  size = "default",
  ...props
}: AvatarPrimitive.Root.Props & {
  size?: "default" | "sm" | "lg";
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      className={cn(
        "group/avatar relative flex size-8 cursor-pointer shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 dark:after:mix-blend-lighten",
        className,
      )}
      {...props}
    />
  );
}

function AvatarImage({ className, ...props }: AvatarPrimitive.Image.Props) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn(
        "aspect-square size-full rounded-full object-cover",
        className,
      )}
      {...props}
    />
  );
}

function UserAvatar({ user, className, badgeTop = false }: {
  user?: { anhDaiDienUrl?: string | null; isProfessionalBroker?: boolean } | null;
  className?: string;
  badgeTop?: boolean;
}) {
  return (
    <Avatar className={className}>
      <img
        src={user?.anhDaiDienUrl || "/user.png"}
        alt=""
        className="size-full rounded-full object-cover"
        onError={({ currentTarget }) => {
          if (currentTarget.getAttribute("src") !== "/user.png") currentTarget.src = "/user.png";
        }}
      />
      {user?.isProfessionalBroker && (
        <img
          src="/huy-hieu-vip.svg"
          alt="Môi giới chuyên nghiệp"
          title="Môi giới chuyên nghiệp"
          className={cn(
            "pointer-events-none absolute -right-[8%] z-10 size-[46%] max-h-9 max-w-9 object-contain",
            badgeTop ? "top-0 right-0" : "-bottom-[8%]",
          )}
        />
      )}
    </Avatar>
  );
}

export {
  UserAvatar,
  Avatar,
  AvatarImage,
};
