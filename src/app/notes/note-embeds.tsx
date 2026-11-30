import type { ReactNode } from 'react';
import { TestimonialsEmbed } from '@/features/testimonial/components/testimonials-embed';

/** note の本文の `::name` に差し込む部品。知らない名前は null を返し、記法を文字列で出す */
export const renderNoteEmbed = (name: string): ReactNode =>
  name === 'testimonials' ? <TestimonialsEmbed /> : null;
