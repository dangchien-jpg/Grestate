import { useState } from "react";
import { Building2, MapPin, Search } from "lucide-react";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";

const projects = [
  {
    name: "An Viên Riverside",
    city: "Đà Nẵng",
    type: "Căn hộ",
    image: "/editorial/20408244.webp",
    status: "Đang mở bán",
    developer: "An Viên Land",
    date: "2026-12-05",
    review:
      "Đường dạo ven sông và sân chơi nằm ngay tầng trệt, thuận tiện cho gia đình có trẻ nhỏ. Khi xem căn mẫu, nên đối chiếu hướng ban công với vị trí đường nội khu.",
    size: "2 tòa · 320 căn",
    area: "48–92 m²",
    description:
      "Khu căn hộ ven sông với đường dạo bộ, sân chơi trẻ em và không gian sinh hoạt chung ở tầng trệt.",
  },
  {
    name: "Vườn Phố Đông",
    city: "TP. Hồ Chí Minh",
    type: "Nhà phố",
    image: "/editorial/25916008.webp",
    status: "Sắp mở bán",
    developer: "Đông Thành Homes",
    date: "2026-12-03",
    review:
      "Sân trước và khoảng thông tầng giúp các phòng đón sáng. Nên khảo sát chiều rộng đường trước nhà vào giờ cao điểm.",
    size: "86 căn nhà phố",
    area: "80–120 m²",
    description:
      "Các dãy nhà thấp tầng bao quanh vườn trung tâm. Mặt bằng có sân trước và khoảng thông tầng lấy sáng.",
  },
  {
    name: "Hồ Tây Garden",
    city: "Hà Nội",
    type: "Căn hộ",
    image: "/editorial/15596503.webp",
    status: "Đã bàn giao",
    developer: "Hồ Tây Living",
    date: "2026-11-28",
    review:
      "Sân trong và khu đọc sách là điểm đáng chú ý. Người mua có thể trực tiếp khảo sát chất lượng vận hành của tòa nhà.",
    size: "3 tòa · 450 căn",
    area: "52–105 m²",
    description:
      "Căn hộ từ một đến ba phòng ngủ, có ban công và khu đọc sách chung nhìn xuống sân trong.",
  },
  {
    name: "An Lâm Villas",
    city: "Đồng Nai",
    type: "Biệt thự",
    image: "/editorial/36888583.webp",
    status: "Đang mở bán",
    developer: "An Lâm Homes",
    date: "2026-11-21",
    review:
      "Vườn riêng phù hợp với gia đình cần không gian ngoài trời. Hãy xem kỹ phần diện tích sân vườn trên mặt bằng.",
    size: "42 biệt thự",
    area: "180–260 m²",
    description:
      "Biệt thự có sân vườn riêng, bố trí dọc tuyến đường nội khu có lối đi bộ và vườn cây.",
  },
];

const news = [
  {
    title: "Một buổi xem nhà nên bắt đầu từ đâu?",
    image: "/editorial/32780010.webp",
    date: "05/12/2026",
    summary:
      "Đi từ lối vào đến từng phòng, ghi lại ánh sáng, tiếng ồn và những điểm cần hỏi chủ nhà.",
  },
  {
    title: "Chọn ảnh đại diện cho tin đăng nhà đất",
    image: "/editorial/32485385.webp",
    date: "03/12/2026",
    summary:
      "Ưu tiên ảnh đủ sáng, thể hiện rõ mặt tiền hoặc không gian sinh hoạt chính.",
  },
];

export default function ProjectPage() {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [sort, setSort] = useState("new");
  const [reviewIndex, setReviewIndex] = useState(0);
  const review = projects[reviewIndex];
  const normalize = (value: string) =>
    value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .replaceAll("đ", "d");
  const visible = projects
    .filter(
      (p) =>
        (!type || p.type === type) &&
        normalize(p.name + " " + p.city).includes(normalize(query)),
    )
    .sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name, "vi");
      return sort === "old"
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date);
    });
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main className="mx-auto grid max-w-7xl items-start gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
        <section aria-labelledby="projects-heading" className="min-w-0">
          <h1
            id="projects-heading"
            className="text-3xl font-bold tracking-tight"
          >
            Dự án toàn quốc
          </h1>
          <div className="my-4 flex flex-wrap items-center justify-between gap-3">
            <p aria-live="polite">
              Hiện đang có <strong>{visible.length}</strong> dự án
            </p>
            <select
              aria-label="Sắp xếp dự án"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-md border px-3 py-2 text-sm"
            >
              <option value="new">Mới nhất</option>
              <option value="old">Cũ nhất</option>
              <option value="name">Tên A–Z</option>
            </select>
          </div>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <label className="relative min-w-0 grow sm:max-w-md">
              <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
              <input
                aria-label="Tìm dự án"
                type="search"
                placeholder="Tìm tên dự án, tỉnh hoặc thành phố"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-10 w-full rounded-lg border bg-white pl-9 pr-3 text-sm"
              />
            </label>
            <select
              aria-label="Loại dự án"
              className="h-10 rounded-lg border bg-white px-3 text-sm"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">Tất cả loại dự án</option>
              {["Căn hộ", "Nhà phố", "Biệt thự"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <div className="space-y-4">
            {visible.map((project) => (
              <article
                key={project.name}
                className="overflow-hidden rounded-lg border bg-white shadow-sm sm:grid sm:grid-cols-[32%_1fr]"
              >
                <div className="relative aspect-[2.3] bg-slate-100 sm:aspect-auto sm:min-h-48">
                  <img
                    loading="lazy"
                    src={project.image}
                    alt={`Ảnh minh họa khu vực ${project.city}`}
                    className="absolute inset-0 size-full object-cover"
                  />
                </div>
                <div className="flex flex-col items-start gap-2.5 p-5">
                  <span
                    className={`rounded px-2 py-1 text-xs font-semibold ${project.status === "Đã bàn giao" ? "bg-violet-50 text-violet-700" : project.status === "Sắp mở bán" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}
                  >
                    {project.status}
                  </span>
                  <h2 className="text-xl font-semibold">{project.name}</h2>
                  <p className="text-sm font-medium">
                    {project.type} · {project.size} · {project.area}
                  </p>
                  <p className="flex items-center gap-2 text-sm">
                    <MapPin className="size-4 text-muted-foreground" />
                    {project.city}
                  </p>
                  <p className="text-sm leading-6 text-muted-foreground">
                    {project.description}
                  </p>
                  <p className="mt-auto flex w-full items-center gap-2 border-t pt-3 text-sm font-medium">
                    <Building2 className="size-4 text-primary" />
                    <span>Chủ đầu tư · {project.developer}</span>
                  </p>
                </div>
              </article>
            ))}
            {!visible.length && (
              <p role="status" className="rounded-lg border p-5">
                Chưa tìm thấy dự án phù hợp. Hãy thử tên hoặc khu vực khác.
              </p>
            )}
          </div>
        </section>
        <aside className="min-w-0 space-y-8">
          <section>
            <h2 className="mb-4 text-xl font-semibold">Đánh giá dự án</h2>
            <div className="relative isolate flex aspect-[1.5] items-end overflow-hidden rounded-lg bg-slate-900 p-5 text-white">
              <img
                src={review.image}
                alt=""
                className="absolute inset-0 -z-20 size-full object-cover"
              />
              <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />
              <div>
                <h3 className="text-xl font-semibold">{review.name}</h3>
                <p className="mt-2 text-sm leading-6">{review.review}</p>
              </div>
            </div>
            <div className="mt-3 flex justify-center gap-2">
              {projects.map((item, index) => (
                <button
                  key={item.name}
                  aria-label={`Xem đánh giá ${item.name}`}
                  aria-pressed={reviewIndex === index}
                  onClick={() => setReviewIndex(index)}
                  className="grid h-6 w-6 place-items-center"
                >
                  <span
                    className={`h-2 w-full rounded-full ${reviewIndex === index ? "bg-primary" : "bg-slate-200"}`}
                  />
                </button>
              ))}
            </div>
          </section>
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold">Tin tức</h2>
              <a
                href="/news"
                className="text-sm font-medium text-primary hover:underline"
              >
                Xem tất cả →
              </a>
            </div>
            <div className="divide-y">
              {news.map((item) => (
                <details key={item.title} className="py-4 first:pt-0">
                  <summary className="flex cursor-pointer items-start gap-3">
                    <img
                      loading="lazy"
                      src={item.image}
                      alt=""
                      className="aspect-[4/3] w-1/3 rounded-md object-cover"
                    />
                    <span>
                      <strong className="block font-semibold">
                        {item.title}
                      </strong>
                      <span className="mt-2 block text-xs text-muted-foreground">
                        {item.date}
                      </span>
                    </span>
                  </summary>
                  <p className="mt-3 text-sm leading-6">{item.summary}</p>
                </details>
              ))}
            </div>
          </section>
        </aside>
      </main>
      <Footer />
    </div>
  );
}
