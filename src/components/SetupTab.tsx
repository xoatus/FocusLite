import { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  RotateCcw,
  Share2,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import type { FocusLiteData } from '../types/focus';
import type { BridgeStatus } from '../lib/bridge';
import { DAILY_MINUTE_PRESETS, SCRIPT_FILENAME } from '../lib/defaults';
import { exportDataJson, parseImportedJson } from '../lib/storage';

interface SetupTabProps {
  data: FocusLiteData;
  bridge: BridgeStatus;
  onUpdateProfile: (patch: Partial<FocusLiteData['profile']>) => void;
  onImportData: (next: FocusLiteData) => void;
  onResetAll: () => void;
}

type PlatformGuide = 'ios' | 'android' | 'desktop';

export function SetupTab({
  data,
  bridge,
  onUpdateProfile,
  onImportData,
  onResetAll,
}: SetupTabProps) {
  const [platform, setPlatform] = useState<PlatformGuide>('ios');
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const scriptUrl = new URL(SCRIPT_FILENAME, window.location.href).href;

  const copyText = async (text: string, label?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (label) {
        setShareNote(label);
        setTimeout(() => setShareNote(null), 2400);
      } else {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      setShareNote('Скопируй адрес вручную из строки браузера');
      setTimeout(() => setShareNote(null), 3000);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href.split('#')[0];
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'FocusLite — соцсети без Reels и Shorts',
          text: 'Бесплатный щит для Instagram и YouTube на iPhone, Android и ПК',
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled share sheet
      }
    }
    await copyText(shareUrl, 'Ссылка на FocusLite скопирована');
  };

  const handleExport = () => {
    const blob = new Blob([exportDataJson(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'focuslite-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseImportedJson(text);
    if (!parsed) {
      setImportError('Файл повреждён или не от FocusLite');
      return;
    }
    setImportError(null);
    onImportData(parsed);
  };

  return (
    <div className="space-y-5">
      <header className="pt-1">
        <h1 className="text-xl font-semibold tracking-tight text-white">Установка и профиль</h1>
        <p className="text-xs text-[#8A96A8]">
          Скрипт работает локально — логины и пароли никуда не отправляются
        </p>
      </header>

      {/* Engine status & install buttons */}
      <section className="glass-card space-y-4 rounded-3xl p-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
              bridge.connected
                ? 'bg-emerald-400/15 text-emerald-300'
                : 'bg-amber-400/14 text-amber-300'
            }`}
          >
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white">
              {bridge.connected
                ? `FocusLite Shield v${bridge.version} подключён`
                : 'Скрипт пока не подключён'}
            </div>
            <p className="text-xs text-[#8A96A8]">
              {bridge.connected
                ? 'Настройки и статистика синхронизируются автоматически'
                : 'Поставь бесплатное расширение и подключи наш скрипт ниже'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <a
            href={`./${SCRIPT_FILENAME}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-4 py-3 text-xs font-semibold text-[#06130D] transition hover:bg-emerald-300 active:scale-[0.985]"
          >
            <Download className="h-4 w-4" />
            <span>Открыть скрипт ({SCRIPT_FILENAME})</span>
          </a>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => copyText(scriptUrl)}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-white/[0.05] px-3 py-2.5 text-xs font-medium text-[#CBD5E1] transition hover:bg-white/[0.09] active:scale-[0.98]"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Скопировано' : 'Ссылка скрипта'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-white/[0.05] px-3 py-2.5 text-xs font-medium text-[#CBD5E1] transition hover:bg-white/[0.09] active:scale-[0.98]"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Скинуть другу</span>
            </button>
          </div>
        </div>

        {shareNote && <p className="text-center text-xs text-emerald-300">{shareNote}</p>}
      </section>

      {/* 3-step setup guide */}
      <section className="glass-card space-y-4 rounded-3xl p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">Как подключить за 2 минуты</h2>
          <div className="flex gap-1 rounded-xl bg-[#0C1016] p-0.5 ring-1 ring-white/[0.06]">
            {(
              [
                { id: 'ios', label: 'iPhone' },
                { id: 'android', label: 'Android' },
                { id: 'desktop', label: 'ПК' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPlatform(item.id)}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  platform === item.id
                    ? 'bg-[#1E2633] text-white'
                    : 'text-[#8492A6] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {platform === 'ios' && (
          <div className="space-y-3">
            <StepItem
              num="1"
              title="Поставь бесплатный Userscripts"
              desc="Открой App Store → найди Userscripts (от Justin Wasack, 0 ₽, open-source)."
              link={{
                href: 'https://apps.apple.com/app/userscripts/id1463298887',
                label: 'Открыть в App Store',
              }}
            />
            <StepItem
              num="2"
              title="Включи его для Safari"
              desc="Настройки iPhone → Safari → Расширения → Userscripts → Вкл и поставь «Разрешать всегда» на всех сайтах."
            />
            <StepItem
              num="3"
              title="Установи скрипт FocusLite"
              desc="Нажми зелёную кнопку «Открыть скрипт» выше → в Safari тапни по иконке расширения Userscripts → Install (или сохрани файл в папку Userscripts в «Файлах»)."
            />
            <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-400/[0.08] p-3 text-xs leading-relaxed text-emerald-100/90 ring-1 ring-emerald-400/20">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              <div>
                <span className="font-semibold text-emerald-200">Иконка на главный экран:</span>{' '}
                нажми «Поделиться» → «На экран Домой» и{' '}
                <span className="underline decoration-emerald-400/60 underline-offset-2">
                  выключи
                </span>{' '}
                галочку «Открывать как веб-приложение». Тогда иконка будет на рабочем столе, а
                расширения Safari продолжат работать.
              </div>
            </div>
          </div>
        )}

        {platform === 'android' && (
          <div className="space-y-3">
            <StepItem
              num="1"
              title="Открой FocusLite в Firefox или Edge"
              desc="Обычный Chrome на Android не поддерживает расширения, а Firefox и Edge — да."
            />
            <StepItem
              num="2"
              title="Поставь расширение Violentmonkey"
              desc="Меню браузера → Расширения → Violentmonkey (или Tampermonkey), бесплатно."
            />
            <StepItem
              num="3"
              title="Установи скрипт в 1 клик"
              desc="Нажми «Открыть скрипт» выше и подтверди установку. Затем добавь сайт на главный экран."
            />
          </div>
        )}

        {platform === 'desktop' && (
          <div className="space-y-3">
            <StepItem
              num="1"
              title="Поставь Violentmonkey или Tampermonkey"
              desc="Бесплатное расширение есть для Chrome, Edge, Firefox, Brave и Safari на Mac."
            />
            <StepItem
              num="2"
              title="Нажми «Открыть скрипт» выше"
              desc="Расширение само перехватит .user.js файл и покажет кнопку «Установить»."
            />
            <StepItem
              num="3"
              title="Обнови эту страницу"
              desc="Статус сверху станет зелёным — теперь все тумблеры и статистика работают вживую."
            />
          </div>
        )}
      </section>

      {/* Local profile & backup */}
      <section className="glass-card space-y-4 rounded-3xl p-4">
        <h2 className="text-sm font-semibold text-white">Локальный профиль</h2>

        <div>
          <label htmlFor="profile-name" className="block text-xs text-[#8A96A8]">
            Имя
          </label>
          <input
            id="profile-name"
            type="text"
            maxLength={40}
            value={data.profile.name}
            onChange={(e) => onUpdateProfile({ name: e.target.value })}
            placeholder="Например, Макс"
            className="mt-1.5 w-full rounded-2xl border border-white/8 bg-[#0C1016] px-3.5 py-2.5 text-sm text-white placeholder-[#566376] outline-none focus:border-emerald-400/50"
          />
        </div>

        <div>
          <span className="block text-xs text-[#8A96A8]">
            Сколько раньше уходило на короткие ролики в день
          </span>
          <div className="mt-2 grid grid-cols-5 gap-1.5">
            {DAILY_MINUTE_PRESETS.map((preset) => {
              const selected = data.profile.dailyDoomscrollMinutes === preset.minutes;
              return (
                <button
                  key={preset.minutes}
                  type="button"
                  onClick={() => onUpdateProfile({ dailyDoomscrollMinutes: preset.minutes })}
                  className={`cursor-pointer rounded-xl py-2 text-xs font-medium transition ${
                    selected
                      ? 'bg-emerald-400/18 text-emerald-300 ring-1 ring-emerald-400/45'
                      : 'bg-[#0D1117] text-[#9AA6B8] ring-1 ring-white/6 hover:bg-[#161C24]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleExport}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-white/[0.05] px-3 py-2.5 text-xs font-medium text-[#CBD5E1] transition hover:bg-white/[0.09]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Бэкап JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-white/[0.05] px-3 py-2.5 text-xs font-medium text-[#CBD5E1] transition hover:bg-white/[0.09]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Восстановить</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {importError && <p className="text-xs text-rose-400">{importError}</p>}

        <div className="border-t border-white/[0.06] pt-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex cursor-pointer items-center gap-1.5 text-xs text-[#7D8A9E] transition hover:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Сбросить профиль и статистику</span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-rose-500/10 p-3 ring-1 ring-rose-500/25">
              <span className="text-xs text-rose-200">Точно сбросить всё?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="cursor-pointer rounded-xl bg-white/10 px-3 py-1.5 text-xs text-white"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetAll();
                  }}
                  className="cursor-pointer rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Сбросить
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StepItem({
  num,
  title,
  desc,
  link,
}: {
  num: string;
  title: string;
  desc: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-xs font-semibold text-emerald-300">
        {num}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-white">{title}</div>
        <p className="mt-0.5 text-xs leading-relaxed text-[#8A96A8]">{desc}</p>
        {link && (
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-emerald-300 hover:text-emerald-200"
          >
            <span>{link.label}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </div>
  );
}
