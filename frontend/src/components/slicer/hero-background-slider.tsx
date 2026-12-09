import { useEffect, useState } from "react";

const photos = ["sai-gon-landmark", "ha-noi-ven-ho", "da-nang-ven-song"];

export default function HeroBackgroundSlider() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    function updateTimer() {
      window.clearInterval(timer);
      if (!motion.matches && !document.hidden) {
        timer = window.setInterval(() => {
          setActive((index) => (index + 1) % photos.length);
        }, 5000);
      }
    }
    updateTimer();
    motion.addEventListener("change", updateTimer);
    document.addEventListener("visibilitychange", updateTimer);
    return () => {
      window.clearInterval(timer);
      motion.removeEventListener("change", updateTimer);
      document.removeEventListener("visibilitychange", updateTimer);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      {photos.map((photo, index) => (
        <img
          key={photo}
          src={`/hero/${photo}-2560.webp`}
          srcSet={`/hero/${photo}-960.webp 960w, /hero/${photo}-2560.webp 2560w`}
          sizes="100vw"
          alt=""
          fetchPriority={index === 0 ? "high" : "low"}
          className={`absolute inset-0 size-full object-cover motion-safe:transition-opacity motion-safe:duration-1000 ${index === active ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      <div className="absolute inset-0 bg-linear-to-r from-slate-950/80 via-slate-950/45 to-amber-950/15" />
    </div>
  );
}
