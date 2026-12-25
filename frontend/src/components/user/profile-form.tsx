import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/avatar";
import { useUserStore } from "@/stores/userStore";
import { useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import AvatarUploader from "@/components/user/avatar-uploader";

type ProfileFormData = {
  fullName: string;
  email: string;
  phoneNumber: string;
  linkZalo: string;
};

type EditableField = {
  key: keyof ProfileFormData;
  label: string;
  type?: string;
};

const PERSONAL_FIELDS: EditableField[] = [
  { key: "fullName", label: "Họ và tên" },
  { key: "email", label: "Email", type: "email" },
  { key: "phoneNumber", label: "Số điện thoại" },
  { key: "linkZalo", label: "Link Zalo" },
];

const ProfileForm = ({ personal = false }: { personal?: boolean }) => {
  const { user } = useAuthStore();
  const { updateProfile } = useUserStore();
  const [formData, setFormData] = useState({
    fullName: user?.hoTen || "",
    email: user?.email || "",
    phoneNumber: user?.soDienThoai || "",
    linkZalo: user?.duongDanZalo || "",
  });

  const isChanged =
    JSON.stringify(formData) !==
    JSON.stringify({
      fullName: user?.hoTen || "",
      email: user?.email || "",
      phoneNumber: user?.soDienThoai || "",
      linkZalo: user?.duongDanZalo || "",
    });

  const handleChange = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleSubmit = async () => {
    try {
      await updateProfile(
        formData.fullName,
        formData.email,
        formData.phoneNumber,
        formData.linkZalo,
      );
      toast.success("Cập nhật thành công");
    } catch (error) {
      toast.error("Cập nhật không thành công");
      console.error(error);
    }
  };

  const field = ({ key, label, type }: EditableField) => (
    <div key={key}>
      <Label className="font-semibold" htmlFor={key}>{label}</Label>
      <Input
        id={key}
        type={type || "text"}
        value={formData[key] ?? ""}
        onChange={(e) => handleChange(key, e.target.value)}
        className="mt-2 h-11 rounded-2xl border-slate-300 shadow-sm"
      />
    </div>
  );

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-3xl sm:mt-6 rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:p-8",
        personal && "max-w-none rounded-2xl p-4 shadow-none sm:p-5",
      )}
    >
      <fieldset className="space-y-4 sm:space-y-7 disabled:opacity-70">
        <div className={personal ? "relative mx-auto mt-4 w-fit" : "relative flex flex-wrap items-center gap-3 sm:gap-6"}>
          <UserAvatar user={user} badgeTop className={personal ? "size-28 border border-slate-300 bg-gray-100 shadow-sm sm:size-32" : "size-14 shrink-0 sm:size-24"} />
          <div hidden={personal} className="space-y-2">
            <Label className="text-sm font-bold">Ảnh đại diện</Label>
          </div>
          <AvatarUploader centered={personal} />
        </div>

        {personal ? (
          <>
            {field(PERSONAL_FIELDS[0])}
            <div className="space-y-5 border-t pt-6">
              <h2 className="text-base font-bold">Thông tin liên hệ</h2>
              {field(PERSONAL_FIELDS[2])}
              <div className="grid gap-5 sm:grid-cols-2">
                {field(PERSONAL_FIELDS[1])}
                {field(PERSONAL_FIELDS[3])}
              </div>
            </div>
          </>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">{PERSONAL_FIELDS.map(field)}</div>
        )}
      </fieldset>

      <Button
        onClick={handleSubmit}
        disabled={!isChanged}
        className="mt-4 h-11 w-full gap-2 px-5 text-sm sm:w-auto"
      >
        <Save />
        Lưu thay đổi
      </Button>
    </div>
  );
};

export default ProfileForm;
