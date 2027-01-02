import { describe, expect, it } from 'vitest';
import { routes, withNotice } from '@/shared/routes';

/**
 * 画面の経路を作る関数（`src/shared/routes.ts`）が、渡した識別子と条件を埋めた経路を返すかを
 * 確かめる。定数の値を書き写す検査は置かない（https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html）
 */

describe('訪問者の画面の経路', () => {
  it('識別子を含む経路は関数で作る', () => {
    expect(routes.project('a-1')).toBe('/projects/a-1');
    expect(routes.projectMissing('a-1')).toBe('/projects/a-1/missing');
    expect(routes.projectMedia('a-1', 'k')).toBe('/projects/a-1/media/k');
    expect(routes.lifeEvent('a-1')).toBe('/life-events/a-1');
    expect(routes.lifeEventMissing('a-1')).toBe('/life-events/a-1/missing');
    expect(routes.lifeEventMedia('a-1', 'k')).toBe('/life-events/a-1/media/k');
    expect(routes.resume('a-1')).toBe('/resume/a-1');
    expect(routes.resumeMissing('a-1')).toBe('/resume/a-1/missing');
    expect(routes.resumeMedia('a-1', 'k')).toBe('/resume/a-1/media/k');
    expect(routes.note('a-1')).toBe('/notes/a-1');
    expect(routes.noteMissing('a-1')).toBe('/notes/a-1/missing');
    expect(routes.noteMediaBase('a-1')).toBe('/notes/a-1/media');
    expect(routes.labPage('delay-visuals', 'v4.2', 'rebuild')).toBe(
      '/lab/delay-visuals/v4.2/rebuild',
    );
  });
});

describe('管理画面の経路', () => {
  it.each([
    ['careers', routes.dash.careers],
    ['projects', routes.dash.projects],
    ['educations', routes.dash.educations],
    ['skills', routes.dash.skills],
    ['organizations', routes.dash.organizations],
    ['resumes', routes.dash.resumes],
    ['notes', routes.dash.notes],
    ['life-events', routes.dash.lifeEvents],
    ['activities', routes.dash.activities],
  ])('%s の一覧・作成・行・削除・行が無いとき', (collection, paths) => {
    expect(paths.list).toBe(`/dash/${collection}`);
    expect(paths.new).toBe(`/dash/${collection}/new`);
    expect(paths.row('u1')).toBe(`/dash/${collection}/u1`);
    expect(paths.delete('u1')).toBe(`/dash/${collection}/u1/delete`);
    expect(paths.missing('u1')).toBe(`/dash/${collection}/u1/missing`);
  });

  it('実績の一覧を種類と組織で絞る経路と、オーナーの画像の経路（issue #330）', () => {
    const org = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    const listBy = routes.dash.projects.listBy;
    expect(listBy({ kind: null, organizationUid: null })).toBe('/dash/projects');
    expect(listBy({ kind: 'talk', organizationUid: null })).toBe('/dash/projects?kind=talk');
    expect(listBy({ kind: null, organizationUid: org })).toBe(`/dash/projects?org=${org}`);
    expect(listBy({ kind: 'talk', organizationUid: org })).toBe(
      `/dash/projects?kind=talk&org=${org}`,
    );
    expect(listBy({ kind: null, organizationUid: null, status: 'draft', isMasked: false })).toBe(
      '/dash/projects?status=draft&masked=false',
    );
    expect(listBy({ kind: null, organizationUid: null, status: null, isMasked: true })).toBe(
      '/dash/projects?masked=true',
    );
    expect(listBy({ kind: null, organizationUid: org, selected: 'u1' })).toBe(
      `/dash/projects?selected=u1&org=${org}`,
    );
    expect(listBy({ kind: null, organizationUid: null, skillUid: 's1', view: 'timeline' })).toBe(
      '/dash/projects?skill=s1&view=timeline',
    );
    expect(routes.dash.projects.ownerOnlyMedia('u1', 'k')).toBe('/dash/projects/u1/media/k');
  });

  it('コレクションの名前から行が無いときの経路を作る', () => {
    expect(routes.dash.rowMissing('skills', 'u1')).toBe('/dash/skills/u1/missing');
  });

  it('職務経歴書の下の経路', () => {
    const r = routes.dash.resumes;
    expect(r.preview('u1')).toBe('/dash/resumes/u1/preview');
    expect(r.skills('u1')).toBe('/dash/resumes/u1/skills');
    expect(r.entryNew('u1', 'careers')).toBe('/dash/resumes/u1/careers/new');
    expect(r.entry('u1', 'projects', 'r1')).toBe('/dash/resumes/u1/projects/r1');
    expect(r.entryMissing('u1', 'educations', 'r1')).toBe('/dash/resumes/u1/educations/r1/missing');
    expect(r.entrySelected('u1', 'projects', 'r1')).toBe('/dash/resumes/u1/projects?selected=r1');
  });

  it('保存の後に移る一覧は、送った時点の検索の値から一覧の見せ方の名前だけを引き継ぐ', () => {
    const from = 'view=timeline&kind=talk&org=o1&org=o2&saved=9&deleted=1&next=https://example.com';
    expect(routes.dash.projects.selected('u1', { notice: 'saved', returnQuery: from })).toBe(
      '/dash/projects?selected=u1&saved=1&kind=talk&org=o1&view=timeline',
    );
    expect(routes.dash.careers.selected('u1', { notice: 'saved', returnQuery: from })).toBe(
      '/dash/careers?selected=u1&saved=1&view=timeline',
    );
    // 見せ方の名前を持たない一覧は、何も引き継がない
    expect(routes.dash.organizations.selected('u1', { notice: 'saved', returnQuery: from })).toBe(
      '/dash/organizations?selected=u1&saved=1',
    );
    // 送られた値が経路や選んだ行を書き換えようとしても、経路は一覧に固定し、選んだ行はサーバが決める
    expect(
      routes.dash.projects.selected('u1', {
        notice: 'saved',
        returnQuery: 'selected=u2&saved=0&view=timeline',
      }),
    ).toBe('/dash/projects?selected=u1&saved=1&view=timeline');
    expect(
      routes.dash.projects.selected('u1', { notice: 'saved', returnQuery: '//example.com' }),
    ).toBe('/dash/projects?selected=u1&saved=1');
    expect(
      routes.dash.resumes.entrySelected('u1', 'projects', 'r1', 'orgName=A&view=timeline&saved=1'),
    ).toBe('/dash/resumes/u1/projects?selected=r1&orgName=A&view=timeline');
    expect(routes.dash.resumes.entrySelected('u1', 'educations', 'r1', 'view=timeline')).toBe(
      '/dash/resumes/u1/educations?selected=r1',
    );
  });

  it('印を足す。経路が検索の値を持てば、残して足す', () => {
    expect(withNotice('/dash/resumes/u1', 'saved')).toBe('/dash/resumes/u1?saved=1');
    expect(withNotice('/dash/careers?selected=u1', 'saved')).toBe(
      '/dash/careers?selected=u1&saved=1',
    );
  });

  it('note の下の経路', () => {
    const n = routes.dash.notes;
    expect(n.preview('u1')).toBe('/dash/notes/u1/preview');
    expect(n.previewMediaBase('u1')).toBe('/dash/notes/u1/preview/media');
    expect(n.revisions('u1')).toBe('/dash/notes/u1/revisions');
    expect(n.revision('u1', 'r1')).toBe('/dash/notes/u1/revisions/r1');
    expect(n.revisionMissing('u1', 'r1')).toBe('/dash/notes/u1/revisions/r1/missing');
  });
});
