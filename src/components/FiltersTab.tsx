import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Shield } from 'lucide-react';
import type { AppId, InstagramRules, ShieldSettings, YouTubeRules } from '../types/focus';
import { isShieldPaused } from '../lib/stats';
import { InstagramMark, YouTubeMark } from './AppLogo';
import { ToggleSwitch } from './ToggleSwitch';

interface FiltersTabProps {
  selectedApp: AppId;
  onSelectApp: (app: AppId) => void;
  settings: ShieldSettings;
  nowMs: number;
  onUpdateInstagram: (patch: Partial<InstagramRules>) => void;
  onUpdateYouTube: (patch: Partial<YouTubeRules>) => void;
  onPause15Min: () => void;
  onResumeShield: () => void;
  onToggleMaster: (enabled: boolean) => void;
}

const HOLD_MS = 2500;

export function FiltersTab({
  selectedApp,
  onSelectApp,
  settings,
  nowMs,
  onUpdateInstagram,
  onUpdateYouTube,
  onPause15Min,
  onResumeShield,
  onToggleMaster,
}: FiltersTabProps) {
  const paused = isShieldPaused(settings, nowMs);
  const pauseMinutesLeft =
    paused && settings.pausedUntil
      ? Math.max(1, Math.ceil((settings.pausedUntil - nowMs) / 60000))
      : 0;

  // Mindful hold-to-pause friction so impulsive scrolling doesn't bypass the shield
  const [holdProgress, setHoldProgress] = useState(0);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number | null>(null);

  const stopHold = () => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    holdStartRef.current = null;
    setHoldProgress(0);
  };

  useEffect(() => stopHold, []);

  const startHold = () => {
    if (paused || !settings.masterEnabled) return;
    holdStartRef.current = performance.now();

    const tick = (ts: number) => {
      if (holdStartRef.current === null) return;
      const pct = Math.min(1, (ts - holdStartRef.current) / HOLD_MS);
      setHoldProgress(pct);
      if (pct >= 1) {
        stopHold();
        onPause15Min();
        return;
      }
      holdRafRef.current = requestAnimationFrame(tick);
    };

    holdRafRef.current = requestAnimationFrame(tick);
  };

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-xl font-semibold tracking-tight text-white">Фильтры</h1>
        <p className="text-xs text-[#8A96A8]">
          Меняй что скрывать — скрипт подхватит изменения сразу
        </p>
      </header>

      {/* Master shield + mindful pause */}
      <section className="glass-card rounded-3xl p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                settings.masterEnabled && !paused
                  ? 'bg-emerald-400/14 text-emerald-300'
                  : 'bg-amber-400/14 text-amber-300'
              }`}
            >
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Общий щит</div>
              <div className="text-xs text-[#8A96A8]">
                {paused
                  ? `На паузе · осталось ${pauseMinutesLeft} мин`
                  : settings.masterEnabled
                    ? 'Работает в фоне'
                    : 'Выключен'}
              </div>
            </div>
          </div>

          <ToggleSwitch
            checked={settings.masterEnabled && !paused}
            onChange={(next) => {
              if (next) {
                onResumeShield();
              } else {
                onToggleMaster(false);
              }
            }}
            label="Включить или выключить общий щит"
          />
        </div>

        <div className="mt-3.5 border-t border-white/[0.06] pt-3">
          {paused ? (
            <button
              type="button"
              onClick={onResumeShield}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-400/15 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-400/20"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Возобновить щит сейчас</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!settings.masterEnabled}
              onPointerDown={startHold}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              className="relative flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl bg-white/[0.04] py-2.5 text-xs font-medium text-[#9AA6B8] select-none transition hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span
                aria-hidden="true"
                style={{ width: `${Math.round(holdProgress * 100)}%` }}
                className="pointer-events-none absolute inset-y-0 left-0 bg-amber-400/22 transition-[width] duration-75"
              />
              <Pause className="relative h-3.5 w-3.5" />
              <span className="relative">
                {holdProgress > 0 ? 'Удерживай для паузы…' : 'Удержи 2.5 сек · пауза на 15 мин'}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Segmented app selector */}
      <div
        role="tablist"
        aria-label="Выбор приложения"
        className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#11151B] p-1 ring-1 ring-white/[0.06]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedApp === 'instagram'}
          onClick={() => onSelectApp('instagram')}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
            selectedApp === 'instagram'
              ? 'bg-[#1D2430] text-white shadow-sm'
              : 'text-[#8492A6] hover:text-white'
          }`}
        >
          <InstagramMark size={22} />
          <span>Instagram</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={selectedApp === 'youtube'}
          onClick={() => onSelectApp('youtube')}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
            selectedApp === 'youtube'
              ? 'bg-[#1D2430] text-white shadow-sm'
              : 'text-[#8492A6] hover:text-white'
          }`}
        >
          <YouTubeMark size={22} />
          <span>YouTube</span>
        </button>
      </div>

      {/* App specific toggles */}
      {selectedApp === 'instagram' ? (
        <section className="glass-card divide-y divide-white/[0.06] rounded-3xl px-4">
          <FilterRow
            title="Скрыть Reels"
            desc="Убирает вкладку Reels, кнопки и редиректит с ленты коротких видео"
            checked={settings.instagram.hideReels}
            onChange={(hideReels) => onUpdateInstagram({ hideReels })}
          />
          <FilterRow
            title="1 ролик из Директа без свайпа"
            desc="Если друг скинул рилс в чат — его можно досмотреть, но листать дальше нельзя"
            checked={settings.instagram.allowSingleDirectReel}
            disabled={!settings.instagram.hideReels}
            onChange={(allowSingleDirectReel) => onUpdateInstagram({ allowSingleDirectReel })}
          />
          <FilterRow
            title="Скрыть «Интересное»"
            desc="Убирает вкладку Explore и бесконечную сетку рекомендаций"
            checked={settings.instagram.hideExplore}
            onChange={(hideExplore) => onUpdateInstagram({ hideExplore })}
          />
          <FilterRow
            title="Убрать рекомендации в ленте"
            desc="Скрывает посты «Рекомендации для вас» между подписками"
            checked={settings.instagram.hideSuggested}
            onChange={(hideSuggested) => onUpdateInstagram({ hideSuggested })}
          />
          <FilterRow
            title="Режим «Только Директ»"
            desc="Сразу открывает сообщения и скрывает главную ленту"
            checked={settings.instagram.directOnly}
            onChange={(directOnly) => onUpdateInstagram({ directOnly })}
          />
        </section>
      ) : (
        <section className="glass-card divide-y divide-white/[0.06] rounded-3xl px-4">
          <FilterRow
            title="Скрыть Shorts"
            desc="Убирает вкладку Shorts, полки на главной и шортсы в поиске"
            checked={settings.youtube.hideShorts}
            onChange={(hideShorts) => onUpdateYouTube({ hideShorts })}
          />

          <div className="py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-white">При переходе на /shorts/</div>
                <p className="mt-0.5 text-xs text-[#8390A3]">
                  Что делать, если открыл ссылку на короткий ролик
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-[#0C1016] p-1 ring-1 ring-white/[0.06]">
              <button
                type="button"
                disabled={!settings.youtube.hideShorts}
                onClick={() => onUpdateYouTube({ shortsAction: 'home' })}
                className={`cursor-pointer rounded-lg py-2 text-xs font-medium transition disabled:opacity-40 ${
                  settings.youtube.shortsAction === 'home'
                    ? 'bg-emerald-400/18 text-emerald-300'
                    : 'text-[#8C98AB] hover:text-white'
                }`}
              >
                Возвращать назад
              </button>
              <button
                type="button"
                disabled={!settings.youtube.hideShorts}
                onClick={() => onUpdateYouTube({ shortsAction: 'watch' })}
                className={`cursor-pointer rounded-lg py-2 text-xs font-medium transition disabled:opacity-40 ${
                  settings.youtube.shortsAction === 'watch'
                    ? 'bg-emerald-400/18 text-emerald-300'
                    : 'text-[#8C98AB] hover:text-white'
                }`}
              >
                Обычный плеер
              </button>
            </div>
          </div>

          <FilterRow
            title="Скрыть главную ленту"
            desc="Убирает бесконечные рекомендации — остаются поиск и подписки"
            checked={settings.youtube.hideHomeFeed}
            onChange={(hideHomeFeed) => onUpdateYouTube({ hideHomeFeed })}
          />
          <FilterRow
            title="Скрыть комментарии"
            desc="Убирает ленту комментариев под видео"
            checked={settings.youtube.hideComments}
            onChange={(hideComments) => onUpdateYouTube({ hideComments })}
          />
          <FilterRow
            title="Скрыть похожие видео"
            desc="Убирает список рекомендаций под текущим роликом"
            checked={settings.youtube.hideRelated}
            onChange={(hideRelated) => onUpdateYouTube({ hideRelated })}
          />
        </section>
      )}
    </div>
  );
}

interface FilterRowProps {
  title: string;
  desc: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}

function FilterRow({ title, desc, checked, disabled = false, onChange }: FilterRowProps) {
  return (
    <div className={`flex items-center justify-between gap-4 py-4 ${disabled ? 'opacity-45' : ''}`}>
      <div className="min-w-0">
        <div className="text-sm font-medium text-white">{title}</div>
        <p className="mt-0.5 text-xs leading-relaxed text-[#8390A3]">{desc}</p>
      </div>
      <ToggleSwitch checked={checked} disabled={disabled} onChange={onChange} label={title} />
    </div>
  );
}
