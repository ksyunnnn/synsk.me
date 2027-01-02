'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState, type ReactNode } from 'react';
import {
  OPENED_UPDATED_AT_FIELD,
  PROJECT_UID_FIELD,
  dropDeletedImages,
  type ProjectField,
  type ProjectFieldError,
  type ProjectFormResult,
  type ProjectFormValues,
} from '@/features/project/domain/project';
import { ProjectImageListField } from '@/features/project/components/project-image-list-field';
import { InputField, TextareaField } from '@/shared/components/field';
import { MediaAttachTextareaField } from '@/shared/components/media-attach-textarea-field';
import type { MediaFormResult, MediaStorageKey } from '@/shared/domain/media';
import { routes } from '@/shared/routes';
import {
  FORBIDDEN_INPUT_MESSAGE,
  FormAlert,
  INVALID_INPUT_MESSAGE,
} from '@/shared/components/form-alert';
import { MaskingField } from '@/shared/components/masking-field';
import { OrganizationNameFields } from '@/shared/components/organization-name-fields';
import { PERIOD_FIELD_MESSAGES } from '@/shared/components/period-field-messages';
import { SiteStatusField } from '@/shared/components/site-status-field';
import { formStateOf } from '@/shared/domain/action-result';
import { DraftConflict, useDraft } from '@/shared/components/drafts';
import { useDetailForm } from '@/shared/components/detail-sheet';
import { FormActions } from '@/shared/components/form-actions';
import { PROJECT_KINDS, PROJECT_KIND_LABELS } from '@/shared/domain/project-kind';
import {
  PROJECT_RESPONSIBILITIES,
  PROJECT_RESPONSIBILITY_LABELS,
} from '@/shared/domain/project-responsibility';
import { FormGroup, SettingsGroup } from '@/shared/components/form-group';
import { SubmitButton } from '@/shared/components/submit-button';
import { TokenField } from '@/shared/components/token-field';
import { ReturnQueryField } from '@/shared/components/return-query-field';

/**
 * 実績を登録する・編集するフォーム（specs/001-career-and-project/contracts/dash.md）。
 *
 * Server Action は props で受け取る。このファイルは `server/` を読み込まない
 * （ADR-0026 の依存の向き 3）。`useActionState` に渡した Server Action は、JavaScript なしでも
 * フォームの送信で動く。失敗の結果は送られた値を持ち、入力を消さずに理由を示す。
 *
 * 入力の決まりはサーバで確かめ、誤りを文言で返す。`required` を付けない。ブラウザが送信を
 * 止めると、どの項目の何が合わないかを同じ形で伝えられないため。
 *
 * 組織名は、登録した組織の名前を選択肢に出す、ネイティブの `<datalist>` の入力にする（plan.md の U3）。
 */

type ProjectFormAction = (
  state: ProjectFormResult | null,
  formData: FormData,
) => Promise<ProjectFormResult>;

type Props = {
  action: ProjectFormAction;
  initialValues: ProjectFormValues;
  /** 組織名の選択肢。登録した組織の名前（FR-002） */
  organizationNames: string[];
  /** つなげるスキルの選択肢（FR-032） */
  /** スキルの候補。`group` があれば、まとまりごとに分けて出す */
  skillOptions: { id: number; name: string; group?: string }[];
  /** 編集する実績。持てば編集のフォームで、識別子の入力と、楽観ロックの値を送る */
  project?: {
    uid: string;
    updatedAt: string;
    isMasked: boolean;
    /** この実績の画像の置き場のキー。本文のプレビューが出し、並べる画像に選べる画像 */
    mediaStorageKeys?: string[];
  };
  /** 本文に落とした・貼った画像を足す Server Action。編集のフォームだけが持つ */
  attachMedia?: (
    formData: FormData,
  ) => Promise<{ status: 'added'; storageKey: string } | MediaFormResult>;
  /** 本文のプレビューの中身。渡さなければ本文の Markdown だけを描く */
  renderBodyPreview?: (
    body: string,
    mediaSrc: (storageKey: MediaStorageKey) => string | null,
  ) => ReactNode;
  /**
   * 本文の入力のすぐ下に置く画像の区画。編集のときだけ渡す。区画は `<form>` と name のある入力を
   * 持たない（src/features/project/components/project-media-section.tsx）
   */
  mediaSection?: ReactNode;
};

const ERROR_MESSAGES: Record<ProjectField, Partial<Record<ProjectFieldError, string>>> = {
  organizationName: { missing: '組織名を入力してください' },
  organizationNameMasked: {
    'masked-name-required':
      '秘匿化するには、組織の秘匿化した組織名が要ります。秘匿化した組織名を入力してください',
  },
  kinds: { missing: '種類を選んでください', invalid: '種類を選んでください' },
  responsibilities: { invalid: '担当を選び直してください' },
  title: { missing: '題を入力してください' },
  titleMasked: { missing: '秘匿化した題を入力してください' },
  isMasked: {},
  status: {},
  ...PERIOD_FIELD_MESSAGES,
  description: {},
  url: { invalid: '関連 URL は http か https で始まる URL にしてください' },
  repositoryUrl: { invalid: 'リポジトリの URL は http か https で始まる URL にしてください' },
  skillIds: { invalid: 'スキルを選び直してください' },
  images: {
    invalid: '並べる画像を選び直してください',
    'alt-missing': '並べる画像の代替テキストを入力してください',
    'media-not-owned':
      '削除された画像があったため、保存していません。並べる画像から外したので、確かめてもう一度保存してください',
  },
  slug: {
    missing: '識別子を入力してください',
    invalid: '識別子は英小文字・数字・ハイフンで、100 文字までにしてください',
    'slug-taken': 'この識別子はほかの実績が使っています',
    'masked-slug-locked': '秘匿化した実績の識別子は変えられません',
  },
};

const RESULT_MESSAGES = {
  forbidden: FORBIDDEN_INPUT_MESSAGE,
  invalid: INVALID_INPUT_MESSAGE,
  conflict:
    'この実績は、開いた後に別の画面で保存されていました。保存していません。保存された内容を読み直します',
} as const;

/** 項目の名前。直しかけと、別の画面で保存された値の違いを知らせるのに使う */
const LABELS = {
  organizationName: '組織名',
  organizationNameMasked: '秘匿化した組織名',
  kinds: '種類',
  responsibilities: '担当',
  title: '題',
  titleMasked: '秘匿化した題',
  isMasked: '秘匿化する',
  status: 'サイトに載せる',
  startedOn: '始まりの日',
  endedOn: '終わりの日',
  description: '本文',
  url: '関連 URL',
  repositoryUrl: 'リポジトリの URL',
  slug: '識別子',
  skillIds: '使ったスキル',
  images: '並べる画像',
};

/** 本文のプレビューと、並べる画像の欄の画像。その実績の画像だけを、オーナーにだけ返す経路で出す */
const bodyMediaSrc = (project: { uid: string; mediaStorageKeys?: string[] }, key: string) =>
  project.mediaStorageKeys?.includes(key)
    ? routes.dash.projects.ownerOnlyMedia(project.uid, key)
    : null;

export const ProjectForm = ({
  action,
  initialValues,
  organizationNames,
  skillOptions,
  project,
  attachMedia,
  renderBodyPreview,
  mediaSection,
}: Props) => {
  const [result, formAction, isPending] = useActionState(action, null);
  // 詳細のペインに置かれたら、保存のボタンをペインの上の行に任せる
  const detailForm = useDetailForm(isPending);
  // 保存せずに別の 1 件を選んでも、直しかけを残す（#366 の「直しかけの扱い」）
  const draft = useDraft(`project:${project?.uid ?? 'new'}`, initialValues, result, LABELS, {
    // 画像を削除すると、並べる画像からも外れる。外れた分は、別の画面での保存として知らせない
    images: (value) => dropDeletedImages(value, project?.mediaStorageKeys ?? []),
  });
  // 並べようとした画像が削除されていた。画像の一覧を読み直すと、欄がその画像を外す。直しかけは残る
  const router = useRouter();
  useEffect(() => {
    if (result?.status === 'invalid' && result.errors.images === 'media-not-owned')
      router.refresh();
  }, [result, router]);
  const { values, errors } = formStateOf(result, draft.values);
  const errorOf = (field: ProjectField) => {
    const reason = errors[field];
    return reason ? (ERROR_MESSAGES[field][reason] ?? RESULT_MESSAGES.invalid) : undefined;
  };

  // 担当は、種類に「開発」がある間だけ選べる（FR-047）。フォームを作り直したら（formKey）、欄の初めの値に戻す
  const initialKinds = values.kinds.split(',').filter((kind) => kind !== '');
  const [picked, setPicked] = useState<{ formKey: typeof draft.formKey; kinds: string[] } | null>(
    null,
  );
  const kinds = picked?.formKey === draft.formKey ? picked.kinds : initialKinds;

  return (
    <form
      key={draft.formKey}
      {...detailForm}
      action={formAction}
      className="flex flex-col gap-8"
      {...draft.bind}
    >
      <DraftConflict conflict={draft.conflict} noun="実績" />
      {project && (
        <>
          <input type="hidden" name={PROJECT_UID_FIELD} value={project.uid} />
          <input type="hidden" name={OPENED_UPDATED_AT_FIELD} value={project.updatedAt} />
          <ReturnQueryField />
        </>
      )}

      {result && result.status !== 'saved' && (
        <FormAlert>{RESULT_MESSAGES[result.status]}</FormAlert>
      )}

      <FormGroup title="何を">
        {/* 行為は複数を、選んだ順に持つ。順はトークンの並びで見える（issue #429、HIG Token fields） */}
        <TokenField
          name="kinds"
          label="種類"
          options={PROJECT_KINDS.map((kind) => ({ value: kind, label: PROJECT_KIND_LABELS[kind] }))}
          defaultValue={initialKinds}
          onValuesChange={(next) => setPicked({ formKey: draft.formKey, kinds: next })}
          serialize="each"
          empty="合う種類はありません"
          error={errorOf('kinds')}
        />
        <TokenField
          name="responsibilities"
          label="担当"
          hint="種類に「開発」を入れると選べます"
          disabled={!kinds.includes('develop')}
          options={PROJECT_RESPONSIBILITIES.map((value) => ({
            value,
            label: PROJECT_RESPONSIBILITY_LABELS[value],
          }))}
          defaultValue={values.responsibilities.split(',').filter((value) => value !== '')}
          serialize="each"
          empty="合う担当はありません"
          error={errorOf('responsibilities')}
        />
        <InputField
          name="title"
          label="題"
          defaultValue={values.title}
          autoComplete="off"
          error={errorOf('title')}
        />
        <InputField
          name="titleMasked"
          label="秘匿化した題"
          defaultValue={values.titleMasked}
          autoComplete="off"
          error={errorOf('titleMasked')}
        />
        <OrganizationNameFields
          organizationNames={organizationNames}
          organizationName={values.organizationName}
          organizationNameMasked={values.organizationNameMasked}
          errorOf={errorOf}
        />
      </FormGroup>

      <FormGroup title="いつ">
        <div className="grid gap-4 dash-sm:grid-cols-2">
          <InputField
            type="date"
            name="startedOn"
            label="始まりの日"
            defaultValue={values.startedOn}
            error={errorOf('startedOn')}
          />
          <InputField
            type="date"
            name="endedOn"
            label="終わりの日"
            defaultValue={values.endedOn}
            error={errorOf('endedOn')}
          />
        </div>
        <p className="-mt-2 text-dash-caption text-dash-text-secondary">
          終わりの日は、続いているなら空にします
        </p>
      </FormGroup>

      <FormGroup title="中身">
        {project && attachMedia ? (
          <MediaAttachTextareaField
            name="description"
            label="本文"
            rows={8}
            defaultValue={values.description}
            error={errorOf('description')}
            attach={{ action: attachMedia, owner: { field: PROJECT_UID_FIELD, uid: project.uid } }}
            mediaSrc={(key) => bodyMediaSrc(project, key)}
            renderPreview={
              renderBodyPreview &&
              ((body) => renderBodyPreview(body, (key) => bodyMediaSrc(project, key)))
            }
          />
        ) : (
          <TextareaField
            name="description"
            label="本文"
            rows={8}
            defaultValue={values.description}
            error={errorOf('description')}
          />
        )}
        {project && mediaSection && (
          <section aria-labelledby="project-media-heading" className="flex flex-col gap-3">
            <h4 id="project-media-heading" className="text-dash-small font-medium">
              画像
            </h4>
            {mediaSection}
            <div className="pt-5">
              <ProjectImageListField
                name="images"
                defaultValue={values.images}
                mediaStorageKeys={project.mediaStorageKeys ?? []}
                mediaSrc={(key) => bodyMediaSrc(project, key)}
                error={errorOf('images')}
                showMissingAlt={errors.images === 'alt-missing'}
              />
            </div>
          </section>
        )}
        <InputField
          inputMode="url"
          name="url"
          label="関連 URL"
          defaultValue={values.url}
          autoComplete="off"
          error={errorOf('url')}
        />
        <InputField
          inputMode="url"
          name="repositoryUrl"
          label="リポジトリの URL"
          defaultValue={values.repositoryUrl}
          autoComplete="off"
          error={errorOf('repositoryUrl')}
        />
        {skillOptions.length === 0 ? (
          <div className="flex flex-col gap-1">
            <p className="text-dash-small font-medium">使ったスキル</p>
            <p className="text-sm text-dash-text-secondary">
              スキルは、スキルの画面で登録するとここで選べます
            </p>
            {/* 選べるスキルが無いときも、送ったスキルを受け付けなかった（選んだ後に消えたスキル）ことを知らせる */}
            {errorOf('skillIds') && (
              <p className="text-sm text-dash-danger">{errorOf('skillIds')}</p>
            )}
          </div>
        ) : (
          <TokenField
            name="skillIds"
            label="使ったスキル"
            options={skillOptions.map((skill) => ({
              value: String(skill.id),
              label: skill.name,
              group: skill.group,
            }))}
            defaultValue={values.skillIds.split(',').filter((id) => id !== '')}
            serialize="each"
            empty="登録したスキルに、合う名前はありません"
            error={errorOf('skillIds')}
          />
        )}
        {project && (
          <InputField
            name="slug"
            label="識別子"
            hint={
              project.isMasked
                ? '秘匿化した実績の識別子は変えられません。秘匿化を外して保存した後に変えられます'
                : 'URL に出ます。英小文字・数字・ハイフンで、100 文字まで。秘匿化に切り替えると、新しい識別子になります'
            }
            defaultValue={values.slug}
            readOnly={project.isMasked}
            autoComplete="off"
            error={errorOf('slug')}
          />
        )}
      </FormGroup>

      {/* 公開の設定は、何を・いつ・中身の入力の後に置く（HIG Layout の「Order content by relative
          importance」）。状態を隠さないよう、たたまずに出す */}
      <FormGroup title="公開">
        <SettingsGroup>
          <SiteStatusField status={values.status} />
          <MaskingField
            isMasked={values.isMasked}
            description="訪問者には秘匿化した題と秘匿化した組織名で出し、本文と関連 URL を出しません"
          />
        </SettingsGroup>
      </FormGroup>

      {!detailForm && (
        <FormActions>
          <SubmitButton className="rounded-full bg-dash-accent px-5 py-2 text-dash-small font-medium text-dash-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dash-focus">
            {project ? '保存する' : '登録する'}
          </SubmitButton>
        </FormActions>
      )}
    </form>
  );
};
