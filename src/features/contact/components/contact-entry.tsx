'use client';

import type { ReactNode } from 'react';
import { recordContactOperation } from '@/features/contact/components/record-operation';
import { rememberResumePage } from '@/features/contact/components/resume-page';
import { contactHref, defaultKindOf, parseContactPage } from '@/features/contact/domain/contact';
import { CONTACT_OPERATIONS } from '@/features/contact/domain/contact-operation';

/**
 * 公開ページに置く、問い合わせ画面への入口（specs/006-contact の FR-001）。`page` は入口を置いた
 * ページの経路。見た目と言葉は呼び手が決める
 */
export const ContactEntry = ({
  page,
  className,
  children,
  ...rest
}: {
  page: string;
  className?: string;
  'aria-current'?: 'page';
  children: ReactNode;
}) => {
  const ref = parseContactPage(page);
  return (
    <a
      href={contactHref(page)}
      className={className}
      {...rest}
      onClick={() => {
        if (ref?.type === 'resume') rememberResumePage(page);
        recordContactOperation(CONTACT_OPERATIONS.entry, { page, kind: defaultKindOf(ref) });
      }}
    >
      {children}
    </a>
  );
};
