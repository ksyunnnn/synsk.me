'use client';

import { useSelectedLayoutSegments } from 'next/navigation';
import { ContactEntry } from '@/features/contact/components/contact-entry';
import { routes } from '@/shared/routes';

/**
 * 開いている実験ページから来たと分かる、問い合わせの入口。短い URL（next.config.js の rewrites）で
 * 開いても実験ページの経路になるよう、URL ではなく layout の下の segment から作る。lab の layout に直接
 * 置く。画面の下に固定した帯に隠れないよう、上に重ねる
 */
export const LabContactEntry = () => (
  <ContactEntry page={routes.labPage(...useSelectedLayoutSegments())} className="relative z-50">
    contact
  </ContactEntry>
);
