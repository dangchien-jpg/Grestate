-- Recover the original approval time even when an edit cleared the publication date.
UPDATE TINDANG AS t
LEFT JOIN (
  SELECT maTinDang, MIN(ngayKiemDuyet) AS firstApproval
  FROM LICHSUKIEMDUYET
  WHERE ketQua = 'DA_DUYET'
  GROUP BY maTinDang
) AS h ON h.maTinDang = t.maTinDang
SET t.ngayDang = COALESCE(h.firstApproval, t.ngayDang),
    t.ngayHetHan = DATE_ADD(COALESCE(h.firstApproval, t.ngayDang), INTERVAL 15 DAY)
WHERE COALESCE(h.firstApproval, t.ngayDang) IS NOT NULL;

UPDATE TINDANG
SET trangThai = 'HET_HAN'
WHERE deletedAt IS NULL AND trangThai IN ('DA_DUYET', 'DA_AN')
  AND ngayHetHan <= UTC_TIMESTAMP();
