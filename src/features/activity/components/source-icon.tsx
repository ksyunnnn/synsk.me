import { CodepenLogoIcon } from '@phosphor-icons/react/dist/ssr/CodepenLogo';
import { PlanetIcon } from '@phosphor-icons/react/dist/ssr/Planet';
import {
  siCodesandbox,
  siDevdotto,
  siGithub,
  siMedium,
  siQiita,
  siSpeakerdeck,
  siSpotify,
  siX,
  siYoutube,
  siZenn,
} from 'simple-icons';
import type { ExternalSourceName } from '@/features/activity/domain/sources';

/** Simple Icons にある取得元。無い取得元は Phosphor の形で出す */
const PATHS: Partial<Record<ExternalSourceName, string>> = {
  zenn: siZenn.path,
  qiita: siQiita.path,
  devto: siDevdotto.path,
  medium: siMedium.path,
  speakerdeck: siSpeakerdeck.path,
  github: siGithub.path,
  spotify: siSpotify.path,
  x: siX.path,
  codesandbox: siCodesandbox.path,
  youtube: siYoutube.path,
};

/** 取得元のアイコン。名前は使う側が付ける */
export const SourceIcon = ({ source, size }: { source: ExternalSourceName; size: number }) => {
  const path = PATHS[source];
  if (path === undefined) {
    const Icon = source === 'codepen' ? CodepenLogoIcon : PlanetIcon;
    return <Icon size={size} aria-hidden />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path fill="currentColor" d={path} />
    </svg>
  );
};
