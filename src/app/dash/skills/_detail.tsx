import { SkillForm } from '@/features/skill/components/skill-form';
import {
  parentCandidatesOf,
  toSkillFormValues,
  type SkillSummary,
} from '@/features/skill/domain/skill';
import { editSkill } from '@/features/skill/server/actions';
import { getSkillForEdit } from '@/features/skill/server/queries';
import { DetailFacts } from '@/shared/components/detail-facts';
import { SavedNotice } from '@/shared/components/saved-notice';
import { DetailBody } from '@/shared/components/split-view';
import { TextLink } from '@/shared/components/text-link';
import { toYearsAndMonths } from '@/shared/domain/period';
import { routes } from '@/shared/routes';

/** 経験年数を年と月で表す（FR-033。例: 5 年 11 か月）。一覧の画面も使う */
export const formatMonths = (months: number) => {
  const { years, months: rest } = toYearsAndMonths(months);
  return `${years} 年 ${rest} か月`;
};

/**
 * スキルのシングル。つながる実績と経験年数を出し、基盤のときはそのスキルを基盤にするスキルを出す
 * （#366・#403 の明文化）。つながる実績は 1 件ずつ外せ、ほかの項目と同じく保存で書き込む。
 * `summary` と `linkedProjects` は、一覧の画面が読んだ値を受け取る
 */
export const SkillDetail = async ({
  uid,
  summary,
  skills,
  linkedProjects,
  flags,
}: {
  uid: string;
  summary: SkillSummary | undefined;
  /** すべてのスキル。親の候補と子のスキルを求める */
  skills: SkillSummary[];
  /** つながる実績。一覧と同じ順 */
  linkedProjects: { uid: string; title: string }[];
  flags: Record<string, string | undefined>;
}) => {
  const skill = await getSkillForEdit(uid);
  if (!skill || !summary)
    return <p className="py-12 text-center text-dash-text-secondary">このスキルはありません</p>;
  const saved = flags.saved || null;
  const children = skills
    .filter((s) => s.parentId === skill.id)
    .toSorted((a, b) => a.name.localeCompare(b.name));
  return (
    <DetailBody
      title={skill.name}
      draftKey={`skill:${uid}`}
      notice={
        // 印の値は、登録では `1`、編集では保存した時刻。保存のたびに知らせとフォームを置き直す
        saved && (
          <SavedNotice key={saved} flags={['saved']}>
            保存しました
          </SavedNotice>
        )
      }
      form={
        <SkillForm
          key={`${uid}:${saved ?? ''}`}
          action={editSkill}
          initialValues={toSkillFormValues(skill)}
          skillUid={uid}
          parentOptions={parentCandidatesOf(skills, skill.id)}
          hasChildren={children.length > 0}
          linked={{
            projects: linkedProjects.map((p) => ({
              uid: p.uid,
              title: p.title,
              href: routes.dash.projects.selected(p.uid),
            })),
            timeline: routes.dash.projects.listBy({
              kind: null,
              organizationUid: null,
              skillUid: uid,
              view: 'timeline',
            }),
          }}
        />
      }
      relations={
        <DetailFacts
          facts={[
            ...(children.length > 0
              ? [
                  {
                    label: 'このスキルを基盤にするスキル',
                    value: (
                      <ul className="flex flex-wrap gap-x-3 gap-y-1">
                        {children.map((c) => (
                          <li key={c.uid}>
                            <TextLink href={routes.dash.skills.selected(c.uid)}>{c.name}</TextLink>
                          </li>
                        ))}
                      </ul>
                    ),
                  },
                ]
              : []),
            { label: '経験年数', value: formatMonths(summary.experienceMonths) },
            { label: '実績の期間から求めた値', value: formatMonths(summary.computedMonths) },
          ]}
        />
      }
      deletion={{ href: routes.dash.skills.delete(uid), label: 'このスキルを削除する' }}
    />
  );
};
