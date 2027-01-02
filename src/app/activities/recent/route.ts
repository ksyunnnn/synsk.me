import { respondWithRecentActivities } from '@/features/activity/server/recent';

/** 直近のアクティビティ。詳細ページはキャッシュから返るため、ページを開いた後に読む */
export const GET = async (request: Request) => respondWithRecentActivities(request);
