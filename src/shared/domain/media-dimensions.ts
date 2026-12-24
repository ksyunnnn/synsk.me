import type { MediaType } from '@/shared/domain/media';

/**
 * 画像のファイルの先頭から、表示の縦横の大きさを読む。画像を読み込む前に置き場所を空けるために使う。
 * 中身は展開しない。読めなければ null で、画像を拒む理由にはしない
 */
export type MediaDimensions = { width: number; height: number };

/** 大きさを読むのに使う、ファイルの先頭のバイト数。JPEG は Exif と色の情報の後に大きさを持つ */
export const MEDIA_DIMENSIONS_BYTES = 512 * 1024;

const readJpeg = (view: DataView): MediaDimensions | null => {
  let isRotated = false;
  let offset = 2;
  while (view.getUint8(offset) === 0xff) {
    const marker = view.getUint8(offset + 1);
    // 詰めもののバイト
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    const start = offset + 4;
    // Exif の区画。「Exif\0\0」の後に TIFF の形で続く
    if (marker === 0xe1 && view.getUint32(start) === 0x45786966)
      isRotated = isExifRotated(view, start + 6);
    // 大きさを持つ区画（SOF）。0xc4・0xc8・0xcc は別の区画
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      const [height, width] = [view.getUint16(start + 1), view.getUint16(start + 3)];
      return isRotated ? { width: height, height: width } : { width, height };
    }
    offset += 2 + view.getUint16(offset + 2);
  }
  return null;
};

/** Exif の向き（0x0112）が、縦横を入れ替えて表示する 5〜8 か */
const isExifRotated = (view: DataView, tiff: number): boolean => {
  const isLittle = view.getUint16(tiff) === 0x4949;
  const directory = tiff + view.getUint32(tiff + 4, isLittle);
  const count = view.getUint16(directory, isLittle);
  for (let index = 0; index < count; index++) {
    const entry = directory + 2 + index * 12;
    if (view.getUint16(entry, isLittle) === 0x0112) return view.getUint16(entry + 8, isLittle) >= 5;
  }
  return false;
};

/** ブラウザは PNG も Exif の向きで回して表示する。画像の中身（IDAT）までの区画を順に見る */
const readPng = (view: DataView): MediaDimensions => {
  const [width, height] = [view.getUint32(16), view.getUint32(20)];
  let offset = 8;
  // 「IDAT」
  while (view.getUint32(offset + 4) !== 0x49444154) {
    // 「eXIf」
    if (view.getUint32(offset + 4) === 0x65584966 && isExifRotated(view, offset + 8))
      return { width: height, height: width };
    // 長さ・名前・検査の値の 12 バイトと、中身
    offset += 12 + view.getUint32(offset);
  }
  return { width, height };
};

const readWebp = (view: DataView): MediaDimensions | null => {
  const uint24 = (offset: number) =>
    view.getUint16(offset, true) | (view.getUint8(offset + 2) << 16);
  switch (view.getUint32(12)) {
    // 「VP8X」
    case 0x56503858:
      // Exif を持つ画像は、向きを反映するかがブラウザで違うので、読み込んだ後に測る
      if (view.getUint8(20) & 0x08) return null;
      return { width: uint24(24) + 1, height: uint24(27) + 1 };
    // 「VP8L」
    case 0x5650384c: {
      const bits = view.getUint32(21, true);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    // 「VP8 」
    case 0x56503820:
      return {
        width: view.getUint16(26, true) & 0x3fff,
        height: view.getUint16(28, true) & 0x3fff,
      };
    default:
      return null;
  }
};

const read = (view: DataView, type: MediaType): MediaDimensions | null => {
  switch (type) {
    case 'image/png':
      return readPng(view);
    case 'image/gif':
      return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
    case 'image/webp':
      return readWebp(view);
    case 'image/jpeg':
      return readJpeg(view);
  }
};

export const readMediaDimensions = (head: ArrayBuffer, type: MediaType): MediaDimensions | null => {
  try {
    const dimensions = read(new DataView(head), type);
    return dimensions && dimensions.width > 0 && dimensions.height > 0 ? dimensions : null;
  } catch (error) {
    // 途中で切れたファイルは、範囲の外を読む
    if (error instanceof RangeError) return null;
    throw error;
  }
};
