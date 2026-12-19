import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NO_PROJECT_FILTER } from '@/features/project/domain/project';
import { listProjects } from '@/features/project/server/queries';
import { SKILL_UID_FIELD } from '@/features/skill/domain/skill';
import { deleteSkill } from '@/features/skill/server/actions';
import { getSkillForEdit, listSkills } from '@/features/skill/server/queries';
import { DashPage } from '@/shared/components/dash-page';
import { DeleteForm } from '@/shared/components/delete-form';
import { FORBIDDEN_MESSAGE } from '@/shared/components/form-alert';
import { TextLink } from '@/shared/components/text-link';
import { routes } from '@/shared/routes';

// 要求時のデータ（オーナーの確認と D1）を `<Suspense>` の外で読み、描画を終えてから
// 応答を返す（https://nextjs.org/docs/messages/blocking-prerender-dynamic）
export const instant = false;

export const metadata: Metadata = { title: 'スキルを削除する | synsk.me' };

type Props = { params: Promise<{ id: string }> };

/**
 * スキルを消す確かめの画面（#403 の明文化）。押す前に、外れる実績の件数と名前を出す。ほかの
 * スキルの基盤になっているスキルは消せないので、ボタンを出さず、そのスキルを基盤にするスキルを出す
 */
const Page = async ({ params }: Props) => {
  // オーナーでなければ、スキルを読む前に 403 になる
  const skill = await getSkillForEdit((await params).id);
  if (!skill) notFound();
  const [skills, { projects }] = await Promise.all([listSkills(), listProjects(NO_PROJECT_FILTER)]);
  const children = skills
    .filter((s) => s.parentId === skill.id)
    .toSorted((a, b) => a.name.localeCompare(b.name));
  const linked = projects.filter((p) => p.skillIds.includes(skill.id));
  const back = (
    <p>
      <TextLink href={routes.dash.skills.selected(skill.uid)}>編集の画面へ戻る</TextLink>
    </p>
  );

  if (children.length > 0)
    return (
      <DashPage title="スキルを削除する">
        <p>「{skill.name}」は、次のスキルの基盤になっているため、消せません。</p>
        <ul className="list-disc pl-6">
          {children.map((child) => (
            <li key={child.uid}>
              <TextLink href={routes.dash.skills.selected(child.uid)}>{child.name}</TextLink>
            </li>
          ))}
        </ul>
        <p className="text-dash-text-secondary">
          消すには、先にこれらのスキルの基盤を「なし」にします。
        </p>
        {back}
      </DashPage>
    );

  return (
    <DashPage title="スキルを削除する">
      <p>「{skill.name}」を削除します。作った職務経歴書の中身は残ります。</p>
      {linked.length === 0 ? (
        <p>つながる実績はありません。</p>
      ) : (
        <>
          <p>次の実績 {linked.length} 件から、このスキルが外れます。</p>
          <ul className="list-disc pl-6">
            {linked.map((project) => (
              <li key={project.uid}>{project.title}</li>
            ))}
          </ul>
        </>
      )}
      <DeleteForm
        action={deleteSkill}
        uidField={SKILL_UID_FIELD}
        uid={skill.uid}
        messages={{
          forbidden: FORBIDDEN_MESSAGE,
          'has-children': 'このスキルを基盤にしているスキルがあるため、消せません',
        }}
      />
      {back}
    </DashPage>
  );
};

export default Page;
