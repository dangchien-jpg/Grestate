import { useState } from "react";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";

const articles = [
  {
    title: "Một buổi xem nhà nên bắt đầu từ đâu?",
    category: "Kinh nghiệm",
    date: "05/12/2026",
    image: "/editorial/32780010.webp",
    views: 218,
    lead: "Một lộ trình từ ngoài ngõ đến từng căn phòng giúp bạn ghi nhận những chi tiết dễ bỏ sót.",
    paragraphs: [
      "Trước buổi hẹn, hãy lưu lại diện tích, số phòng và các câu hỏi muốn trao đổi với chủ tin. Đến sớm vài phút để quan sát lối vào, chỗ để xe và môi trường xung quanh.",
      "Khi vào nhà, thử mở cửa sổ để kiểm tra ánh sáng, thông gió và tiếng ồn. Cuối buổi, ghi riêng những điểm đã quan sát và những thông tin cần hỏi lại.",
    ],
  },
  {
    title: "Chọn ảnh đại diện cho tin đăng nhà đất",
    category: "Góc người đăng",
    date: "03/12/2026",
    image: "/editorial/32485385.webp",
    views: 315,
    lead: "Ảnh đầu tiên giúp người xem hình dung nhanh tài sản và quyết định có mở tin hay không.",
    paragraphs: [
      "Với nhà phố, có thể dùng ảnh mặt tiền chụp thẳng và đủ sáng. Với căn hộ, phòng khách là một lựa chọn nếu ảnh thể hiện được không gian và ánh sáng tự nhiên.",
      "Chọn ảnh đại diện đầu tiên khi tải tệp. Các ảnh tiếp theo nên bổ sung góc nhìn khác như bếp, phòng ngủ hoặc lối vào.",
    ],
  },
  {
    title: "So sánh hai căn hộ theo nhu cầu ở thực",
    category: "Kinh nghiệm",
    date: "01/12/2026",
    image: "/editorial/9877337.webp",
    views: 187,
    lead: "Diện tích là một điểm so sánh. Cách bố trí phòng và quãng đường đi làm cũng ảnh hưởng đến sinh hoạt hằng ngày.",
    paragraphs: [
      "Lập bảng cho từng căn với các mục giá chào bán, diện tích, số phòng, hướng sáng và thời gian di chuyển. Hãy dùng cùng đơn vị khi ghi lại các số liệu.",
      "Chọn ba yếu tố quan trọng nhất với gia đình. Quay lại thăm căn hộ vào thời điểm bạn thường có mặt ở nhà để kiểm tra những yếu tố đó.",
    ],
  },
  {
    title: "Khảo sát khu dân cư trước khi chọn nơi ở",
    category: "Kinh nghiệm",
    date: "29/11/2026",
    image: "/editorial/32601494.webp",
    views: 246,
    lead: "Một vòng đi bộ quanh khu phố có thể cho bạn biết nhiều hơn về nhịp sống hằng ngày.",
    paragraphs: ["Thử đi từ nhà đến điểm đón xe hoặc chợ gần nhất. Ghi lại những đoạn đường thiếu sáng, đường hẹp và các điểm thường đông xe.", "Quay lại vào buổi tối để so sánh tiếng ồn và hỏi người dân về việc đi lại trong mùa mưa."],
  },
  {
    title: "Chuẩn bị thông tin trước khi đăng tin cho thuê",
    category: "Góc người đăng",
    date: "26/11/2026",
    image: "/editorial/20078063.webp",
    views: 276,
    lead: "Giá thuê, tiền cọc và thời điểm bàn giao là ba thông tin người thuê thường cần ngay từ đầu.",
    paragraphs: ["Liệt kê riêng giá thuê mỗi tháng, tiền cọc và các khoản phí dịch vụ. Ghi rõ thiết bị bàn giao kèm căn nhà.", "Chụp ảnh hiện trạng từng phòng và bổ sung ngày có thể nhận nhà để người thuê chủ động sắp xếp lịch xem."],
  },
];

const featured = articles[0];
const popular = [...articles].sort((a, b) => b.views - a.views).slice(0, 5);

export default function NewsPage() {
  const [category, setCategory] = useState("Tất cả");
  const [selected, setSelected] = useState<(typeof articles)[number] | null>(
    null,
  );
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {selected ? (
          <article className="mx-auto max-w-3xl space-y-5">
            <button
              className="text-sm font-semibold text-primary"
              onClick={() => setSelected(null)}
            >
              ← Danh sách tin tức
            </button>
            <p className="text-sm text-muted-foreground">
              {selected.category} · {selected.date}
            </p>
            <h1 className="text-3xl font-bold">{selected.title}</h1>
            <img
              src={selected.image}
              alt=""
              className="aspect-[2.4] w-full rounded-xl object-cover"
            />
            <p className="font-medium leading-7">{selected.lead}</p>
            {selected.paragraphs.map((text) => (
              <p className="leading-7" key={text}>
                {text}
              </p>
            ))}
          </article>
        ) : (
          <>
            <header className="mx-auto mb-10 max-w-3xl text-center lg:mb-14">
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Tin tức bất động sản mới nhất</h1>
              <p className="mt-5 leading-7 text-muted-foreground">Cùng Grestate khám phá kinh nghiệm xem nhà, so sánh bất động sản và chuẩn bị tin đăng.</p>
            </header>
            <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
              <button onClick={() => setSelected(featured)} className="relative isolate flex min-h-72 items-end overflow-hidden bg-slate-900 p-6 text-left text-white sm:aspect-[2/1] sm:p-8">
                <img src={featured.image} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
                <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/95 via-black/60 to-transparent" />
                <span>
                  <span className="text-sm">{featured.date} · {featured.category}</span>
                  <strong className="my-3 block text-2xl sm:text-3xl">{featured.title}</strong>
                  <span className="leading-7">{featured.lead}</span>
                </span>
              </button>
              <section aria-label="Tin mới" className="divide-y">
                {articles.slice(1, 4).map(article => (
                  <article key={article.title} className="py-4 first:pt-1">
                    <p className="text-sm text-muted-foreground">{article.date} · {article.category}</p>
                    <h2 className="mt-1 text-lg font-semibold"><button className="text-left hover:text-primary" onClick={() => setSelected(article)}>{article.title}</button></h2>
                  </article>
                ))}
              </section>
            </div>
            <div className="mt-8 grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
              <section aria-label="Danh sách bài viết">
                <div className="mb-4 flex flex-wrap gap-2">
                  {["Tất cả", "Kinh nghiệm", "Góc người đăng"].map(item => (
                    <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)} className={`rounded-full px-3 py-1.5 text-sm ${category === item ? "bg-primary text-white" : "bg-slate-100"}`}>{item}</button>
                  ))}
                </div>
                {articles.filter(article => category === "Tất cả" || article.category === category).map(article => (
                  <article key={article.title} className="grid gap-4 border-b py-5 sm:grid-cols-[34%_1fr]">
                    <div className="relative">
                      <img src={article.image} alt="" loading="lazy" className="aspect-video w-full rounded-lg object-cover" />
                      <span className="absolute left-0 top-3 rounded-r bg-slate-900/85 px-2 py-1 text-xs font-medium text-white">{article.category}</span>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">{article.date} · Grestate</p>
                      <h2 className="my-2 text-xl font-semibold"><button onClick={() => setSelected(article)} className="text-left hover:text-primary">{article.title}</button></h2>
                      <p className="leading-6 text-slate-600">{article.lead}</p>
                    </div>
                  </article>
                ))}
              </section>
              <aside className="rounded-lg border px-5">
                <h2 className="border-b py-4 text-xl font-semibold">Bài viết được xem nhiều nhất</h2>
                <ol className="divide-y">
                  {popular.map((article, index) => (
                    <li key={article.title} className="flex items-baseline gap-3 py-4">
                      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{index + 1}</span>
                      <button className="text-left leading-6 hover:text-primary" onClick={() => setSelected(article)}>{article.title}</button>
                    </li>
                  ))}
                </ol>
              </aside>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
