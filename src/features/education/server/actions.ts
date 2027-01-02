'use server';

import 'server-only';

import { redirect } from 'next/navigation';
import {
  deleteEducation as deleteEducationUseCase,
  editEducation as editEducationUseCase,
  registerEducation as registerEducationUseCase,
} from '@/features/education/application/save-education';
import {
  EDUCATION_FIELDS,
  EDUCATION_UID_FIELD,
  type EducationFormResult,
} from '@/features/education/domain/education';
import { createEducationRepository } from '@/features/education/server/queries';
import { findIdByUid } from '@/shared/domain/uid';
import { getCurrentAuthor } from '@/shared/server/author';
import { readString, readValues } from '@/shared/server/form-data';
import { RETURN_QUERY_FIELD } from '@/shared/domain/search-param';
import { routes } from '@/shared/routes';

/**
 * 学歴のフォームが呼ぶ Server Action。何より先にオーナーであることを確かめる（ADR-0036）。
 * オーナーでなければ、入力した値を返さない
 */

/** フォームの uid が指す学歴の id。無い uid なら null。オーナーの確認の後に呼ぶ */
const resolveEducation = async (formData: FormData) => {
  const educations = await createEducationRepository();
  const uid = readString(formData, EDUCATION_UID_FIELD);
  const id = await findIdByUid(educations, uid);
  return { educations, uid, id };
};

export const registerEducation = async (
  _state: EducationFormResult | null,
  formData: FormData,
): Promise<EducationFormResult> => {
  const outcome = await registerEducationUseCase(
    await createEducationRepository(),
    await getCurrentAuthor(),
    readValues(formData, EDUCATION_FIELDS),
  );
  if (outcome.status === 'registered')
    redirect(routes.dash.educations.selected(outcome.uid, { notice: 'saved' }));
  return outcome;
};

export const editEducation = async (
  _state: EducationFormResult | null,
  formData: FormData,
): Promise<EducationFormResult> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { educations, id } = await resolveEducation(formData);
  if (id === null) redirect(routes.dash.educations.list);
  const outcome = await editEducationUseCase(
    educations,
    author,
    id,
    readValues(formData, EDUCATION_FIELDS),
  );
  // 保存した 1 件を選んだ一覧へ戻る（#366 の明文化）。更新日時を持たないので、印の値に保存した
  // 時刻を入れ、画面が保存のたびに知らせとフォームを置き直せるようにする
  if (outcome.status === 'saved')
    redirect(
      routes.dash.educations.selected(readString(formData, EDUCATION_UID_FIELD), {
        notice: 'saved',
        noticeValue: String(Date.now()),
        returnQuery: readString(formData, RETURN_QUERY_FIELD),
      }),
    );
  if (outcome.status === 'not-found') redirect(routes.dash.educations.list);
  return outcome;
};

export const deleteEducation = async (
  _state: { status: 'forbidden' } | null,
  formData: FormData,
): Promise<{ status: 'forbidden' }> => {
  const author = await getCurrentAuthor();
  if (!author) return { status: 'forbidden' };
  const { educations, id } = await resolveEducation(formData);
  if (id === null) redirect(routes.dash.educations.list);
  const outcome = await deleteEducationUseCase(educations, author, id);
  if (outcome.status === 'forbidden') return { status: 'forbidden' };
  redirect(`${routes.dash.educations.list}?deleted=1`);
};
