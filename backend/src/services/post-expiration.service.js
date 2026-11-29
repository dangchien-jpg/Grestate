import prisma from "../libs/prisma.js";

const checkIntervalMs = 5 * 60 * 1000;

export function expireDuePosts() {
  return prisma.tinDang.updateMany({
    where: {
      deletedAt: null,
      trangThai: { in: ["DA_DUYET", "DA_AN"] },
      ngayHetHan: { lte: new Date() },
    },
    data: { trangThai: "HET_HAN" },
  });
}

export function startPostExpiration(server) {
  let running = false;
  async function check() {
    if (running) return;
    running = true;
    try {
      await expireDuePosts();
    } catch (error) {
      console.error("Không thể cập nhật tin hết hạn", error);
    } finally {
      running = false;
    }
  }

  const timer = setInterval(check, checkIntervalMs);
  timer.unref();
  server.once("close", () => clearInterval(timer));
  void check();
}
