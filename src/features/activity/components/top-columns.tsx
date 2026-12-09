import { TopCard } from '@/features/activity/components/top-card';
import type { FeedItem } from '@/features/activity/domain/feed';

/** トップのカードの 3 列。`lead` は左の列の先頭に置く */
export const TopColumns = ({ columns, lead }: { columns: FeedItem[][]; lead?: React.ReactNode }) => (
  <div className="flex items-start gap-[24px]">
    {columns.map((column, index) => (
      <div key={index} className="flex w-[225px] flex-col gap-[24px]">
        {index === 0 && lead}
        {column.map((item, itemIndex) => (
          <TopCard key={itemIndex} item={item} />
        ))}
      </div>
    ))}
  </div>
);
