import { useState } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { DAILY_MINUTE_PRESETS } from '../lib/defaults';
import { FocusLiteMark, InstagramMark, YouTubeMark } from './AppLogo';

interface OnboardingProps {
  onComplete: (payload: {
    name: string;
    dailyDoomscrollMinutes: number;
    enabledApps: { instagram: boolean; youtube: boolean };
  }) => void;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState<number>(90);
  const [instagram, setInstagram] = useState(true);
  const [youtube, setYoutube] = useState(true);

  const canSubmit = instagram || youtube;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    onComplete({
      name: name.trim(),
      dailyDoomscrollMinutes: minutes,
      enabledApps: { instagram, youtube },
    });
  };

  return (
    <div className="focus-shell flex min-h-dvh flex-col items-center justify-center px-5 py-8">
      <form onSubmit={handleSubmit} className="w-full max-w-[420px] space-y-6">
        <div className="flex flex-col items-center text-center">
          <FocusLiteMark size={64} />
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-white">FocusLite</h1>
          <p className="mt-1.5 max-w-[300px] text-sm leading-relaxed text-[#94A0B2]">
            Соцсети без Reels и Shorts. Локально на устройстве, бесплатно и без аккаунтов.
          </p>
        </div>

        <div className="glass-card space-y-5 rounded-3xl p-5">
          <div>
            <label
              htmlFor="focuslite-name"
              className="block text-xs font-medium text-[#94A0B2]"
            >
              Как тебя называть? <span className="text-[#5F6C7F]">(необязательно)</span>
            </label>
            <input
              id="focuslite-name"
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например, Макс"
              className="mt-2 w-full rounded-2xl border border-white/8 bg-[#0C1016] px-4 py-3 text-sm text-white placeholder-[#566376] outline-none transition focus:border-emerald-400/50"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-[#94A0B2]">
              Сколько примерно уходило на короткие ролики в день?
            </p>
            <div className="mt-2.5 grid grid-cols-5 gap-1.5">
              {DAILY_MINUTE_PRESETS.map((preset) => {
                const selected = minutes === preset.minutes;
                return (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => setMinutes(preset.minutes)}
                    className={`cursor-pointer rounded-xl py-2.5 text-xs font-medium transition active:scale-[0.97] ${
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

          <div>
            <p className="text-xs font-medium text-[#94A0B2]">Что очищаем в первую очередь?</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setInstagram((v) => !v)}
                className={`relative flex cursor-pointer items-center gap-2.5 rounded-2xl p-3 pr-8 text-left transition active:scale-[0.98] ${
                  instagram
                    ? 'bg-white/[0.06] ring-1 ring-emerald-400/45'
                    : 'bg-[#0D1117] opacity-60 ring-1 ring-white/6'
                }`}
              >
                <InstagramMark size={34} />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-white">Instagram</div>
                  <div className="whitespace-nowrap text-[11px] text-[#8A96A8]">Без Reels</div>
                </div>
                <span
                  className={`absolute top-2.5 right-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full ${
                    instagram ? 'bg-emerald-400 text-[#07140E]' : 'bg-white/8 text-transparent'
                  }`}
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => setYoutube((v) => !v)}
                className={`relative flex cursor-pointer items-center gap-2.5 rounded-2xl p-3 pr-8 text-left transition active:scale-[0.98] ${
                  youtube
                    ? 'bg-white/[0.06] ring-1 ring-emerald-400/45'
                    : 'bg-[#0D1117] opacity-60 ring-1 ring-white/6'
                }`}
              >
                <YouTubeMark size={34} />
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-white">YouTube</div>
                  <div className="whitespace-nowrap text-[11px] text-[#8A96A8]">Без Shorts</div>
                </div>
                <span
                  className={`absolute top-2.5 right-2.5 flex h-4.5 w-4.5 items-center justify-center rounded-full ${
                    youtube ? 'bg-emerald-400 text-[#07140E]' : 'bg-white/8 text-transparent'
                  }`}
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              </button>
            </div>
            {!canSubmit && (
              <p className="mt-2 text-xs text-amber-400">Выбери хотя бы одно приложение</p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-400 px-5 py-3.5 text-sm font-semibold text-[#06130D] shadow-lg shadow-emerald-500/15 transition hover:bg-emerald-300 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Запустить щит</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
