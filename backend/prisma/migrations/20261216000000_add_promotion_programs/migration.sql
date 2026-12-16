CREATE TABLE CHUONGTRINHUUDAI (
  maUuDai INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  maChuongTrinh VARCHAR(40) NOT NULL,
  tenUuDai VARCHAR(150) NOT NULL,
  moTa TEXT,
  maGoiTinDang INT NOT NULL,
  doiTuong ENUM('NGUOI_MOI','TAT_CA') NOT NULL,
  loaiGiamGia ENUM('PHAN_TRAM','SO_TIEN') NOT NULL,
  giaTriGiam INT UNSIGNED NOT NULL,
  soLuotMoiNguoi SMALLINT UNSIGNED NOT NULL,
  ngayBatDau DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ngayKetThuc DATETIME NULL,
  dangHoatDong BOOLEAN NOT NULL DEFAULT TRUE,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL,
  UNIQUE KEY CHUONGTRINHUUDAI_maChuongTrinh_key (maChuongTrinh),
  CONSTRAINT CHUONGTRINHUUDAI_maGoiTinDang_fkey FOREIGN KEY (maGoiTinDang)
    REFERENCES GOITINDANG(maGoiTinDang) ON UPDATE CASCADE,
  CHECK (giaTriGiam > 0 AND (loaiGiamGia <> 'PHAN_TRAM' OR giaTriGiam <= 100)),
  CHECK (soLuotMoiNguoi > 0),
  CHECK (ngayKetThuc IS NULL OR ngayKetThuc > ngayBatDau)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO CHUONGTRINHUUDAI
  (maUuDai, maChuongTrinh, tenUuDai, maGoiTinDang, doiTuong, loaiGiamGia,
   giaTriGiam, soLuotMoiNguoi, ngayBatDau, createdAt, updatedAt)
VALUES (1, 'WELCOME', 'Chào mừng thành viên mới',
  (SELECT maGoiTinDang FROM GOITINDANG WHERE maGoi = 'THUONG'),
  'NGUOI_MOI', 'PHAN_TRAM', 100, 2, UTC_TIMESTAMP(), UTC_TIMESTAMP(), UTC_TIMESTAMP());

ALTER TABLE DONHANG
  ADD maUuDai INT NULL,
  ADD luotMoi SMALLINT UNSIGNED NULL,
  ADD UNIQUE KEY DONHANG_maNguoiDung_maUuDai_luotMienPhi_key (maNguoiDung, maUuDai, luotMoi);

UPDATE DONHANG SET maUuDai = 1,
  luotMoi = CASE luotMienPhi WHEN 'LAN_1' THEN 1 WHEN 'LAN_2' THEN 2 END
WHERE luotMienPhi IS NOT NULL;

ALTER TABLE DONHANG DROP FOREIGN KEY DONHANG_maNguoiDung_luotMienPhi_fkey;
ALTER TABLE DONHANG
  DROP INDEX DONHANG_maNguoiDung_luotMienPhi_key,
  DROP COLUMN luotMienPhi,
  CHANGE luotMoi luotMienPhi SMALLINT UNSIGNED NULL;

ALTER TABLE UUDAIDANGTIN
  ADD maUuDai INT NULL,
  ADD luotMoi SMALLINT UNSIGNED NULL,
  ADD laLuotQuyDoi BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE UUDAIDANGTIN SET maUuDai = 1,
  luotMoi = CASE luot WHEN 'LAN_1' THEN 1 WHEN 'LAN_2' THEN 2 END;

ALTER TABLE UUDAIDANGTIN DROP FOREIGN KEY UUDAIDANGTIN_maNguoiDung_fkey;
ALTER TABLE UUDAIDANGTIN
  DROP PRIMARY KEY,
  DROP COLUMN luot,
  CHANGE luotMoi luot SMALLINT UNSIGNED NOT NULL,
  MODIFY maUuDai INT NOT NULL,
  ADD PRIMARY KEY (maNguoiDung, maUuDai, luot),
  ADD CONSTRAINT UUDAIDANGTIN_maNguoiDung_fkey FOREIGN KEY (maNguoiDung)
    REFERENCES NGUOIDUNG(maNguoiDung) ON UPDATE CASCADE,
  ADD CONSTRAINT UUDAIDANGTIN_maUuDai_fkey FOREIGN KEY (maUuDai)
    REFERENCES CHUONGTRINHUUDAI(maUuDai) ON UPDATE CASCADE;

ALTER TABLE DONHANG ADD CONSTRAINT DONHANG_maNguoiDung_maUuDai_luotMienPhi_fkey
  FOREIGN KEY (maNguoiDung, maUuDai, luotMienPhi)
  REFERENCES UUDAIDANGTIN(maNguoiDung, maUuDai, luot) ON UPDATE CASCADE;

-- Preserve the original eligibility calculation without creating orders.
INSERT INTO UUDAIDANGTIN (maNguoiDung, maUuDai, luot, createdAt, laLuotQuyDoi)
SELECT ranked.maNguoiDung, 1, ranked.rn, ranked.createdAt, TRUE
FROM (
  SELECT t.maNguoiDung, t.createdAt,
    ROW_NUMBER() OVER (PARTITION BY t.maNguoiDung ORDER BY t.createdAt, t.maTinDang) AS rn
  FROM TINDANG t LEFT JOIN GOITINDANG g ON g.maGoiTinDang = t.maGoiTinDang
  WHERE t.trangThai <> 'DA_HUY' AND (t.maGoiTinDang IS NULL OR g.maGoi = 'THUONG')
) ranked
LEFT JOIN UUDAIDANGTIN u ON u.maNguoiDung = ranked.maNguoiDung
  AND u.maUuDai = 1 AND u.luot = ranked.rn
WHERE ranked.rn <= 2 AND u.luot IS NULL;
