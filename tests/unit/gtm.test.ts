import { describe, expect, it } from 'vitest';
import { isMeasured } from '@/lib/gtm';
import { routes } from '@/shared/routes';

describe('計測する経路', () => {
  it.each([routes.dash.index, routes.dash.notes.list])('%s は計測しない', (path) =>
    expect(isMeasured(path)).toBe(false),
  );

  it.each([routes.top, routes.note('a'), routes.resume('a'), '/dashboard'])(
    '%s は計測する',
    (path) => expect(isMeasured(path)).toBe(true),
  );
});
