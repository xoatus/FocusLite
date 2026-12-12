export type AppId = 'instagram' | 'youtube';

export type ShortsAction = 'home' | 'watch';

export interface InstagramRules {
  hideReels: boolean;
  allowSingleDirectReel: boolean;
  hideExplore: boolean;
  hideSuggested: boolean;
  directOnly: boolean;
}

export interface YouTubeRules {
  hideShorts: boolean;
  shortsAction: ShortsAction;
  hideHomeFeed: boolean;
  hideComments: boolean;
  hideRelated: boolean;
}

export interface ShieldSettings {
  masterEnabled: boolean;
  pausedUntil: number | null;
  instagram: InstagramRules;
  youtube: YouTubeRules;
}

export interface ShieldStats {
  blockedTotal: number;
  blockedByApp: {
    instagram: number;
    youtube: number;
  };
  blockedByType: {
    reels: number;
    explore: number;
    shorts: number;
  };
  lastBlockedAt: number | null;
  activeDays: string[];
}

export interface UserProfile {
  name: string;
  dailyDoomscrollMinutes: number;
  startedAt: string;
  enabledApps: {
    instagram: boolean;
    youtube: boolean;
  };
  onboarded: boolean;
}

export interface FocusLiteData {
  version: 1;
  profile: UserProfile;
  settings: ShieldSettings;
  stats: ShieldStats;
}

export interface BridgeStatePayload {
  version: string;
  settings?: Partial<ShieldSettings>;
  stats?: Partial<ShieldStats>;
}

export type TabId = 'home' | 'filters' | 'setup';
