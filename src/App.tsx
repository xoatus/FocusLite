import { useEffect, useState } from 'react';
import { Home, SlidersHorizontal, Sparkles } from 'lucide-react';
import type {
  AppId,
  FocusLiteData,
  InstagramRules,
  TabId,
  YouTubeRules,
} from './types/focus';
import { createDefaultData, formatLocalDay } from './lib/defaults';
import { loadData, saveData } from './lib/storage';
import {
  getInitialBridgeStatus,
  mergeStatsFromBridge,
  pushSettingsToBridge,
  subscribeToBridge,
  type BridgeStatus,
} from './lib/bridge';
import { Onboarding } from './components/Onboarding';
import { HomeTab } from './components/HomeTab';
import { FiltersTab } from './components/FiltersTab';
import { SetupTab } from './components/SetupTab';

export function App() {
  const [data, setData] = useState<FocusLiteData>(() => loadData());
  const [tab, setTab] = useState<TabId>('home');
  const [selectedFilterApp, setSelectedFilterApp] = useState<AppId>('instagram');
  const [bridge, setBridge] = useState<BridgeStatus>(() => getInitialBridgeStatus());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Persist to localStorage & sync settings to the userscript whenever data changes
  useEffect(() => {
    saveData(data);
    pushSettingsToBridge(data.settings);
  }, [data]);

  // Refresh time-based saved counter and pause countdown every 30s
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Connect bidirectional bridge with focuslite.user.js
  useEffect(() => {
    return subscribeToBridge(
      (version) => {
        setBridge({ connected: true, version });
      },
      (payload) => {
        setData((prev) => ({
          ...prev,
          stats: mergeStatsFromBridge(prev.stats, payload.stats),
        }));
      },
    );
  }, []);

  if (!data.profile.onboarded) {
    return (
      <Onboarding
        onComplete={({ name, dailyDoomscrollMinutes, enabledApps }) => {
          const now = new Date();
          setData((prev) => ({
            ...prev,
            profile: {
              name,
              dailyDoomscrollMinutes,
              startedAt: now.toISOString(),
              enabledApps,
              onboarded: true,
            },
            stats: {
              ...prev.stats,
              activeDays: Array.from(new Set([...prev.stats.activeDays, formatLocalDay(now)])),
            },
          }));
        }}
      />
    );
  }

  const updateInstagram = (patch: Partial<InstagramRules>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        instagram: { ...prev.settings.instagram, ...patch },
      },
    }));
  };

  const updateYouTube = (patch: Partial<YouTubeRules>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        youtube: { ...prev.settings.youtube, ...patch },
      },
    }));
  };

  const pause15Min = () => {
    const until = Date.now() + 15 * 60 * 1000;
    setNowMs(Date.now());
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, pausedUntil: until },
    }));
  };

  const resumeShield = () => {
    setNowMs(Date.now());
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, masterEnabled: true, pausedUntil: null },
    }));
  };

  const toggleMaster = (enabled: boolean) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        masterEnabled: enabled,
        pausedUntil: enabled ? null : prev.settings.pausedUntil,
      },
    }));
  };

  const enableApp = (app: AppId) => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        enabledApps: {
          ...prev.profile.enabledApps,
          [app]: true,
        },
      },
    }));
  };

  const updateProfile = (patch: Partial<FocusLiteData['profile']>) => {
    setData((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const resetAll = () => {
    const fresh = createDefaultData();
    setData(fresh);
    setTab('home');
  };

  return (
    <div className="focus-shell min-h-dvh">
      <main className="mx-auto w-full max-w-[440px] px-4 pt-5 pb-28">
        {tab === 'home' && (
          <HomeTab
            data={data}
            bridge={bridge}
            nowMs={nowMs}
            onOpenFilters={(app) => {
              setSelectedFilterApp(app);
              setTab('filters');
            }}
            onOpenSetup={() => setTab('setup')}
            onEnableApp={enableApp}
            onResumeShield={resumeShield}
          />
        )}

        {tab === 'filters' && (
          <FiltersTab
            selectedApp={selectedFilterApp}
            onSelectApp={setSelectedFilterApp}
            settings={data.settings}
            nowMs={nowMs}
            onUpdateInstagram={updateInstagram}
            onUpdateYouTube={updateYouTube}
            onPause15Min={pause15Min}
            onResumeShield={resumeShield}
            onToggleMaster={toggleMaster}
          />
        )}

        {tab === 'setup' && (
          <SetupTab
            data={data}
            bridge={bridge}
            onUpdateProfile={updateProfile}
            onImportData={(next) => setData(next)}
            onResetAll={resetAll}
          />
        )}
      </main>

      {/* Bottom iOS-style tab bar */}
      <nav
        aria-label="Основная навигация"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-[#0B0E13]/90 backdrop-blur-xl"
      >
        <div className="mx-auto grid max-w-[440px] grid-cols-3 px-4 pt-2">
          <NavButton
            active={tab === 'home'}
            onClick={() => setTab('home')}
            icon={<Home className="h-5 w-5" />}
            label="Главная"
          />
          <NavButton
            active={tab === 'filters'}
            onClick={() => setTab('filters')}
            icon={<SlidersHorizontal className="h-5 w-5" />}
            label="Фильтры"
          />
          <NavButton
            active={tab === 'setup'}
            onClick={() => setTab('setup')}
            icon={<Sparkles className="h-5 w-5" />}
            label="Установка"
            dot={!bridge.connected}
          />
        </div>
      </nav>
    </div>
  );
}

function NavButton({
  active,
  onClick,
  icon,
  label,
  dot = false,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  dot?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex cursor-pointer flex-col items-center gap-1 rounded-2xl py-1.5 transition active:scale-[0.96] ${
        active ? 'text-emerald-300' : 'text-[#778497] hover:text-[#CBD5E1]'
      }`}
    >
      <span className="relative">
        {icon}
        {dot && (
          <span className="absolute -top-0.5 -right-1 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-[#0B0E13]" />
        )}
      </span>
      <span className="text-[11px] font-medium">{label}</span>
    </button>
  );
}
