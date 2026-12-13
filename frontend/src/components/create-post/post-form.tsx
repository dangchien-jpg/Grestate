import ContinuePayment from "./continue-payment";
import {
  paymentService,
  type PaymentInfo,
  type PostPackage,
  type PostingBenefits,
} from "@/services/paymentService";
import { ArrowLeft, Crown, Gift, Building2, Star } from "lucide-react";

import GenerateContentForm from "@/components/generate-content/generate-content-form";
import { useEffect, useRef, useState } from "react";
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createPostSchema,
  MIN_IMAGES,
  MAX_IMAGES,
  IMAGE_TYPES,
  type PostFormValues,
} from "../../schemas/post-form-schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { ImagePlus, MapPin, X } from "lucide-react";
import { useCategoryStore } from "@/stores/categoryStore";
import { useLegalDocumentStore } from "@/stores/legalDocumentStore";
import { useLocationStore } from "@/stores/locationStore";
import { Link, useNavigate } from "react-router";
import { isAxiosError } from "axios";
import { usePostStore } from "@/stores/postStore";
import { toast } from "sonner";
import HouseDetailForm from "@/components/create-post/house-detail-form";
import LandDetailForm from "@/components/create-post/land-detail-form";
import { useAuthStore } from "@/stores/authStore";

const VIDEO_TYPES = ["video/mp4", "video/webm"];

const inputClassName =
  "h-12 rounded-full text-sm md:text-sm border border-[#ccc]";

const ImagePreview = ({ file }: { file: File }) => {
  const imageRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (imageRef.current) imageRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <img
      ref={imageRef}
      alt={file.name}
      className="aspect-video w-full object-cover"
    />
  );
};

function VideoPreview({ file }: { file: File }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <video
      ref={ref}
      controls
      playsInline
      preload="metadata"
      aria-label={file.name}
      className="aspect-video w-full bg-black object-contain"
    />
  );
}

const PostForm = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [selectingPlan, setSelectingPlan] = useState(false);
  const stepHeading = useRef<HTMLOListElement>(null);
  const previousStep = useRef(selectingPlan);
  useEffect(() => {
    if (previousStep.current === selectingPlan) return;
    previousStep.current = selectingPlan;
    stepHeading.current?.focus({ preventScroll: true });
    stepHeading.current?.scrollIntoView({ block: "start" });
  }, [selectingPlan]);
  const [payment, setPayment] = useState<PaymentInfo | null>(null);
  const [planId, setPlanId] = useState<number>();
  const [attempt, setAttempt] = useState(0);
  const userId = user?.maNguoiDung;
  const [pricing, setPricing] = useState<{
    userId: number;
    attempt: number;
    packages: PostPackage[];
    benefits?: PostingBenefits;
  }>();
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      paymentService.getPostPackages(signal),
      paymentService.getPostingBenefits(signal),
    ])
      .then(([packages, benefits]) => {
        if (!signal.aborted)
          setPricing({ userId, attempt, packages, benefits });
      })
      .catch(() => {
        if (!signal.aborted) setPricing({ userId, attempt, packages: [] });
      });
    return () => controller.abort();
  }, [userId, attempt]);

  const current =
    pricing?.userId === userId && pricing?.attempt === attempt
      ? pricing
      : undefined;
  const packages = current?.packages ?? [];
  const benefits = current?.benefits;
  const plan =
    packages.find((item) => item.maGoiTinDang === planId) ??
    packages.find((item) => item.maGoi === "THUONG") ??
    packages[0];
  const free = benefits?.coTheSuDung && benefits.maGoiApDung === plan?.maGoi;
  const total = free ? 0 : plan?.gia;
  const money = (amount: number) => amount.toLocaleString("vi-VN") + " ₫";
  const createPost = usePostStore((state) => state.createPost);
  const categories = useCategoryStore((state) => state.categories);
  const fetchCategories = useCategoryStore((state) => state.fetchCategories);
  const legalDocuments = useLegalDocumentStore((state) => state.legalDocuments);
  const fetchLegalDocuments = useLegalDocumentStore(
    (state) => state.fetchLegalDocument,
  );
  const provinces = useLocationStore((state) => state.provinces);
  const fetchProvinces = useLocationStore((state) => state.fetchProvinces);
  const wards = useLocationStore((state) => state.wards);
  const fetchWardsByProvince = useLocationStore(
    (state) => state.fetchWardsByProvince,
  );

  const [showPriceSuggestions, setShowPriceSuggestions] = useState(false);
  const [priceInput, setPriceInput] = useState("");
  const [addressInput, setAddressInput] = useState("");
  const [provinceCode, setProvinceCode] = useState<string | null>(null);
  const [wardId, setWardId] = useState<number | null>(null);
  const [mapAddress, setMapAddress] = useState("");
  const [video, setVideo] = useState<File | null>(null);
  const [mediaError, setMediaError] = useState("");

  useEffect(() => {
    fetchCategories().catch((err) => {
      console.error("fetchCategories", err);
    });

    fetchLegalDocuments().catch((err) => {
      console.error("fetchLegalDocuments", err);
    });

    fetchProvinces().catch((err) => {
      console.error("fetchProvinces", err);
    });
  }, [fetchCategories, fetchLegalDocuments, fetchProvinces]);

  useEffect(() => {
    if (!provinceCode) {
      return;
    }

    fetchWardsByProvince(provinceCode).catch((err) => {
      console.error("fetchWardsByProvince", err);
    });
  }, [provinceCode, fetchWardsByProvince]);

  const parsePriceInput = (input: string): number | null => {
    const text = input
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/đ/g, "d")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");
    const match = text.match(
      /^(\d[\d.,]*)\s*(trieu|tr|ty|ti|nghin|ngan|k|vnd|d|dong)?$/,
    );
    if (!match) return null;
    const numericText = match[1];
    const normalizedNumber = numericText.includes(",")
      ? numericText.replace(/\./g, "").replace(",", ".")
      : /^\d{1,3}(\.\d{3})+$/.test(numericText)
        ? numericText.replace(/\./g, "")
        : numericText;
    const multiplier: Record<string, number> = {
      trieu: 1_000_000,
      tr: 1_000_000,
      ty: 1_000_000_000,
      ti: 1_000_000_000,
      nghin: 1_000,
      ngan: 1_000,
      k: 1_000,
    };
    const amount = Number(normalizedNumber) * (multiplier[match[2]] ?? 1);
    return Number.isFinite(amount) &&
      amount >= 0 &&
      amount <= Number.MAX_SAFE_INTEGER
      ? amount
      : null;
  };

  const methods = useForm<PostFormValues>({
    resolver: zodResolver(createPostSchema(categories)),
    defaultValues: {
      images: [],
      title: "",
      description: "",
      categoryId: null,
      legalDocumentId: null,
      provinceCode: "",
      wardId: null,
      address: "",
      price: "",
      area: "",
      nguoiLienHe: user?.hoTen ?? "",
      soDienThoaiLienHe: user?.soDienThoai ?? "",
      matTien: "",
      matDuong: "",
      houseDirection: "",
      huongBanCong: "",
      bedrooms: "",
      bathrooms: "",
      floors: "",
      noiThat: "",
    },
  });

  const {
    register,
    control,
    handleSubmit,
    setValue,
    unregister,
    setError,
    formState: { errors, isSubmitted, isSubmitting },
  } = methods;

  const categoryId = useWatch({ control, name: "categoryId" });

  const selectedCategory = categories.find(
    (category) => category.maLoaiBatDongSan === categoryId,
  );

  const propertyGroup = selectedCategory?.nhomBatDongSan;
  useEffect(() => {
    if (propertyGroup !== "NHA") {
      unregister([
        "bedrooms",
        "bathrooms",
        "floors",
        "huongBanCong",
        "noiThat",
      ]);
    }
  }, [propertyGroup, unregister]);

  const onSubmit = async (values: PostFormValues, confirmedCode?: string) => {
    if (!selectingPlan) {
      setSelectingPlan(true);
      return;
    }
    if (!plan) return;
    try {
      let maThanhToan = confirmedCode;
      if (!free && !maThanhToan) {
        const quote = await paymentService.getPaymentInfo(plan.maGoiTinDang);
        if (quote.order.soTienThanhToan !== plan.gia) {
          setAttempt(n => n + 1);
          toast.error("Giá gói vừa thay đổi. Vui lòng kiểm tra lại.");
          return;
        }
        if (!quote.order.paid) {
          setPayment(quote);
          return;
        }
        maThanhToan = quote.order.maThanhToan;
      }
      const { images, ...fields } = values;
      const formData = new FormData();
      formData.append(
        "data",
        JSON.stringify({ ...fields, maThanhToan, maGoiTinDang: plan.maGoiTinDang }),
      );
      images.forEach((file) => formData.append("images", file));
      if (video) formData.append("video", video);
      if (maThanhToan) toast.info("Đã nhận thanh toán. Đang tải tệp và gửi tin…");
      await createPost(formData);
      toast.success("Đăng tin thành công. Tin đang chờ kiểm duyệt.");
      navigate(`/me/manager-post`);
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409)
        setAttempt((n) => n + 1);
      const body = isAxiosError(error) ? error.response?.data : null;
      if (body?.errors && typeof body.errors === "object") {
        setSelectingPlan(false);
        for (const [field, message] of Object.entries(body.errors)) {
          if (field in values && typeof message === "string") {
            setError(field as keyof PostFormValues, {
              type: "server",
              message,
            });
          }
        }
      }
      setError("root.server", {
        message: body?.message ?? "Không thể đăng tin. Vui lòng thử lại.",
      });
    }
  };

  const filteredWards = wards.filter(
    (ward) => ward.maTinhThanh === provinceCode,
  );
  const fullAddress = addressInput.trim()
    ? [
        addressInput.trim(),
        filteredWards.find((ward) => ward.maPhuongXa === wardId)?.tenPhuongXa,
        provinces.find((province) => province.maTinhThanh === provinceCode)
          ?.tenTinhThanh,
        "Việt Nam",
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setMapAddress(fullAddress), 700);
    return () => window.clearTimeout(timeoutId);
  }, [fullAddress]);

  const mapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapAddress)}&output=embed&hl=vi&z=17&iwloc=A`;

  return (
    <>
      {payment && (
        <ContinuePayment
          info={payment}
          onClose={() => setPayment(null)}
          onPaid={() => {
            const code = payment.order.maThanhToan;
            setPayment(null);
            void handleSubmit(values => onSubmit(values, code))();
          }}
        />
      )}
      <div className="flex item-center justify-between space-y-2  w-ful bg-white px-8 py-4">
        <div>
          <h3 className="text-xl font-bold sm:text-xl">
            Đăng tin bất động sản
          </h3>
        </div>
        <Link
          to="/"
          className="flex justify-center items-center px-4 py-2 rounded-sm border border-gray-500 text-sm font-bold bg-white hover:bg-gray-100"
        >
          <X className="size-4" />
          Thoát
        </Link>
      </div>
      <div className="mx-auto w-full max-w-4xl space-y-5 px-4 pt-5 pb-8 sm:px-6">
        <ol
          ref={stepHeading}
          tabIndex={-1}
          aria-label="Tiến trình đăng tin"
          className="mx-auto flex max-w-64 scroll-mt-24 items-start justify-center sm:max-w-none text-center text-xs font-semibold outline-none sm:items-center sm:text-sm"
        >
          <li
            aria-current={!selectingPlan ? "step" : undefined}
            className="relative flex w-1/2 flex-col items-center gap-2 text-primary sm:w-auto sm:flex-row sm:gap-3"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm text-white">
              1
            </span>
            Thông tin bất động sản
            <span
              aria-hidden="true"
              className="absolute top-4 left-[calc(50%+1.5rem)] h-0.5 w-[calc(100%-3rem)] overflow-hidden rounded-full bg-slate-200 sm:hidden"
            >
              <span
                className={`block h-full bg-primary motion-safe:transition-all motion-safe:duration-300 ${selectingPlan ? "w-full" : "w-0"}`}
              />
            </span>
          </li>
          <li
            aria-current={selectingPlan ? "step" : undefined}
            className={`flex w-1/2 flex-col items-center gap-2 sm:w-auto sm:flex-row sm:gap-3 ${selectingPlan ? "text-primary" : "text-slate-500"}`}
          >
            <span
              aria-hidden="true"
              className="ml-5 mr-2 hidden h-0.5 w-24 overflow-hidden rounded-full bg-slate-200 sm:block"
            >
              <span
                className={`block h-full bg-primary motion-safe:transition-all motion-safe:duration-300 ${selectingPlan ? "w-full" : "w-0"}`}
              />
            </span>
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-full text-sm transition-colors ${selectingPlan ? "bg-primary text-white" : "bg-slate-100 ring-1 ring-inset ring-slate-300"}`}
            >
              2
            </span>
            Thanh toán
          </li>
        </ol>
        <FormProvider {...methods}>
          <form
            noValidate
            onSubmit={handleSubmit(values => onSubmit(values), () => {
              if (selectingPlan) setSelectingPlan(false);
            })}
            className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
          >
            <div hidden={selectingPlan} className="space-y-6">
              <fieldset
                disabled={isSubmitting}
                className="space-y-5 border-t border-gray-300 pt-6"
              >
                <legend className="pr-3 text-lg font-bold ">
                  Địa chỉ bất động sản
                </legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" htmlFor="provinceCode">
                      Tỉnh / Thành phố <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="provinceCode"
                      control={control}
                      render={({ field }) => (
                        <SearchableSelect
                          className={inputClassName}
                          id="provinceCode"
                          name={field.name}
                          value={field.value || null}
                          options={provinces.map((province) => ({
                            value: province.maTinhThanh,
                            label: province.tenTinhThanh,
                          }))}
                          placeholder="Chọn tỉnh / thành phố"
                          searchLabel="Tìm tỉnh / thành phố"
                          emptyMessage="Chưa có danh sách tỉnh / thành phố."
                          triggerRef={field.ref}
                          onBlur={field.onBlur}
                          invalid={!!errors.provinceCode}
                          describedBy={
                            errors.provinceCode
                              ? "provinceCode-error"
                              : undefined
                          }
                          disabled={isSubmitting}
                          onValueChange={(value) => {
                            field.onChange(value ?? "");
                            setProvinceCode(value);
                            setValue("wardId", null, {
                              shouldValidate: isSubmitted,
                            });
                            setWardId(null);
                          }}
                        />
                      )}
                    />
                    {errors.provinceCode && (
                      <p
                        id="provinceCode-error"
                        role="alert"
                        className="text-destructive text-sm"
                      >
                        {errors.provinceCode.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" htmlFor="wardId">
                      Phường / Xã <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="wardId"
                      control={control}
                      render={({ field }) => (
                        <SearchableSelect
                          className={inputClassName}
                          id="wardId"
                          name={field.name}
                          value={field.value}
                          options={filteredWards.map((ward) => ({
                            value: ward.maPhuongXa,
                            label: ward.tenPhuongXa,
                          }))}
                          placeholder="Chọn phường / xã"
                          searchLabel="Tìm phường / xã"
                          emptyMessage="Chưa có danh sách phường / xã."
                          triggerRef={field.ref}
                          onBlur={field.onBlur}
                          invalid={!!errors.wardId}
                          describedBy={
                            errors.wardId ? "wardId-error" : undefined
                          }
                          onValueChange={(value) => {
                            field.onChange(value);
                            setWardId(value);
                          }}
                          disabled={!provinceCode || isSubmitting}
                        />
                      )}
                    />
                    {errors.wardId && (
                      <p
                        id="wardId-error"
                        role="alert"
                        className="text-destructive text-sm"
                      >
                        {errors.wardId.message}
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-bold" htmlFor="address">
                    Địa chỉ chi tiết <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="address"
                    {...register("address", {
                      onChange: (event) => setAddressInput(event.target.value),
                    })}
                    aria-invalid={!!errors.address}
                    aria-describedby={
                      errors.address ? "address-error" : undefined
                    }
                    required
                    maxLength={255}
                    placeholder="Số nhà, tên đường, khu dân cư..."
                    className={inputClassName}
                  />
                  {errors.address && (
                    <p
                      id="address-error"
                      role="alert"
                      className="text-destructive text-sm"
                    >
                      {errors.address.message}
                    </p>
                  )}
                </div>
                <div className="space-y-3">
                  <h3 className="text-sm font-bold ">Vị trí trên bản đồ</h3>
                  <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    {mapAddress && addressInput.trim() ? (
                      <iframe
                        title="Vị trí bất động sản trên Google Maps"
                        src={mapUrl}
                        className="h-72 w-full border-0 sm:h-80"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        allowFullScreen
                      />
                    ) : (
                      <div className="flex h-72 flex-col items-center justify-center gap-3 px-6 text-center sm:h-80">
                        <MapPin className="size-8 " />
                        <p className="text-sm">
                          Nhập địa chỉ để xem vị trí trên bản đồ.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </fieldset>
              <fieldset
                disabled={isSubmitting}
                className="space-y-5 pt-6 border-t border-gray-300"
              >
                <legend className="pr-3 mb-5 text-lg font-bold ">
                  Thông tin chính
                </legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" htmlFor="categoryId">
                      Loại bất động sản <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="categoryId"
                      control={control}
                      render={({ field }) => (
                        <Select
                          name={field.name}
                          required
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger
                            id="categoryId"
                            ref={field.ref}
                            onBlur={field.onBlur}
                            aria-invalid={!!errors.categoryId}
                            aria-describedby={
                              errors.categoryId ? "categoryId-error" : undefined
                            }
                            className={`${inputClassName} w-full pl-4 shadow-sm`}
                          >
                            <SelectValue placeholder="Chọn loại bất động sản">
                              {
                                categories.find(
                                  (category) =>
                                    category.maLoaiBatDongSan === field.value,
                                )?.tenLoai
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((category) => (
                              <SelectItem
                                key={category.maLoaiBatDongSan}
                                value={category.maLoaiBatDongSan}
                              >
                                {category.tenLoai}
                              </SelectItem>
                            ))}
                            {categories.length === 0 && (
                              <p className="px-3 py-3 text-sm ">
                                Chưa có danh mục bất động sản.
                              </p>
                            )}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.categoryId && (
                      <p
                        id="categoryId-error"
                        role="alert"
                        className="text-destructive text-sm"
                      >
                        {errors.categoryId.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label
                      className="text-sm font-bold"
                      htmlFor="legalDocumentId"
                    >
                      Giấy tờ pháp lý <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="legalDocumentId"
                      control={control}
                      render={({ field }) => (
                        <Select
                          name={field.name}
                          required
                          value={field.value ?? null}
                          onValueChange={(value) =>
                            field.onChange(value ?? null)
                          }
                        >
                          <SelectTrigger
                            id="legalDocumentId"
                            ref={field.ref}
                            onBlur={field.onBlur}
                            aria-invalid={!!errors.legalDocumentId}
                            aria-describedby={
                              errors.legalDocumentId
                                ? "legalDocumentId-error"
                                : undefined
                            }
                            className={`${inputClassName} w-full pl-4 shadow-sm`}
                          >
                            <SelectValue placeholder="Chọn giấy tờ pháp lý">
                              {
                                legalDocuments.find(
                                  (document) =>
                                    document.maGiayTo === field.value,
                                )?.tenGiayTo
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {legalDocuments.map((legalDocument) => (
                              <SelectItem
                                key={legalDocument.maGiayTo}
                                value={legalDocument.maGiayTo}
                              >
                                {legalDocument.tenGiayTo}
                              </SelectItem>
                            ))}
                            {legalDocuments.length === 0 && (
                              <p className="px-3 py-3 text-sm ">
                                Chưa có danh mục giấy tờ pháp lý.
                              </p>
                            )}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    {errors.legalDocumentId && (
                      <p
                        id="legalDocumentId-error"
                        role="alert"
                        className="text-destructive text-sm"
                      >
                        {errors.legalDocumentId.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" htmlFor="price">
                      Khoảng giá (VNĐ) <span className="text-red-500">*</span>
                    </Label>
                    <Controller
                      name="price"
                      control={control}
                      render={({ field }) => {
                        const amount = parsePriceInput(priceInput) ?? 0;
                        const suggestions =
                          amount > 0 && amount < 10000
                            ? [
                                {
                                  value: amount * 1_000_000_000,
                                  unit: 1_000_000_000,
                                  label: "tỷ",
                                },
                                {
                                  value: amount * 10_000_000,
                                  unit: 1_000_000,
                                  label: "triệu",
                                },
                                {
                                  value: amount * 100_000_000,
                                  unit: 1_000_000,
                                  label: "triệu",
                                },
                              ].filter((suggestion) =>
                                Number.isSafeInteger(suggestion.value),
                              )
                            : [];

                        return (
                          <div
                            className="relative"
                            onBlur={(event) => {
                              if (
                                !event.currentTarget.contains(
                                  event.relatedTarget,
                                )
                              ) {
                                setShowPriceSuggestions(false);
                                const parsedPrice = parsePriceInput(priceInput);
                                if (parsedPrice !== null) {
                                  setPriceInput(
                                    parsedPrice.toLocaleString("vi-VN", {
                                      maximumFractionDigits: 9,
                                    }),
                                  );
                                  field.onChange(String(parsedPrice));
                                }
                                field.onBlur();
                              }
                            }}
                          >
                            <input
                              id="price"
                              name={field.name}
                              ref={field.ref}
                              type="text"
                              inputMode="text"
                              autoComplete="off"
                              required
                              value={priceInput}
                              onFocus={() => setShowPriceSuggestions(true)}
                              onChange={(event) => {
                                const text = event.currentTarget.value;
                                setPriceInput(text);
                                const amount = parsePriceInput(text);
                                field.onChange(
                                  amount === null
                                    ? text.trim()
                                    : String(amount),
                                );
                                setShowPriceSuggestions(true);
                              }}
                              onKeyDown={(event) => {
                                if (event.key === "Escape")
                                  setShowPriceSuggestions(false);
                              }}
                              aria-invalid={!!errors.price}
                              aria-describedby={
                                errors.price ? "price-error" : undefined
                              }
                              placeholder="Nhập giá"
                              className={`${inputClassName} w-full bg-transparent px-4 py-3 shadow-sm outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 aria-invalid:border-destructive`}
                            />
                            {showPriceSuggestions && suggestions.length > 0 && (
                              <div
                                role="group"
                                aria-label="Gợi ý giá niêm yết"
                                className="absolute top-full z-20 mt-1 w-full overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                              >
                                {suggestions.map((suggestion) => (
                                  <button
                                    key={suggestion.value}
                                    type="button"
                                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none"
                                    onClick={() => {
                                      setPriceInput(
                                        suggestion.value.toLocaleString(
                                          "vi-VN",
                                          {
                                            maximumFractionDigits: 9,
                                          },
                                        ),
                                      );
                                      field.onChange(String(suggestion.value));
                                      setShowPriceSuggestions(false);
                                    }}
                                  >
                                    <span>
                                      {(
                                        suggestion.value / suggestion.unit
                                      ).toLocaleString("vi-VN")}{" "}
                                      {suggestion.label}
                                    </span>
                                    <span className="text-xs ">
                                      {suggestion.value.toLocaleString("vi-VN")}{" "}
                                      VNĐ
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                    {errors.price && (
                      <p
                        id="price-error"
                        role="alert"
                        className="text-destructive text-sm"
                      >
                        {errors.price.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" htmlFor="area">
                      Diện tích (m²) <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="area"
                      {...register("area")}
                      aria-invalid={!!errors.area}
                      aria-describedby={errors.area ? "area-error" : undefined}
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      placeholder="Nhập diện tích"
                      className={inputClassName}
                    />
                    {errors.area && (
                      <p
                        id="area-error"
                        role="alert"
                        className="text-destructive text-sm"
                      >
                        {errors.area.message}
                      </p>
                    )}
                  </div>
                </div>
              </fieldset>

              <>
                {selectedCategory?.nhomBatDongSan === "NHA" && (
                  <HouseDetailForm />
                )}
                {selectedCategory?.nhomBatDongSan === "DAT" && (
                  <LandDetailForm />
                )}
              </>

              <fieldset
                disabled={isSubmitting}
                className="space-y-5 border-t border-gray-300 pt-6"
              >
                <legend className="pr-3 mb-5 text-lg font-bold ">
                  Thông tin cơ bản
                </legend>
                <GenerateContentForm />
                <div className="space-y-2">
                  <Label className="text-sm font-bold" htmlFor="title">
                    Tiêu đề tin đăng <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="title"
                    {...register("title")}
                    aria-invalid={!!errors.title}
                    aria-describedby={errors.title ? "title-error" : undefined}
                    required
                    maxLength={200}
                    placeholder="Ví dụ: Bán nhà 3 tầng, đường rộng, gần trung tâm"
                    className={inputClassName}
                  />
                  {errors.title && (
                    <p
                      id="title-error"
                      role="alert"
                      className="text-destructive text-sm"
                    >
                      {errors.title.message}
                    </p>
                  )}
                  <p className="text-xs ">Tối đa 200 ký tự.</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-bold" htmlFor="description">
                    Mô tả chi tiết <span className="text-red-500">*</span>
                  </Label>
                  <textarea
                    id="description"
                    {...register("description")}
                    aria-invalid={!!errors.description}
                    aria-describedby={
                      errors.description ? "description-error" : undefined
                    }
                    required
                    rows={6}
                    placeholder="Giới thiệu vị trí, hiện trạng, không gian sống và những điểm nổi bật của bất động sản..."
                    className="w-full resize-y rounded-lg border border-[#ccc] bg-white px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {errors.description && (
                    <p
                      id="description-error"
                      role="alert"
                      className="text-destructive text-sm"
                    >
                      {errors.description.message}
                    </p>
                  )}
                </div>
              </fieldset>

              <fieldset
                disabled={isSubmitting}
                className="space-y-5 border-t border-gray-300 pt-6"
              >
                <legend className="pr-3 text-lg font-bold ">
                  Thông tin liên hệ
                </legend>
                <div className="grid gap-5 sm:grid-cols-2">
                  {(
                    [
                      {
                        name: "nguoiLienHe",
                        label: "Tên liên hệ",
                        type: "text",
                        autoComplete: "name",
                        maxLength: 100,
                        placeholder: "Nhập tên liên hệ",
                      },
                      {
                        name: "soDienThoaiLienHe",
                        label: "Số điện thoại",
                        type: "tel",
                        autoComplete: "tel",
                        maxLength: 15,
                        placeholder: "Nhập số điện thoại",
                      },
                    ] as const
                  ).map(
                    ({
                      name,
                      label,
                      type,
                      autoComplete,
                      maxLength,
                      placeholder,
                    }) => (
                      <div key={name} className="space-y-2">
                        <Label className="text-sm font-bold" htmlFor={name}>
                          {label} <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id={name}
                          {...register(name)}
                          type={type}
                          autoComplete={autoComplete}
                          required
                          maxLength={maxLength}
                          placeholder={placeholder}
                          aria-invalid={!!errors[name]}
                          aria-describedby={
                            errors[name] ? `${name}-error` : undefined
                          }
                          className={inputClassName}
                        />
                        {errors[name] && (
                          <p
                            id={`${name}-error`}
                            role="alert"
                            className="text-destructive text-sm"
                          >
                            {errors[name].message}
                          </p>
                        )}
                      </div>
                    ),
                  )}
                </div>
              </fieldset>

              <fieldset
                disabled={isSubmitting}
                className="space-y-5 border-t border-gray-300 pt-6"
              >
                <legend className="pr-3 text-lg font-bold ">
                  Hình ảnh và video bất động sản
                </legend>
                <Controller
                  name="images"
                  control={control}
                  render={({ field }) => (
                    <div className="space-y-4">
                      <p aria-live="polite" className="text-sm ">
                        {field.value.length}/{MAX_IMAGES} ảnh (tối thiểu{" "}
                        {MIN_IMAGES}) <span className="text-red-500">*</span>
                        <span className="ml-4">
                          {video ? 1 : 0}/1 video (tùy chọn)
                        </span>
                      </p>
                      <div className="grid items-start gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
                        <Label
                          htmlFor="images"
                          className="flex min-h-32 cursor-pointer flex-col items-center justify-center   gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-sm focus-within:ring-2 focus-within:ring-ring"
                        >
                          <ImagePlus className="size-6 text-primary" />
                          <span>Chọn ảnh và video</span>
                          <span className="text-xs ">
                            JPG, PNG, WebP · MP4, WebM
                            <br />
                            Tối đa 10 MB/tệp
                          </span>
                          <input
                            id="images"
                            name={field.name}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            type="file"
                            accept={[...IMAGE_TYPES, ...VIDEO_TYPES].join(",")}
                            multiple
                            className="sr-only"
                            aria-required="true"
                            aria-invalid={!!errors.images || !!mediaError}
                            aria-describedby="images-error"
                            onChange={(event) => {
                              const files = Array.from(
                                event.currentTarget.files ?? [],
                              );
                              event.currentTarget.value = "";
                              if (!files.length) return;
                              const videos = files.filter((file) =>
                                VIDEO_TYPES.includes(file.type),
                              );
                              const images = files.filter((file) =>
                                IMAGE_TYPES.includes(file.type),
                              );
                              if (
                                images.length + videos.length !==
                                files.length
                              ) {
                                setMediaError(
                                  "Chỉ nhận ảnh JPG, PNG, WebP và video MP4, WebM.",
                                );
                                return;
                              }
                              if (
                                files.some(
                                  (file) =>
                                    !file.size || file.size > 10 * 1024 * 1024,
                                )
                              ) {
                                setMediaError(
                                  "Mỗi tệp phải có dữ liệu và không vượt quá 10 MB.",
                                );
                                return;
                              }
                              if (videos.length + Number(Boolean(video)) > 1) {
                                setMediaError(
                                  "Chỉ được chọn 1 video. Hãy xóa video đã chọn nếu muốn thay.",
                                );
                                return;
                              }
                              const uniqueFiles = [...field.value];
                              for (const file of images) {
                                if (
                                  !uniqueFiles.some(
                                    (existing) =>
                                      existing.name === file.name &&
                                      existing.size === file.size &&
                                      existing.lastModified ===
                                        file.lastModified,
                                  )
                                ) {
                                  uniqueFiles.push(file);
                                }
                              }
                              if (uniqueFiles.length > MAX_IMAGES) {
                                setMediaError(
                                  "Tối đa 6 ảnh. Vui lòng chọn lại.",
                                );
                                return;
                              }
                              setMediaError("");
                              if (videos.length) setVideo(videos[0]);
                              if (images.length)
                                setValue("images", uniqueFiles, {
                                  shouldValidate: true,
                                  shouldDirty: true,
                                  shouldTouch: true,
                                });
                            }}
                          />
                        </Label>
                        <div className="grid min-w-0 grid-cols-3 gap-2">
                          {field.value.map((file, index) => (
                            <div
                              key={JSON.stringify([
                                file.name,
                                file.size,
                                file.lastModified,
                              ])}
                              className="relative overflow-hidden rounded-lg border border-slate-200"
                            >
                              <ImagePreview file={file} />
                              <button
                                type="button"
                                aria-label={
                                  "Xóa ảnh " + (index + 1) + ": " + file.name
                                }
                                className="absolute right-2 top-2 rounded-full bg-white p-1.5 shadow hover:bg-slate-100"
                                onClick={() => {
                                  setMediaError("");
                                  setValue(
                                    "images",
                                    field.value.filter(
                                      (_, imageIndex) => imageIndex !== index,
                                    ),
                                    {
                                      shouldValidate: true,
                                      shouldDirty: true,
                                      shouldTouch: true,
                                    },
                                  );
                                }}
                              >
                                <X className="size-4" />
                              </button>
                              <p
                                className="truncate px-2 py-1 text-xs"
                                title={file.name}
                              >
                                {file.name}
                              </p>
                            </div>
                          ))}
                          {video && (
                            <div className="relative min-w-0 self-start overflow-hidden rounded-lg border border-slate-200">
                              <VideoPreview file={video} />
                              <p
                                className="truncate px-2 py-1 text-xs"
                                title={video.name}
                              >
                                {video.name}
                              </p>
                              <button
                                type="button"
                                aria-label={`Xóa video ${video.name}`}
                                className="absolute right-2 top-2 rounded-full bg-white p-1.5 shadow hover:bg-slate-100"
                                onClick={() => {
                                  setVideo(null);
                                  setMediaError("");
                                }}
                              >
                                <X className="size-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <div
                        id="images-error"
                        role="alert"
                        className="text-sm text-destructive"
                      >
                        {mediaError || errors.images?.message}
                      </div>
                    </div>
                  )}
                />
              </fieldset>
            </div>
            {selectingPlan && (
              <button
                type="button"
                aria-label="Quay lại chỉnh sửa thông tin bất động sản"
                title="Quay lại chỉnh sửa"
                disabled={isSubmitting}
                onClick={() => setSelectingPlan(false)}
                className="-ml-2 mb-2 grid size-11 cursor-pointer place-items-center rounded-full  transition-colors hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
              >
                <ArrowLeft aria-hidden="true" className="size-6" />
              </button>
            )}
            {selectingPlan && (
              <fieldset
                disabled={isSubmitting}
                className="min-w-0 space-y-4 border-t border-[#dedede] pt-6"
              >
                <legend className="pr-3 text-lg font-semibold">
                  Chọn gói đăng tin
                </legend>
                {!current ? (
                  <p role="status">Đang tải gói đăng tin…</p>
                ) : !plan ? (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    Chưa tải được gói đăng tin khả dụng.
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => setAttempt((n) => n + 1)}
                    >
                      Thử lại
                    </Button>
                  </div>
                ) : (
                  <>
                    {!!benefits?.soLuotConLai && (
                      <div className="flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                        <Gift className="size-5 shrink-0" />
                        {benefits.emailDaXacThuc
                          ? "Bạn còn " +
                            benefits.soLuotConLai +
                            " lượt đăng miễn phí với gói Thường. Chọn VIP sẽ giữ nguyên ưu đãi."
                          : "Xác minh email để sử dụng " +
                            benefits.soLuotConLai +
                            " lượt đăng miễn phí với gói Thường."}
                      </div>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                      {packages.map((item) => {
                        const vip = item.maGoi === "VIP";
                        const Icon = vip ? Crown : Building2;
                        const active = item.maGoiTinDang === plan.maGoiTinDang;
                        return (
                          <label
                            key={item.maGoiTinDang}
                            className={`relative flex cursor-pointer items-start gap-3 rounded-xl border p-3 shadow-sm transition-colors sm:p-4 ${
                              vip
                                ? active
                                  ? "border-amber-500 bg-amber-50 ring-1 ring-amber-500"
                                  : "border-amber-300 bg-linear-to-br from-white to-orange-50 hover:border-amber-500"
                                : active
                                  ? "border-primary bg-linear-to-br from-blue-50/50 to-blue-100/70 ring-1 ring-primary"
                                  : "border-slate-200 bg-white hover:border-primary/60"
                            }`}
                          >
                            {vip ? (
                              <>
                                <span className="absolute -top-2 right-4 flex items-center gap-1 rounded-t-full rounded-br-full bg-linear-to-r from-amber-500 to-orange-500 px-3 py-0.5 text-[11px] font-bold text-white">
                                  <Star
                                    aria-hidden
                                    className="size-3 fill-current"
                                  />{" "}
                                  Nổi bật
                                </span>
                                <Crown
                                  aria-hidden
                                  className="pointer-events-none absolute right-3 bottom-2 size-14 -rotate-6 text-amber-500/10"
                                />
                              </>
                            ) : (
                              <svg
                                aria-hidden
                                viewBox="0 0 120 48"
                                className="pointer-events-none absolute right-0 bottom-0 w-1/3 rounded-br-xl fill-blue-500/10"
                              >
                                <path d="M0 48C52 48 65 4 120 0V48Z" />
                              </svg>
                            )}
                            <span
                              className={`grid size-10 shrink-0 place-items-center rounded-lg ${vip ? "bg-amber-100/80 text-amber-600" : "bg-blue-100 text-primary"}`}
                            >
                              <Icon aria-hidden className="size-5" />
                            </span>
                            <span className="relative min-w-0 flex-1 space-y-1.5">
                              <span className="flex items-center justify-between gap-2 pt-1 font-bold text-slate-900">
                                {vip ? "VIP" : item.tenGoi}
                                <input
                                  type="radio"
                                  name="postPackage"
                                  checked={active}
                                  className={`size-4 cursor-pointer ${vip ? "accent-amber-500" : "accent-primary"}`}
                                  onChange={() => setPlanId(item.maGoiTinDang)}
                                />
                              </span>
                              <span className="flex flex-wrap items-baseline gap-x-1.5">
                                <span
                                  className={`text-xl font-bold ${vip ? "text-amber-600" : "text-primary"}`}
                                >
                                  {money(item.gia)}
                                </span>
                                <span className="text-sm text-slate-600">
                                  / {item.soNgay} ngày
                                </span>
                              </span>
                              <span className="block text-sm text-slate-600">
                                {vip
                                  ? "Nhãn VIP và ưu tiên hiển thị"
                                  : "Hiển thị theo thời gian đăng"}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="text-sm text-slate-600">
                      Thời hạn hiển thị bắt đầu khi tin được duyệt lần đầu.
                    </p>
                    <div className="space-y-2 rounded-lg bg-[#eeeeee] p-4 text-sm">
                      <div className="flex justify-between">
                        <span>Giá gói</span>
                        <span>{money(plan.gia)}</span>
                      </div>
                      {free && (
                        <div className="flex justify-between text-emerald-700">
                          <span>Ưu đãi đăng tin</span>
                          <span>−{money(plan.gia)}</span>
                        </div>
                      )}
                      <div
                        aria-live="polite"
                        className="flex flex-wrap justify-between gap-2 border-t pt-3 text-base font-semibold"
                      >
                        Tổng thanh toán{" "}
                        <span className="">{money(total ?? 0)}</span>
                      </div>
                    </div>
                  </>
                )}
              </fieldset>
            )}

            {errors.root?.server && (
              <p role="alert" className="text-sm text-destructive">
                {errors.root.server.message}
              </p>
            )}
            <div className="flex flex-col gap-3 border-t border-gray-300 pt-6">
              {!selectingPlan ? (
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-12 w-full rounded-full text-sm font-bold"
                >
                  Tiếp tục
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={isSubmitting || !plan}
                  className="h-12 w-full rounded-full px-8 text-sm font-bold"
                >
                  {isSubmitting
                    ? "Đang tạo tin…"
                    : free
                      ? "Đăng tin miễn phí"
                      : "Tiếp tục thanh toán"}
                </Button>
              )}
            </div>
          </form>
        </FormProvider>
      </div>
    </>
  );
};

export default PostForm;
