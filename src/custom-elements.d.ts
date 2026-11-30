import type { DetailedHTMLProps, HTMLAttributes } from 'react';

/** サイトが定義するカスタム要素の JSX の型 */
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'synsk-hello-world': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}
