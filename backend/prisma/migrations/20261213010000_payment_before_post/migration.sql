-- Archive pre-existing unpaid listings without deleting their files or order history.
UPDATE TINDANG SET deletedAt = COALESCE(deletedAt, NOW()), trangThai = 'DA_HUY'
WHERE trangThai = 'CHO_THANH_TOAN';
UPDATE DONHANG SET trangThai = 'DA_HUY' WHERE trangThai IN ('CHO_THANH_TOAN','HET_HAN');
ALTER TABLE DONHANG DROP INDEX DONHANG_trangThai_hanThanhToan_idx,
  DROP COLUMN hanThanhToan,
  MODIFY trangThai ENUM('DA_THANH_TOAN','DA_HUY','DA_HOAN_TIEN') NOT NULL DEFAULT 'DA_THANH_TOAN';
ALTER TABLE GIAODICH ADD COLUMN maThanhToan VARCHAR(50) NULL,
  ADD INDEX GIAODICH_maThanhToan_idx (maThanhToan);
