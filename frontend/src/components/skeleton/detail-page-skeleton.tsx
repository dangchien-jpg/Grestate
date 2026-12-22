import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";

export default function DetailPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans">
      <Header />
      <main className="mx-auto max-w-7xl px-5 py-6 sm:px-20 sm:py-8">
        <p role="status" className="sr-only">
          Đang tải tin đăng…
        </p>
        <div
          aria-hidden="true"
          className="grid items-start gap-6 lg:justify-center lg:grid-cols-[minmax(0,640px)_320px] lg:gap-x-3 xl:grid-cols-[minmax(0,640px)_350px]"
        >
          <div className="property-skeleton relative max-w-[640px] space-y-4 overflow-hidden">
            <div className="aspect-[16/10] max-h-[360px] rounded-sm bg-gray-200 sm:aspect-[16/9]" />
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="aspect-[16/10] rounded bg-gray-200" />
              ))}
            </div>
            <div className="h-6 w-11/12 rounded bg-gray-200" />
            <div className="h-4 w-2/3 rounded bg-gray-200" />
            <div className="flex gap-6 border-y border-gray-200 py-5">
              <div className="h-8 w-1/4 rounded bg-gray-200" />
              <div className="h-8 w-1/5 rounded bg-gray-200" />
            </div>
            <div className="h-5 w-1/3 rounded bg-gray-200" />
            <div className="h-4 rounded bg-gray-200" />
            <div className="h-4 w-4/5 rounded bg-gray-200" />
          </div>
          <div className="property-skeleton relative max-w-[640px] space-y-5 overflow-hidden rounded-xl border bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="size-16 rounded-full bg-gray-200" />
              <div className="h-5 w-1/2 rounded bg-gray-200" />
            </div>
            <div className="mx-auto h-10 w-4/5 rounded bg-gray-100" />
            <div className="h-12 rounded-lg bg-gray-200" />
            <div className="h-12 rounded-lg bg-gray-100" />
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
