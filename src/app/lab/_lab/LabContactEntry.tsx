'use client';

import { usePathname } from 'next/navigation';
import { ContactEntry } from '@/features/contact/components/contact-entry';

/** 開いている実験ページから来たと分かる、問い合わせの入口。画面の下に固定した帯に隠れないよう、上に重ねる */
export const LabContactEntry = () => (
  <ContactEntry page={usePathname()} className="relative z-50">
    contact
  </ContactEntry>
);
