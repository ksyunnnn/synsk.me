'use client';

import type { ComponentProps } from 'react';
import { NoteForm } from '@/features/note/components/note-form';
import { NOTE_EMBED_NAMES, renderNoteEmbed } from '@/app/notes/embeds/render-embed';

/**
 * note のフォームに、本文の埋め込み（`::name`）の部品を渡す。部品を選ぶ表は app の層が持つ
 * （ADR-0026 の依存の向き）。関数は Server Component から渡せないので、ここで組み立てる
 */
export const DashNoteForm = (
  props: Omit<ComponentProps<typeof NoteForm>, 'embedNames' | 'renderEmbed'>,
) => <NoteForm {...props} embedNames={NOTE_EMBED_NAMES} renderEmbed={renderNoteEmbed} />;
