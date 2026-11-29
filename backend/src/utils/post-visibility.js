export function publicPostWhere(now = new Date()) {
  return { deletedAt: null, trangThai: "DA_DUYET", ngayHetHan: { gt: now } };
}
