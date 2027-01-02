import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { mediaMarkOf } from '@/features/note/domain/note';
import { MarkdownBody } from '@/shared/components/markdown-body';
import { readImageAlt, readMarkdown, splitMarkdownImages } from '@/shared/domain/markdown';

/**
 * 本文の Markdown の読み方（src/shared/domain/markdown.ts）と描き方
 * （src/shared/components/markdown-body.tsx）。U4 の決定と specs/003-note/research.md の R11
 */

const KEY_A = '0b6f3c1e-1111-4222-8333-444455556666';
const KEY_B = '9a8b7c6d-2222-4333-8444-555566667777';

describe('readMarkdown', () => {
  it('画像の印のキーを、現れた順に重ねずに読む。参照の記法とリストの中の印も読む', () => {
    const body = [
      `![一枚目](media:${KEY_A} "ホバーの文")`,
      '',
      `- 文の中の ![二枚目][b] と ![一枚目](media:${KEY_A})`,
      '',
      `[b]: media:${KEY_B}`,
    ].join('\n');
    expect(readMarkdown(body).mediaKeys).toEqual([KEY_A, KEY_B]);
  });

  it('コードの中に書いた印、形の違うキー、ほかの URL の画像は読まない', () => {
    const body = [
      '```',
      `![コード](media:${KEY_A})`,
      '```',
      '',
      `\`![インライン](media:${KEY_B})\``,
      '',
      '![形が違う](media:1)',
      '',
      '![外](https://example.com/a.png)',
    ].join('\n');
    expect(readMarkdown(body).mediaKeys).toEqual([]);
  });

  it('URL だけの段落の URL を読み、文と並べた URL と http(s) でない URL は読まない', () => {
    const body = [
      'https://example.com/a',
      '',
      '前に文がある https://example.com/b',
      '',
      'ftp://example.com/c',
      '',
      '<https://example.com/d>',
      '',
      'https://example.com/a',
      '',
      '> https://example.com/e',
    ].join('\n');
    expect(readMarkdown(body).urlLines).toEqual(['https://example.com/a', 'https://example.com/e']);
  });

  it('URL だけの段落の URL を URL の形に揃え、表記の違う同じ URL を重ねない', () => {
    expect(readMarkdown('https://EXAMPLE.com/a\n\nhttps://example.com/a').urlLines).toEqual([
      'https://example.com/a',
    ]);
  });

  it('最初の文字列を持つ段落を、改行を空白にし、画像の代替テキストを除いて読む', () => {
    const body = ['# 見出し', '', `![代替](media:${KEY_A})`, '', '一行目\n二行目 **強調**'].join(
      '\n',
    );
    expect(readMarkdown(body).firstParagraph).toBe('一行目 二行目 強調');
    expect(readMarkdown('# 見出しだけ').firstParagraph).toBeNull();
  });

  it('画像のすぐ下の行のキャプションは、最初の段落として読まない', () => {
    const body = [`![代替](media:${KEY_A})`, '*キャプション*', '', '本文の一行目'].join('\n');
    expect(readMarkdown(body).firstParagraph).toBe('本文の一行目');
    expect(readMarkdown(body).mediaKeys).toEqual([KEY_A]);
  });

  it('外の URL の画像のすぐ下の行のキャプションも、最初の段落として読まない。画像の印のキーには含めない', () => {
    const body = [
      '![外の図](https://example.com/a.png)',
      '*キャプション*',
      '',
      '本文の一行目',
    ].join('\n');
    expect(readMarkdown(body).firstParagraph).toBe('本文の一行目');
    expect(readMarkdown(body).mediaKeys).toEqual([]);
  });

  it('空行を挟んだ強調の行と、画像と同じ行の強調は、キャプションでなく段落として読む', () => {
    expect(readMarkdown(`![代替](media:${KEY_A})\n\n*斜体の段落*`).firstParagraph).toBe(
      '斜体の段落',
    );
    expect(readMarkdown(`![代替](media:${KEY_A}) *同じ行*`).firstParagraph).toBe('同じ行');
  });

  it('記法の段落を、最初の段落として読まない', () => {
    expect(readMarkdown('::hello-world\n\n本文の一行目').firstParagraph).toBe('本文の一行目');
    expect(readMarkdown('::quote /about#works\n\n本文の一行目').firstParagraph).toBe(
      '本文の一行目',
    );
  });

  it('記法に似た文は、最初の段落として読む', () => {
    const text = '::before と ::after で飾りを付ける方法を書く。';
    expect(readMarkdown(`${text}\n\n二つ目`).firstParagraph).toBe(text);
  });

  it('記法の名前と値を、リストの中も含めて現れた順に読む', () => {
    expect(readMarkdown('::quote /a\n\n- ::hello-world\n\n::before は文').embeds).toEqual([
      { name: 'quote', argument: '/a' },
      { name: 'hello-world', argument: null },
    ]);
  });
});

/**
 * 描いた HTML。React が `<img>` ごとに足す `<link rel="preload">` は、この部品の出力でないため除く
 */
const render = (
  body: string,
  renderUrlLine?: (url: string) => ReactNode,
  renderEmbed?: (name: string, path: string | null) => ReactNode,
) =>
  renderToStaticMarkup(
    createElement(MarkdownBody, {
      body,
      mediaSrc: (key) => (key === KEY_B ? null : `/notes/n/media/${key}`),
      renderUrlLine,
      renderEmbed,
    }),
  ).replace(/<link rel="preload" as="image" href="[^"]*"\/>/g, '');

/** 外のサイトへのリンク */
const link = (url: string, text = url) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;

describe('splitMarkdownImages', () => {
  const KEY = '11111111-1111-4111-8111-111111111111';
  const source = { kind: 'media', key: KEY };

  it('続けて置いた画像を 1 組にし、間の文章と書いた順に分ける', () => {
    const body = `始まり\n\n![図 1](media:${KEY} "ホバー")\n*説明*\n\n![図 2](https://example.com/a.png)\n\n## 見出し\n\n終わり`;
    expect(splitMarkdownImages(body)).toEqual([
      { kind: 'text', body: '始まり' },
      {
        kind: 'images',
        images: [
          { source, alt: '図 1', title: 'ホバー', caption: { text: '説明', body: '*説明*' } },
          {
            source: { kind: 'external', url: 'https://example.com/a.png' },
            alt: '図 2',
            title: null,
            caption: null,
          },
        ],
      },
      { kind: 'text', body: '## 見出し\n\n終わり' },
    ]);
  });

  it('キャプションの書式を残し、参照の記法の定義も引ける', () => {
    const caption = '*出典: [記事][a] と `code`*';
    expect(splitMarkdownImages(`![図](media:${KEY})\n${caption}\n\n[a]: /x`)).toEqual([
      {
        kind: 'images',
        images: [
          {
            source,
            alt: '図',
            title: null,
            caption: { text: '出典: 記事 と code', body: `${caption}\n\n[a]: /x` },
          },
        ],
      },
    ]);
  });

  it('字下げして書いたリストの、最初の行の字下げを落とさない', () => {
    expect(splitMarkdownImages('文\n\n  - a\n  - b')).toEqual([
      { kind: 'text', body: '文\n\n  - a\n  - b' },
    ]);
  });

  it('画像の後の短い段落は、文章のまま残す', () => {
    expect(splitMarkdownImages(`![図](media:${KEY})\n\n短い文`)).toEqual([
      { kind: 'images', images: [{ source, alt: '図', title: null, caption: null }] },
      { kind: 'text', body: '短い文' },
    ]);
  });

  it('コードの中の印は画像にせず、参照の記法の定義はどの文章からも引ける', () => {
    const code = `\`\`\`\n![図](media:${KEY})\n\`\`\``;
    expect(
      splitMarkdownImages(`${code}\n\n![図][a]\n\n[文][b]\n\n[a]: media:${KEY}\n[b]: /x`),
    ).toEqual([
      { kind: 'text', body: `${code}\n\n[a]: media:${KEY}\n\n[b]: /x` },
      { kind: 'images', images: [{ source, alt: '図', title: null, caption: null }] },
      { kind: 'text', body: `[文][b]\n\n[a]: media:${KEY}\n\n[b]: /x` },
    ]);
  });
});

describe('readImageAlt', () => {
  it.each([
    ['写真', '写真', null],
    ['写真|small', '写真', 'small'],
    ['写真|medium', '写真', 'medium'],
    ['写真 | large ', '写真', 'large'],
    ['|small', '', 'small'],
    ['A|B', 'A|B', null],
    ['写真|small の例', '写真|small の例', null],
  ])('%s を、読み上げる文と大きさに分ける', (text, alt, size) => {
    expect(readImageAlt(text)).toEqual({ alt, size });
  });

  it('大きさの指定を、描いた画像と画像の一覧の代替テキストに出さない', () => {
    const body = `![写真|small](media:${KEY_A})`;
    expect(render(body)).toContain('alt="写真" data-size="small"');
    expect(splitMarkdownImages(body)).toMatchObject([{ images: [{ alt: '写真' }] }]);
  });
});

describe('MarkdownBody', () => {
  it('画像だけの段落を figure で出す。題の欄は title にし、キャプションにしない', () => {
    expect(render(`![代替](media:${KEY_A} "ホバーの文")`)).toBe(
      `<figure><img src="/notes/n/media/${KEY_A}" alt="代替" title="ホバーの文"/></figure>`,
    );
  });

  it('画像のすぐ下の行の強調を figcaption にする。題の欄と並べて書ける', () => {
    expect(render(`![代替](media:${KEY_A})\n*キャプション*`)).toBe(
      `<figure><img src="/notes/n/media/${KEY_A}" alt="代替"/><figcaption>キャプション</figcaption></figure>`,
    );
    expect(render(`![代替](media:${KEY_A} "ホバーの文")\n_キャプション_`)).toBe(
      `<figure><img src="/notes/n/media/${KEY_A}" alt="代替" title="ホバーの文"/><figcaption>キャプション</figcaption></figure>`,
    );
  });

  it('強制改行の後のキャプションと、キャプションの中の書式も描く', () => {
    expect(render(`![代替](media:${KEY_A})  \n*[出典](https://example.com/) の図*`)).toBe(
      `<figure><img src="/notes/n/media/${KEY_A}" alt="代替"/><figcaption>${link('https://example.com/', '出典')} の図</figcaption></figure>`,
    );
  });

  it('空行を挟んだ強調・画像と同じ行の強調・強調でない行は、キャプションにしない', () => {
    expect(render(`![代替](media:${KEY_A})\n\n*斜体*`)).toBe(
      `<figure><img src="/notes/n/media/${KEY_A}" alt="代替"/></figure>\n<p><em>斜体</em></p>`,
    );
    expect(render(`![代替](media:${KEY_A}) *同じ行*`)).toBe(
      `<p><img src="/notes/n/media/${KEY_A}" alt="代替"/> <em>同じ行</em></p>`,
    );
    expect(render(`![代替](media:${KEY_A})\n**太字**`)).toBe(
      `<p><img src="/notes/n/media/${KEY_A}" alt="代替"/>\n<strong>太字</strong></p>`,
    );
    expect(render(`![代替](media:${KEY_A})\n*強調* と文`)).toBe(
      `<p><img src="/notes/n/media/${KEY_A}" alt="代替"/>\n<em>強調</em> と文</p>`,
    );
  });

  it('note の編集の画面が示す印は、ホバーの文とキャプションの両方を持つ画像になる', () => {
    expect(render(mediaMarkOf(KEY_A))).toBe(
      `<figure><img src="/notes/n/media/${KEY_A}" alt="代替テキスト" title="ホバーで出す文"/><figcaption>キャプション</figcaption></figure>`,
    );
  });

  it('出さない画像は、キャプションごと描かない', () => {
    expect(render(`![代替](media:${KEY_B} "ホバーの文")\n*キャプション*`)).toBe('');
    expect(render(`前 ![代替](media:${KEY_B}) 後`)).toBe('<p>前  後</p>');
  });

  it('文の中の画像はキャプションを持たない img で出し、題の欄は title にする', () => {
    expect(render(`前 ![代替](media:${KEY_A} "ホバーの文") 後`)).toBe(
      `<p>前 <img src="/notes/n/media/${KEY_A}" alt="代替" title="ホバーの文"/> 後</p>`,
    );
  });

  /** 外の URL の画像の属性。遅れて読み、参照元のページの URL を画像のサーバへ送らない */
  const EXTERNAL = 'loading="lazy" decoding="async" referrerPolicy="no-referrer"';

  it('http と https の外の URL の画像を img で出し、画像だけの段落は figure にしてキャプションを付ける', () => {
    expect(render('![外の図](https://example.com/a.png "ホバーの文")\n*キャプション*')).toBe(
      `<figure><img src="https://example.com/a.png" alt="外の図" title="ホバーの文" ${EXTERNAL}/><figcaption>キャプション</figcaption></figure>`,
    );
    expect(render('![](https://example.com/a.png)')).toBe(
      `<figure><img src="https://example.com/a.png" alt="" ${EXTERNAL}/></figure>`,
    );
    expect(render('前 ![外](http://example.com/a.png) 後')).toBe(
      `<p>前 <img src="http://example.com/a.png" alt="外" ${EXTERNAL}/> 後</p>`,
    );
    expect(render('![外][x]\n*キャプション*\n\n[x]: https://example.com/a.png')).toBe(
      `<figure><img src="https://example.com/a.png" alt="外" ${EXTERNAL}/><figcaption>キャプション</figcaption></figure>`,
    );
  });

  it('http と https でない URL と相対の URL の画像は、読みに行かず代替テキストで出し、キャプションにしない', () => {
    for (const url of [
      'javascript:alert(1)',
      'data:image/png;base64,AAAA',
      'ftp://example.com/a.png',
      '/a.png',
      'a.png',
      '//example.com/a.png',
    ]) {
      expect(render(`![代替](${url})`)).toBe('<p>代替</p>');
      expect(render(`![代替](${url})\n*キャプション*`)).toBe('<p>代替\n<em>キャプション</em></p>');
    }
  });

  it('生の HTML を要素にせず、文字列で出す', () => {
    const html = render('<script>alert(1)</script>\n\n文の中の <b>太字</b>');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('リンクの危ないスキームを空にする', () => {
    expect(render('[押す](javascript:alert(1))')).toBe('<p><a href="">押す</a></p>');
  });

  it('URL だけの段落を renderUrlLine で描き、渡さなければリンクで出す', () => {
    const card = (url: string) => createElement('aside', null, `カード ${url}`);
    expect(render('https://example.com/a', card)).toBe(
      '<aside>カード https://example.com/a</aside>',
    );
    expect(render('https://example.com/a')).toBe(`<p>${link('https://example.com/a')}</p>`);
    expect(render('文と https://example.com/a', card)).toBe(
      `<p>文と ${link('https://example.com/a')}</p>`,
    );
  });

  it('文の中の URL をリンクにし、続く日本語・句読点・対の無い閉じ括弧を含めない', () => {
    const a = link('https://example.com/a');
    expect(render('詳細はhttps://example.com/a。続き')).toBe(`<p>詳細は${a}。続き</p>`);
    expect(render('（https://example.com/a）と (https://example.com/a).')).toBe(
      `<p>（${a}）と (${a}).</p>`,
    );
    expect(render('**https://example.com/a** と https://example.com/b_(c)')).toBe(
      `<p><strong>${a}</strong> と ${link('https://example.com/b_(c)')}</p>`,
    );
    expect(render('https://example.com/a\nhttps://example.com/b')).toBe(
      `<p>${a}\n${link('https://example.com/b')}</p>`,
    );
  });

  it('コードとリンクの中の URL、http(s) でない URL は自動でリンクにしない', () => {
    expect(render('文 `https://example.com/a`')).toBe(
      '<p>文 <code>https://example.com/a</code></p>',
    );
    expect(render('[**https://example.com/a**](/notes)')).toBe(
      '<p><a href="/notes"><strong>https://example.com/a</strong></a></p>',
    );
    expect(render('文 ftp://example.com/a と https://')).toBe(
      '<p>文 ftp://example.com/a と https://</p>',
    );
  });

  it('外のサイトへのリンクは別のタブで、サイトの中のリンクは同じタブで開く', () => {
    expect(render('[外](https://example.com/)')).toBe(
      `<p>${link('https://example.com/', '外')}</p>`,
    );
    expect(render('文 https://synsk.me/notes')).toBe(
      '<p>文 <a href="https://synsk.me/notes">https://synsk.me/notes</a></p>',
    );
  });

  it('リストと引用の中の URL だけの段落と画像だけの段落も、読む側と同じに描く。詰めたリストを含む', () => {
    const card = (url: string) => createElement('aside', null, `カード ${url}`);
    expect(render('- https://example.com/a', card)).toBe(
      '<ul>\n<li>\n<aside>カード https://example.com/a</aside>\n</li>\n</ul>',
    );
    expect(render('> https://example.com/a', card)).toBe(
      '<blockquote>\n<aside>カード https://example.com/a</aside>\n</blockquote>',
    );
    expect(render(`- ![代替](media:${KEY_A})\n  *キャプション*`)).toBe(
      `<ul>\n<li>\n<figure><img src="/notes/n/media/${KEY_A}" alt="代替"/><figcaption>キャプション</figcaption></figure>\n</li>\n</ul>`,
    );
    expect(render('- 文と https://example.com/a', card)).toBe(
      `<ul>\n<li>文と ${link('https://example.com/a')}</li>\n</ul>`,
    );
    expect(render('- https://example.com/a\n  - 下の項目', card)).toBe(
      '<ul>\n<li>\n<aside>カード https://example.com/a</aside>\n<ul>\n<li>下の項目</li>\n</ul>\n</li>\n</ul>',
    );
    expect(render(`- ![代替](media:${KEY_A})\n  *キャプション*\n  - 下の項目`)).toContain(
      '<figcaption>キャプション</figcaption>',
    );
    expect(readMarkdown('- https://example.com/a\n  - 下の項目').urlLines).toEqual([
      'https://example.com/a',
    ]);
  });

  it('出さない画像だけの項目は、項目ごと描かない', () => {
    expect(render(`- ![代替](media:${KEY_B})\n- 残る`)).toBe('<ul>\n\n<li>残る</li>\n</ul>');
  });

  it('autolink だけの段落はカードにせず、リンクで出す。形の違う印は代替テキストで出す', () => {
    const card = (url: string) => createElement('aside', null, `カード ${url}`);
    expect(render('<https://example.com/a>', card)).toBe(`<p>${link('https://example.com/a')}</p>`);
    expect(render('![形が違う](media:1)')).toBe('<p>形が違う</p>');
  });

  it('記法だけの段落を renderEmbed で描く。リストと引用の中の記法も描く', () => {
    const embed = (name: string) => createElement('aside', null, `部品 ${name}`);
    expect(render('::hello-world', undefined, embed)).toBe('<aside>部品 hello-world</aside>');
    expect(render('  ::hello-world  ', undefined, embed)).toBe('<aside>部品 hello-world</aside>');
    expect(render('- ::a-1', undefined, embed)).toBe(
      '<ul>\n<li>\n<aside>部品 a-1</aside>\n</li>\n</ul>',
    );
    expect(render('> ::a-1', undefined, embed)).toBe(
      '<blockquote>\n<aside>部品 a-1</aside>\n</blockquote>',
    );
  });

  it('記法の後ろに書いた値を renderEmbed に渡す。書かなければ null を渡す', () => {
    const embed = (name: string, path: string | null) =>
      createElement('aside', null, `${name} ${path ?? 'なし'}`);
    expect(render('::quote /about#works', undefined, embed)).toBe(
      '<aside>quote /about#works</aside>',
    );
    expect(render('::quote', undefined, embed)).toBe('<aside>quote なし</aside>');
    expect(render('::quote あ い', undefined, embed)).toBe('<aside>quote あ い</aside>');
    expect(render('::quote https://example.com/', undefined, embed)).toBe(
      '<aside>quote https://example.com/</aside>',
    );
  });

  it('何も出さない記法だけの項目と引用は、外側ごと描かない', () => {
    const nothing = () => false;
    expect(render('- ::quote /a\n- 残る', undefined, nothing)).toBe('<ul>\n\n<li>残る</li>\n</ul>');
    expect(render('> ::quote /a', undefined, nothing)).toBe('');
    expect(render('> - ::quote /a', undefined, nothing)).toBe('');
    expect(render('> ::quote /a\n>\n> 残る', undefined, nothing)).toContain('<p>残る</p>');
  });

  it('名前に合う部品が無い記法と、renderEmbed を渡さないときの記法は、文字列の段落で出す', () => {
    expect(render('::unknown', undefined, () => null)).toBe('<p>::unknown</p>');
    expect(render('::hello-world')).toBe('<p>::hello-world</p>');
  });

  it('文の中の記法、形の違う名前、書式を含む行は、記法として扱わない', () => {
    const embed = (name: string) => createElement('aside', null, `部品 ${name}`);
    expect(render('文と ::hello-world', undefined, embed)).toBe('<p>文と ::hello-world</p>');
    expect(render('::Hello', undefined, embed)).toBe('<p>::Hello</p>');
    expect(render('::1a', undefined, embed)).toBe('<p>::1a</p>');
    expect(render('::a b', undefined, embed)).toBe('<p>::a b</p>');
    expect(render('::a\n::b', undefined, embed)).toBe('<p>::a\n::b</p>');
    expect(render('**::a**', undefined, embed)).toBe('<p><strong>::a</strong></p>');
  });

  it('コードとして書いた記法は、文字列で出す', () => {
    const embed = (name: string) => createElement('aside', null, `部品 ${name}`);
    expect(render('`::hello-world`', undefined, embed)).toBe('<p><code>::hello-world</code></p>');
  });
});
