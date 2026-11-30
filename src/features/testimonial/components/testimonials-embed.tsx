import { TestimonialsElementDefinition } from '@/features/testimonial/components/testimonials-element';

/** 見本の口コミ。保存先を作るまで、本文の `::testimonials` にこれを出す（#402） */
const SAMPLE_TESTIMONIALS = [
  { id: 1, name: '元同僚', body: '設計の相談がしやすい人でした。' },
  { id: 2, name: '案件のクライアント', body: '仕事が丁寧で速い。' },
];

/** note の本文の `::testimonials` に差し込む口コミの一覧 */
export const TestimonialsEmbed = () => (
  <synsk-testimonials>
    <ul className="flex flex-col gap-2">
      {SAMPLE_TESTIMONIALS.map((t) => (
        <li key={t.id}>
          <p>{t.body}</p>
          <p className="text-sm text-muted-foreground">{t.name}</p>
        </li>
      ))}
    </ul>
    <TestimonialsElementDefinition />
  </synsk-testimonials>
);
