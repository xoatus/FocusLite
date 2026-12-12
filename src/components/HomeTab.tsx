import { ArrowUpRight, Flame, Plus, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { AppId, FocusLiteData } from '../types/focus';
import type { BridgeStatus } from '../lib/bridge';
import { getInstagramLaunchUrl, getYouTubeLaunchUrl } from '../lib/defaults';
import {
  computeSavedSummary,
  formatBaseline,
  formatDaysRu,
  formatSavedDuration,
  getInstagramSummaryText,
  getYouTubeSummaryText,
} from '../lib/stats';
import { InstagramMark, YouTubeMark } from './AppLogo';

interface HomeTabProps {
  data: FocusLiteData;
  bridge: BridgeStatus;
  nowMs: number;
  onOpenFilters: (app: AppId) => void;
  onOpenSetup: () => void;
  onEnableApp: (app: AppId) => void;
  onResumeShield: () => void;
}

export function HomeTab({
  data,
  bridge,
  nowMs,
  onOpenFilters,
  onOpenSetup,
  onEnableApp,
  onResumeShield,
}: HomeTabProps) {
  const summary = computeSavedSummary(data, nowMs);
  const savedLabel = formatSavedDuration(summary.hours, summary.minutes);
  const greeting = data.profile.name ? `Привет, ${data.profile.name}` : 'FocusLite';

  const shieldOff = !data.settings.masterEnabled;

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">{greeting}</h1>
          <p className="text-xs text-[#8A96A8]">Спокойный режим соцсетей</p>
        </div>

        <button
          type="button"
          onClick={onOpenSetup}
          className={`flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition active:scale-[0.97] ${
            bridge.connected
              ? 'bg-emerald-400/12 text-emerald-300 ring-1 ring-emerald-400/25'
              : 'bg-white/[0.06] text-[#CBD5E1] ring-1 ring-white/10 hover:bg-white/[0.09]'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              bridge.connected ? 'dot-pulse bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <span>{bridge.connected ? 'Скрипт активен' : 'Подключить скрипт'}</span>
        </button>
      </header>

      {/* Hero saved time card */}
      <section className="hero-card rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-emerald-200/80">
            {summary.isPaused
              ? `Щит на паузе · ещё ${summary.pauseMinutesLeft} мин`
              : shieldOff
                ? 'Щит выключен'
                : 'Сэкономлено времени'}
          </span>

          {(summary.isPaused || shieldOff) && (
            <button
              type="button"
              onClick={onResumeShield}
              className="cursor-pointer rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-semibold text-[#06130D] transition hover:bg-emerald-300"
            >
              Включить
            </button>
          )}
        </div>

        <div className="mt-2.5 flex items-baseline gap-2.5">
          <span className="tabular-nums text-4xl font-semibold tracking-tight text-white">
            {savedLabel}
          </span>
        </div>

        <p className="mt-1.5 text-xs text-[#8E9BAF]">
          {summary.totalMinutes === 0
            ? `Отсчёт пошёл · норма ${formatBaseline(data.profile.dailyDoomscrollMinutes)}`
            : `По норме ${formatBaseline(data.profile.dailyDoomscrollMinutes)} + отбитые заходы`}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="flex items-center gap-2.5 rounded-2xl bg-black/25 px-3 py-2.5 ring-1 ring-white/[0.06]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/12 text-amber-300">
              <Flame className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="tabular-nums text-sm font-semibold text-white">
                {formatDaysRu(summary.streakDays)}
              </div>
              <div className="whitespace-nowrap text-[11px] text-[#8390A3]">Серия фокуса</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl bg-black/25 px-3 py-2.5 ring-1 ring-white/[0.06]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/12 text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="tabular-nums text-sm font-semibold text-white">
                {data.stats.blockedTotal}
              </div>
              <div className="whitespace-nowrap text-[11px] text-[#8390A3]">Отбито роликов</div>
            </div>
          </div>
        </div>
      </section>

      {/* Apps section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[#7A879A]">
            Приложения
          </h2>
          <span className="text-xs text-[#647184]">Открываются в Safari</span>
        </div>

        {data.profile.enabledApps.instagram && (
          <article className="glass-card flex items-center gap-3 rounded-3xl p-3.5">
            <InstagramMark size={42} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[15px] font-semibold text-white">Instagram</h3>
                {data.stats.blockedByApp.instagram > 0 && (
                  <span className="tabular-nums rounded-full bg-emerald-400/12 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                    −{data.stats.blockedByApp.instagram}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-[#8A96A8]">
                {getInstagramSummaryText(data.settings)}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenFilters('instagram')}
                aria-label="Настроить фильтры Instagram"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-2xl bg-white/[0.05] text-[#9AA6B8] transition hover:bg-white/[0.09] hover:text-white active:scale-[0.96]"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
              <a
                href={getInstagramLaunchUrl(data.settings.instagram.directOnly)}
                rel="noopener noreferrer"
                className="flex h-9 items-center gap-1 rounded-2xl bg-white px-3 text-xs font-semibold text-[#0A0D12] transition hover:bg-emerald-50 active:scale-[0.97]"
              >
                <span>Открыть</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        )}

        {data.profile.enabledApps.youtube && (
          <article className="glass-card flex items-center gap-3 rounded-3xl p-3.5">
            <YouTubeMark size={42} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="text-[15px] font-semibold text-white">YouTube</h3>
                {data.stats.blockedByApp.youtube > 0 && (
                  <span className="tabular-nums rounded-full bg-emerald-400/12 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                    −{data.stats.blockedByApp.youtube}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-[#8A96A8]">
                {getYouTubeSummaryText(data.settings)}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenFilters('youtube')}
                aria-label="Настроить фильтры YouTube"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-2xl bg-white/[0.05] text-[#9AA6B8] transition hover:bg-white/[0.09] hover:text-white active:scale-[0.96]"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
              <a
                href={getYouTubeLaunchUrl(data.settings.youtube.hideHomeFeed)}
                rel="noopener noreferrer"
                className="flex h-9 items-center gap-1 rounded-2xl bg-white px-3 text-xs font-semibold text-[#0A0D12] transition hover:bg-emerald-50 active:scale-[0.97]"
              >
                <span>Открыть</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </article>
        )}

        {(!data.profile.enabledApps.instagram || !data.profile.enabledApps.youtube) && (
          <div className="flex flex-wrap gap-2">
            {!data.profile.enabledApps.instagram && (
              <button
                type="button"
                onClick={() => onEnableApp('instagram')}
                className="flex cursor-pointer items-center gap-1.5 rounded-2xl border border-dashed border-white/15 px-3.5 py-2.5 text-xs font-medium text-[#9AA6B8] transition hover:border-emerald-400/40 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Добавить Instagram</span>
              </button>
            )}
            {!data.profile.enabledApps.youtube && (
              <button
                type="button"
                onClick={() => onEnableApp('youtube')}
                className="flex cursor-pointer items-center gap-1.5 rounded-2xl border border-dashed border-white/15 px-3.5 py-2.5 text-xs font-medium text-[#9AA6B8] transition hover:border-emerald-400/40 hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Добавить YouTube</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Gentle setup prompt when userscript is not yet detected */}
      {!bridge.connected && (
        <button
          type="button"
          onClick={onOpenSetup}
          className="glass-card flex w-full cursor-pointer items-center gap-3.5 rounded-3xl p-4 text-left transition hover:border-emerald-400/25 active:scale-[0.99]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-400/12 text-emerald-300">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-white">Подключи скрипт за 2 минуты</div>
            <p className="mt-0.5 text-xs text-[#8A96A8]">
              Чтобы Reels и Shorts реально вырезались в Safari и считалась статистика
            </p>
          </div>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#6F7C8F]" />
        </button>
      )}
    </div>
  );
}
