import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Check, ChevronDown, CircleAlert } from "lucide-react";
import {
  MIN_IMAGES,
  type createPostSchema,
  type PostFormValues,
} from "@/schemas/post-form-schema";

type Section = {
  id: string;
  title: string;
  hint: string;
  fields: (keyof PostFormValues)[];
};

const sections: Section[] = [
  {
    id: "address",
    title: "Địa chỉ bất động sản",
    hint: "Tỉnh thành, phường xã và địa chỉ",
    fields: ["provinceCode", "wardId", "address", "diaChiHanhChinhCu"],
  },
  {
    id: "main",
    title: "Loại hình và pháp lý",
    hint: "Loại bất động sản và giấy tờ",
    fields: ["categoryId", "legalDocumentId", "giayToPhapLyKhac"],
  },
  {
    id: "price",
    title: "Giá và diện tích",
    hint: "Giá bán và diện tích sử dụng",
    fields: ["price", "area"],
  },
  {
    id: "details",
    title: "Đặc điểm bất động sản",
    hint: "Thông tin bổ sung · Tùy chọn",
    fields: [
      "matTien",
      "matDuong",
      "houseDirection",
      "huongBanCong",
      "bedrooms",
      "bathrooms",
      "floors",
      "noiThat",
    ],
  },
  {
    id: "content",
    title: "Thông tin cơ bản",
    hint: "Tiêu đề và mô tả tin đăng",
    fields: ["title", "description"],
  },
  {
    id: "contact",
    title: "Thông tin liên hệ",
    hint: "Họ tên và số điện thoại",
    fields: ["nguoiLienHe", "soDienThoaiLienHe"],
  },
  {
    id: "media",
    title: "Hình ảnh và video",
    hint: `Tối thiểu ${MIN_IMAGES} ảnh · Video tùy chọn`,
    fields: ["images"],
  },
];

interface Props {
  schema: ReturnType<typeof createPostSchema>;
  selectingPlan: boolean;
  hasDetails: boolean;
  mediaError: string;
  free: boolean;
  hasPlan: boolean;
  onNavigate: (id: string) => void;
}

export default function PostProgressSidebar({
  schema,
  selectingPlan,
  hasDetails,
  mediaError,
  free,
  hasPlan,
  onNavigate,
}: Props) {
  const {
    control,
    getValues,
    formState: { errors, isSubmitting, touchedFields, isSubmitted },
  } = useFormContext<PostFormValues>();
  useWatch({ control });
  const values = getValues();
  const result = schema.safeParse(values);
  const invalid = new Set(
    result.error?.issues.map((issue) => issue.path[0]) ?? [],
  );
  const [expanded, setExpanded] = useState(false);
  const [visible, setVisible] = useState("address");

  useEffect(() => {
    if (selectingPlan) return;
    const update = () => {
      let id = "address";
      for (const section of sections) {
        const node = document.getElementById("post-" + section.id);
        if (node && node.getBoundingClientRect().top <= 150) id = section.id;
      }
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2
      )
        id = "media";
      setVisible(id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [selectingPlan, hasDetails]);

  const items = sections
    .filter((s) => s.id !== "details" || hasDetails)
    .map((section) => {
      const { fields, id } = section;
      const error =
        Boolean(id === "media" && mediaError) ||
        fields.some(
          (field) =>
            errors[field] ||
            (invalid.has(field) && (isSubmitted || touchedFields[field])),
        );
      const optional = id === "details";
      const done =
        !error &&
        !fields.some((field) => invalid.has(field)) &&
        (!optional || fields.some((field) => !!values[field]));
      return { ...section, error, done, optional };
    });
  const required = items.filter((item) => !item.optional);
  const completed = required.filter((item) => item.done).length;
  const steps = [
    ...items,
    {
      id: "plan",
      title: "Chọn gói đăng tin",
      hint: "Chọn thời hạn hiển thị",
      done: selectingPlan && hasPlan,
      error: false,
    },
    {
      id: "payment",
      title: free && selectingPlan ? "Xác nhận đăng tin" : "Thanh toán",
      hint:
        free && selectingPlan ? "Sử dụng lượt miễn phí" : "Hoàn tất đăng tin",
      done: false,
      error: !!errors.root?.server && selectingPlan,
    },
  ];
  const active = selectingPlan ? (hasPlan ? "payment" : "plan") : visible;
  const summary = selectingPlan
    ? "Gói tin và thanh toán"
    : `${completed}/${required.length} mục bắt buộc`;

  return (
    <aside
      aria-label="Tiến trình đăng tin"
      className="sticky top-2 z-20 min-w-0 self-start rounded-lg border border-slate-200 bg-white shadow-sm lg:top-5 lg:z-auto"
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls="post-steps"
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center justify-between gap-2 p-3 text-sm lg:hidden"
      >
        <strong>{steps.find((item) => item.id === active)?.title}</strong>
        <span className="flex items-center gap-1 text-xs text-primary">
          {summary}
          <ChevronDown className={expanded ? "size-4 rotate-180" : "size-4"} />
        </span>
      </button>
      <nav
        id="post-steps"
        className={`${expanded ? "block" : "hidden"} max-h-[65dvh] overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden overscroll-contain px-4 pb-2 lg:block lg:max-h-[calc(100dvh-2.5rem)]`}
      >
        <div className="hidden border-b py-4 lg:block">
          <h2 className="font-bold">Tiến trình đăng tin</h2>
          <p className="mt-1 text-xs text-slate-500">{summary}</p>
        </div>
        <ol className="divide-y divide-slate-100 ">
          {steps.map(({ id, title, hint, done, error }, index) => {
            const current = id === active;
            return (
              <li key={id}>
                {(index === 0 || id === "plan") && (
                  <p className="pt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {index === 0
                      ? "Thông tin bất động sản"
                      : "Gói tin và thanh toán"}
                  </p>
                )}
                <button
                  type="button"
                  disabled={isSubmitting}
                  aria-current={current ? "step" : undefined}
                  onClick={() => {
                    setExpanded(false);
                    onNavigate(id);
                  }}
                  className="flex w-full items-start gap-3 rounded-md py-3 text-left hover:bg-slate-50 disabled:opacity-60"
                >
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full border text-xs font-semibold ${error ? "border-red-200 bg-red-50 text-red-600" : done ? "border-emerald-500 bg-emerald-500 text-white" : current ? "border-blue-600 bg-blue-50 text-blue-600" : "border-slate-300 text-slate-500"}`}
                  >
                    {error ? (
                      <CircleAlert className="size-4" />
                    ) : done ? (
                      <Check className="size-4" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span>
                    <span
                      className={`block text-sm font-semibold ${error ? "text-red-600" : current ? "text-primary" : done ? "text-slate-400 line-through" : "text-slate-600"}`}
                    >
                      {done && <span className="sr-only">Đã hoàn thành </span>}
                      {title}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {error ? "Cần kiểm tra lại" : hint}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </aside>
  );
}
