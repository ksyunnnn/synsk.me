'use server';

import { headers } from 'next/headers';
import { resolveContactPage } from '@/app/contact/_resolve-page';
import type { ContactResult } from '@/features/contact/application/send-contact';
import { submitContactForm } from '@/features/contact/server/contact';

/** 相談か感想を送る（specs/006-contact/contracts/contact.md）。ログインを求めない */
export const sendContactAction = async (
  _previous: ContactResult | null,
  formData: FormData,
): Promise<ContactResult> => submitContactForm(formData, await headers(), resolveContactPage);
