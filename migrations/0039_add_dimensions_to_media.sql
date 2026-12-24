-- media に、画像の表示の縦横の大きさ width・height（ピクセル）を足す。書き方の決まりは 0003 の冒頭にある。
--
-- 画像を読み込む前に置き場所を空け、読み込んだ後に配置がずれないようにする（issue #519）。値は画像を
-- 足すときにファイルの先頭から読む（src/shared/domain/media-dimensions.ts）。Exif の向きで縦横が
-- 入れ替わる写真は、入れ替えた後の値にする。
--
-- 既にある行と、読めなかった画像は NULL にする。migration は置き場を読めないため、既にある行を埋めない。
-- NULL の画像は、ブラウザが読み込んだ後に測る。
ALTER TABLE media ADD COLUMN width INTEGER CHECK (width > 0);
ALTER TABLE media ADD COLUMN height INTEGER CHECK (
  height > 0 AND (width IS NULL) = (height IS NULL)
);
