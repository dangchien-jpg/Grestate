-- Pause order writes during this migration. Abort before changing persistent
-- tables if the existing owner or promotion cannot be reconstructed.
CREATE TEMPORARY TABLE order_link_guard (invalid_order_link INT PRIMARY KEY);
INSERT INTO order_link_guard VALUES (1);
INSERT INTO order_link_guard
SELECT 1 FROM DONHANG d
LEFT JOIN TINDANG t ON t.maTinDang = d.maTinDang
LEFT JOIN UUDAIDANGTIN u ON u.maNguoiDung = d.maNguoiDung
  AND u.maUuDai = d.maUuDai AND u.luot = d.luotMienPhi
WHERE t.maTinDang IS NULL OR t.maNguoiDung <> d.maNguoiDung
   OR (d.maUuDai IS NULL) <> (d.luotMienPhi IS NULL)
   OR (d.maUuDai IS NOT NULL AND u.maUuDai IS NULL)
LIMIT 1;

ALTER TABLE UUDAIDANGTIN
  ADD COLUMN maDonHang INT NULL,
  ADD UNIQUE INDEX UUDAIDANGTIN_maDonHang_key (maDonHang),
  ADD CONSTRAINT UUDAIDANGTIN_maDonHang_fkey FOREIGN KEY (maDonHang)
    REFERENCES DONHANG(maDonHang) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Historical converted uses without an order retain NULL.
UPDATE UUDAIDANGTIN u
JOIN DONHANG d ON d.maNguoiDung = u.maNguoiDung
  AND d.maUuDai = u.maUuDai AND d.luotMienPhi = u.luot
SET u.maDonHang = d.maDonHang;

INSERT INTO order_link_guard
SELECT 1 FROM DONHANG d
LEFT JOIN UUDAIDANGTIN u ON u.maDonHang = d.maDonHang
  AND u.maNguoiDung = d.maNguoiDung AND u.maUuDai = d.maUuDai
  AND u.luot = d.luotMienPhi
WHERE d.maUuDai IS NOT NULL AND u.maDonHang IS NULL
LIMIT 1;
DROP TEMPORARY TABLE order_link_guard;

ALTER TABLE DONHANG
  DROP FOREIGN KEY DONHANG_maNguoiDung_maUuDai_luotMienPhi_fkey,
  DROP FOREIGN KEY DONHANG_maNguoiDung_fkey,
  DROP INDEX DONHANG_maNguoiDung_maUuDai_luotMienPhi_key,
  DROP COLUMN maNguoiDung,
  DROP COLUMN maUuDai,
  DROP COLUMN luotMienPhi;
