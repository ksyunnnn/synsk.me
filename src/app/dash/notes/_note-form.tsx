'use client';

import type { ComponentProps } from 'react';
import { NoteForm } from '@/features/note/components/note-form';
import { TopGrain } from '@/app/_top/grain';
import {
  NOTE_EMBED_RULES,
  noteEmbedProblemOf,
  renderNoteEmbedForEdit,
} from '@/app/notes/embeds/render-embed';

/**
 * note のフォームに、本文の埋め込み（`::name`）の部品と、訪問者のページの紙のざらつきを渡す。部品を選ぶ表は app の層が持つ
 * （ADR-0026 の依存の向き）。関数は Server Component から渡せないので、ここで組み立てる
 */
export const DashNoteForm = (
  props: Omit<
    ComponentProps<typeof NoteForm>,
    'embedRules' | 'embedProblemOf' | 'renderEmbed' | 'paper'
  >,
) => (
  <NoteForm
    {...props}
    embedRules={NOTE_EMBED_RULES}
    embedProblemOf={noteEmbedProblemOf}
    renderEmbed={renderNoteEmbedForEdit}
    paper={<TopGrain />}
  />
);
