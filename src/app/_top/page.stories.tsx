import type { Meta, StoryObj } from '@storybook/react-vite';
import { TopName } from '@/app/_top/name';
import { layoutTop } from '@/features/activity/components/top-layout';
import { TopPage } from '@/features/activity/components/top-page';
import { SAMPLE, StateList } from '@/features/activity/components/top-story-samples';
import type { TopCardView } from '@/features/activity/domain/top-card-view';

// 枠の位置と、どの行をどの枠に入れるかの決まりは top-layout.ts にある。ここには書き写さない
const meta = { title: 'Top/Page' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const projectTitled = (title: string): TopCardView => ({ ...SAMPLE.project, title });

/** ページと同じく、選ばれた行を並びの順に渡す */
const many: TopCardView[] = [
  SAMPLE.note,
  projectTitled('紙の手帳を画面に写す'),
  projectTitled('小さな展示の案内を刷る'),
  SAMPLE.spotify,
  projectTitled('写真の色を紙に寄せる'),
  SAMPLE.maskedProject,
  projectTitled('週末の勉強会の記録を一冊にまとめる'),
  projectTitled('窓辺の植物の観察'),
  SAMPLE.github,
  SAMPLE.noteWithEmoji,
  projectTitled('古い地図を読み直す'),
  SAMPLE.lifeEvent,
  projectTitled('手書きの文字を集める'),
  SAMPLE.career,
];

const Areas = ({ views }: { views: TopCardView[] }) => {
  const { areaA, areaB } = layoutTop(views);
  return (
    <div className="w-[725px]">
      <TopPage arrangement={areaA} name={<TopName />} />
      <p className="my-[48px] text-center text-[11px] text-[var(--tool-grey)]">（直近の一覧）</p>
      <TopPage arrangement={areaB} name={<TopName />} />
    </div>
  );
};

export const Page: Story = {
  render: () => (
    <StateList
      states={{
        行が多い: <Areas views={many} />,
        行が少ない: <Areas views={many.slice(0, 3)} />,
        行が無い: <Areas views={[]} />,
      }}
    />
  ),
};
