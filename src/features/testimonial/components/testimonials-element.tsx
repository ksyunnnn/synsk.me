'use client';

import { useEffect } from 'react';

/**
 * `<synsk-testimonials>` のカスタム要素を定義する。口コミの文面はサーバが子要素として描き、この要素は
 * ブラウザで Shadow DOM を付けて `<slot>` で見せる。Shadow DOM を React が描く木の外に置くため、
 * ハイドレーションの突き合わせに入らない（#402 の試作）
 */
const TAG = 'synsk-testimonials';

const SHADOW =
  '<style>:host{display:block;border:1px solid currentColor;border-radius:8px;padding:16px}</style>' +
  '<slot></slot>';

const define = () => {
  if (customElements.get(TAG)) return;
  customElements.define(
    TAG,
    class extends HTMLElement {
      connectedCallback() {
        if (this.shadowRoot) return;
        // 固定の文字列だけを入れる。読み込んだ値は入れない
        this.attachShadow({ mode: 'open' }).innerHTML = SHADOW;
      }
    },
  );
};

export const TestimonialsElementDefinition = () => {
  useEffect(define, []);
  return null;
};
