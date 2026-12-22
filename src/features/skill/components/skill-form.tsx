'use client';

import { useActionState, useId } from 'react';
import {
  SKILL_ROLE_LABELS,
  SKILL_ROLES,
  SKILL_UID_FIELD,
  type SkillField,
  type SkillFieldError,
  type SkillFormResult,
  type SkillFormValues,
} from '@/features/skill/domain/skill';
import {
  LinkedProjectsField,
  type LinkedProject,
} from '@/features/skill/components/linked-projects';
import { InputField, SelectField } from '@/shared/components/field';
import { useDetailForm } from '@/shared/components/detail-sheet';
import { FormActions } from '@/shared/components/form-actions';
import {
  FORBIDDEN_INPUT_MESSAGE,
  FormAlert,
  INVALID_INPUT_MESSAGE,
} from '@/shared/components/form-alert';
import { SubmitButton } from '@/shared/components/submit-button';
import { DraftConflict, useDraft } from '@/shared/components/drafts';
import { formStateOf } from '@/shared/domain/action-result';
import { ReturnQueryField } from '@/shared/components/return-query-field';

/**
 * スキルを登録する・編集するフォーム。上書きの経験年数は年と月で入れる（FR-034）。
 * Server Action は props で受け取り、`server/` を読み込まない（ADR-0026 の依存の向き 3）
 */

type Props = {
  action: (state: SkillFormResult | null, formData: FormData) => Promise<SkillFormResult>;
  initialValues: SkillFormValues;
  /** 編集するスキルの uid。持てば編集のフォーム */
  skillUid?: string;
  /** 基盤に選べるスキル（`parentCandidatesOf`）。名前の順 */
  parentOptions: { id: number; name: string }[];
  /** ほかのスキルの基盤か。基盤なら、役割と基盤を選べない（FR-031） */
  hasChildren?: boolean;
  /** 編集のフォームで、つながる実績と、実績の画面で時系列に見るリンク */
  linked?: { projects: LinkedProject[]; timeline: string };
};

const ERROR_MESSAGES: Record<SkillField, Partial<Record<SkillFieldError, string>>> = {
  name: {
    missing: '名前を入力してください',
    'name-taken': '大文字と小文字だけが違う名前のスキルが、ほかにあります',
  },
  overrideYears: { invalid: '年は 0 以上の整数で入力してください' },
  overrideMonths: { invalid: '月は 0 から 11 の整数で入力してください' },
  role: {
    invalid: '役割を選び直してください',
    'has-children': 'このスキルを基盤にしているスキルがあるため、役割を持てません',
  },
  parentId: {
    'parent-invalid': '基盤を選び直してください。基盤も役割も持たないスキルだけを選べます',
    'has-children': 'このスキルを基盤にしているスキルがあるため、基盤を持てません',
  },
  unlinkedProjects: {},
};

/** 項目の名前。直しかけと、別の画面で保存された値の違いを知らせるのに使う */
const LABELS = {
  name: '名前',
  overrideYears: '経験年数の上書きの年',
  overrideMonths: '経験年数の上書きのか月',
  role: '役割',
  parentId: '基盤',
  unlinkedProjects: 'つながる実績',
};

/** 基盤のスキルで、役割と基盤を選べない理由（FR-031） */
const BASE_LOCK_NOTE = 'このスキルを基盤にしているスキルがあるため、役割と基盤は選べません';

export const SkillForm = ({
  action,
  initialValues,
  skillUid,
  parentOptions,
  hasChildren = false,
  linked,
}: Props) => {
  const [result, formAction, isPending] = useActionState(action, null);
  const lockNoteId = useId();
  // 詳細のペインに置かれたら、保存のボタンをペインの上の行に任せる
  const detailForm = useDetailForm(isPending);
  // 保存せずに別の 1 件を選んでも、直しかけを残す（#366 の「直しかけの扱い」）
  const draft = useDraft(`skill:${skillUid ?? 'new'}`, initialValues, result, LABELS);
  const { values, errors } = formStateOf(result, draft.values);
  const errorOf = (field: SkillField) => {
    const reason = errors[field];
    return reason ? ERROR_MESSAGES[field][reason] : undefined;
  };

  return (
    <form
      key={draft.formKey}
      action={formAction}
      {...detailForm}
      className="flex flex-col gap-6"
      {...draft.bind}
    >
      <DraftConflict conflict={draft.conflict} noun="スキル" />
      {skillUid !== undefined && (
        <>
          <input type="hidden" name={SKILL_UID_FIELD} value={skillUid} />
          <ReturnQueryField />
        </>
      )}
      {result?.status === 'forbidden' && <FormAlert>{FORBIDDEN_INPUT_MESSAGE}</FormAlert>}
      {result?.status === 'invalid' && <FormAlert>{INVALID_INPUT_MESSAGE}</FormAlert>}
      <InputField
        name="name"
        label="名前"
        defaultValue={values.name}
        autoComplete="off"
        error={errorOf('name')}
      />
      {/* 基盤のスキルでは、まとめて選べなくし、理由を 1 度だけ出す。選べない欄は送られず、空（持たない）
          として保存する。基盤には空が正しい値 */}
      <fieldset
        disabled={hasChildren}
        aria-describedby={hasChildren ? lockNoteId : undefined}
        className="flex flex-col gap-6"
      >
        <legend className="sr-only">分類</legend>
        {hasChildren && (
          <p id={lockNoteId} className="text-sm text-dash-text-secondary">
            {BASE_LOCK_NOTE}
          </p>
        )}
        <SelectField
          name="role"
          label="役割"
          hint={
            skillUid === undefined
              ? '基盤（Cloudflare・AWS など、複数の製品を提供するもの）を登録するときは「なし」のままにします'
              : undefined
          }
          // 基盤になっているスキルは役割と基盤を持てず、止めた欄は送られない。直しかけの値を出さない
          defaultValue={hasChildren ? '' : values.role}
          error={errorOf('role')}
        >
          <option value="">なし</option>
          {SKILL_ROLES.map((role) => (
            <option key={role} value={role}>
              {SKILL_ROLE_LABELS[role]}
            </option>
          ))}
        </SelectField>
        <SelectField
          name="parentId"
          label="基盤"
          hint={hasChildren ? undefined : '選べるのは、基盤も役割も持たないスキルです'}
          defaultValue={hasChildren ? '' : values.parentId}
          error={errorOf('parentId')}
        >
          <option value="">なし</option>
          {parentOptions.map((option) => (
            <option key={option.id} value={String(option.id)}>
              {option.name}
            </option>
          ))}
        </SelectField>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="font-bold">経験年数の上書き</legend>
        <p className="text-sm text-dash-text-secondary">
          空にすると、このスキルをつないだ実績の期間から求めます
        </p>
        <div className="grid grid-cols-2 gap-4">
          <InputField
            name="overrideYears"
            label="年"
            inputMode="numeric"
            defaultValue={values.overrideYears}
            autoComplete="off"
            error={errorOf('overrideYears')}
          />
          <InputField
            name="overrideMonths"
            label="か月"
            inputMode="numeric"
            defaultValue={values.overrideMonths}
            autoComplete="off"
            error={errorOf('overrideMonths')}
          />
        </div>
      </fieldset>
      {linked && (
        <LinkedProjectsField
          name="unlinkedProjects"
          projects={linked.projects}
          defaultValue={values.unlinkedProjects}
          timeline={linked.timeline}
        />
      )}
      {!detailForm && (
        <FormActions>
          <SubmitButton className="rounded-full bg-dash-accent px-5 py-2 text-dash-small font-medium text-dash-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-focus">
            {skillUid === undefined ? '登録する' : '保存する'}
          </SubmitButton>
        </FormActions>
      )}
    </form>
  );
};
