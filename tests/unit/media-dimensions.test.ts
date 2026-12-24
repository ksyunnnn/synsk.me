import { describe, expect, it } from 'vitest';
import { readMediaDimensions } from '@/shared/domain/media-dimensions';

/** 画像のファイルの先頭から縦横の大きさを読む。バイトの並びは作り物で、大きさに関わる所だけを持つ */
const bytes = (...parts: (string | number[])[]) =>
  Uint8Array.from(
    parts.flatMap((part) =>
      typeof part === 'string' ? Array.from(part, (char) => char.charCodeAt(0)) : part,
    ),
  ).buffer;

const SOF = [0xff, 0xc0, 0, 17, 8, 0, 200, 1, 44, 3];
const exif = (orientation: number) => [
  ...[0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0],
  ...[0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1],
  ...[0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0],
];

/** 大きさ 300×200 の PNG の先頭と、続く区画。区画の終わりの 4 バイトは検査の値 */
const png = (...chunks: (string | number[])[]) =>
  bytes(
    Array(8).fill(0),
    [0, 0, 0, 13],
    'IHDR',
    [0, 0, 1, 44, 0, 0, 0, 200],
    Array(9).fill(0),
    ...chunks,
  );
const IDAT = [[0, 0, 0, 0], 'IDAT'];
const pngExif = (orientation: number) => [
  [0, 0, 0, 26],
  'eXIf',
  exif(orientation).slice(10),
  [0, 0, 0, 0],
];

describe('readMediaDimensions', () => {
  it.each([
    ['PNG', 'image/png', png(...IDAT)],
    ['向きが 1 の PNG', 'image/png', png(...pngExif(1), ...IDAT)],
    ['GIF', 'image/gif', bytes('GIF89a', [44, 1, 200, 0])],
    [
      'WebP（VP8X）',
      'image/webp',
      bytes('RIFF    WEBPVP8X', Array(8).fill(0), [43, 1, 0, 199, 0, 0]),
    ],
    [
      'WebP（VP8L）',
      'image/webp',
      bytes('RIFF    WEBPVP8L', [0, 0, 0, 0, 0x2f, 0x2b, 0xc1, 0x31, 0]),
    ],
    ['WebP（VP8）', 'image/webp', bytes('RIFF    WEBPVP8 ', Array(10).fill(0), [44, 1, 200, 0])],
    ['JPEG', 'image/jpeg', bytes([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0], SOF)],
    ['向きが 1 の JPEG', 'image/jpeg', bytes([0xff, 0xd8], exif(1), SOF)],
  ] as const)('%s の大きさを読む', (_, type, head) => {
    expect(readMediaDimensions(head, type)).toEqual({ width: 300, height: 200 });
  });

  it('横に倒して撮った JPEG は、縦横を入れ替える', () => {
    expect(readMediaDimensions(bytes([0xff, 0xd8], exif(6), SOF), 'image/jpeg')).toEqual({
      width: 200,
      height: 300,
    });
  });

  it('横に倒して撮った PNG は、縦横を入れ替える', () => {
    expect(readMediaDimensions(png(...pngExif(6), ...IDAT), 'image/png')).toEqual({
      width: 200,
      height: 300,
    });
  });

  it('Exif を持つ WebP は、向きの扱いがブラウザで違うため null', () => {
    const head = bytes('RIFF    WEBPVP8X', [0, 0, 0, 0, 0x08, 0, 0, 0, 43, 1, 0, 199, 0, 0]);
    expect(readMediaDimensions(head, 'image/webp')).toBeNull();
  });

  it('途中で切れているか、大きさが 0 なら null', () => {
    expect(readMediaDimensions(bytes([0xff, 0xd8, 0xff]), 'image/jpeg')).toBeNull();
    expect(readMediaDimensions(bytes(Array(24).fill(0)), 'image/png')).toBeNull();
  });
});
