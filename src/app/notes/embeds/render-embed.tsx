import type { ReactNode } from 'react';
import { HelloWorld } from '@/app/notes/embeds/hello-world';

/**
 * note の本文の `::name` に差し込む部品を、名前から選ぶ。知らない名前は null を返し、記法を文字列で
 * 出す。ほかの機能の部品を選べるよう、app の層に置く（ADR-0026 の規則 1）
 */
export const renderNoteEmbed = (name: string): ReactNode =>
  name === 'hello-world' ? <HelloWorld /> : null;
