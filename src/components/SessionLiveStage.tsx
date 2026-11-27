import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Radio, Settings as SettingsIcon } from 'lucide-react';
import { ThemeTokens } from '../constants/themes';
import { SEMINAR_SLIDES } from '../constants/slides';
import { SeminarSettings } from '../types';
import { formatCurrentClock, formatDisplayTime } from '../utils/timeUtils';

interface SessionLiveStageProps {
  settings: SeminarSettings;
  theme: ThemeTokens;
  nowMs: number;
  onOpenSettings: () => void;
}

export function SessionLiveStage({
  settings,
  theme,
  nowMs,
  onOpenSettings,
}: SessionLiveStageProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SEMINAR_SLIDES.length);
      setImgFailed(false);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  const formattedStartTime = formatDisplayTime(settings.targetTimestamp);
  const formattedLocalClock = formatCurrentClock(nowMs);
  const activeSlide = SEMINAR_SLIDES[slideIdx];

  return (
    <motion.div
      key="session-live-transition"
      initial={{ opacity: 0, scale: 1.025 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 flex flex-1 min-h-0 flex-col justify-between overflow-hidden px-6 py-4 md:px-10 lg:px-14"
    >
      {/* Expanding Architectural Broadcast Ring Accent behind center */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        <motion.div
          initial={{ scale: 0.55, opacity: 0.45 }}
          animate={{ scale: 1.65, opacity: 0 }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
          className={`h-[420px] w-[420px] rounded-full border ${theme.borderClass}`}
        />
        <motion.div
          initial={{ scale: 0.45, opacity: 0.35 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 2.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className={`absolute h-[420px] w-[420px] rounded-full border ${theme.borderClass}`}
        />
      </div>

      {/* Main Centered Broadcast Transition Grid */}
      <div className="relative z-10 mx-auto my-auto grid w-full max-w-[1320px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Live Session Starting Headline & Guidance */}
        <div className="lg:col-span-6 flex flex-col items-center text-center lg:items-start lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2.5"
          >
            <Radio className={`h-4 w-4 ${theme.accentTextClass}`} />
            <span
              className={`text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] ${theme.accentTextClass}`}
            >
              {settings.platformName}
            </span>
          </motion.div>

          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className={`mt-3 h-0.5 w-16 origin-center lg:origin-left ${theme.progressFillClass}`}
          />

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            style={{ textWrap: 'balance' }}
            className={`mt-4 font-display text-[clamp(2rem,4.2vw,3.5rem)] font-semibold tracking-tight leading-[1.08] ${theme.textPrimaryClass}`}
          >
            Session Is Starting Now
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.34, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className={`mt-3 text-base sm:text-lg font-medium ${theme.textSecondaryClass}`}
          >
            {settings.meetingTitle}
          </motion.p>

          {/* Structured Live Transition Info Box */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.42, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className={`mt-6 w-full rounded-2xl border p-5 sm:p-6 text-left shadow-sm ${theme.surfaceClass} ${theme.borderClass}`}
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className={`mt-0.5 h-5 w-5 shrink-0 ${theme.accentTextClass}`}
              />
              <div>
                <div className={`text-sm font-semibold ${theme.textPrimaryClass}`}>
                  Counselor & Host Joining Live
                </div>
                <p className={`mt-1 text-xs sm:text-sm leading-relaxed ${theme.textSecondaryClass}`}>
                  Thank you for waiting. Please keep your microphone muted as our{' '}
                  {settings.hostLabel.trim() || 'counseling team'} opens the live
                  presentation.
                </p>
              </div>
            </div>

            <div
              className={`mt-4 grid grid-cols-2 gap-4 border-t pt-4 ${theme.borderClass}`}
            >
              <div>
                <div className={`text-[11px] ${theme.textMutedClass}`}>
                  Scheduled Time
                </div>
                <div
                  className={`mt-0.5 font-mono tabular-nums text-sm font-semibold ${theme.textPrimaryClass}`}
                >
                  {formattedStartTime}
                </div>
              </div>
              <div>
                <div className={`text-[11px] ${theme.textMutedClass}`}>
                  Current Clock
                </div>
                <div
                  className={`mt-0.5 font-mono tabular-nums text-sm font-semibold ${theme.textPrimaryClass}`}
                >
                  {formattedLocalClock}
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.4 }}
            className="mt-4 flex items-center gap-4"
          >
            <button
              type="button"
              onClick={onOpenSettings}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-medium transition-colors ${theme.surfaceClass} ${theme.borderClass} ${theme.textSecondaryClass} hover:opacity-85`}
            >
              <SettingsIcon className="h-3.5 w-3.5" />
              <span>Set Next Session Time</span>
            </button>
          </motion.div>
        </div>

        {/* Right Column: Featured 16:9 Live Broadcast Stage Visual */}
        <motion.div
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.28, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6"
        >
          <div
            className={`overflow-hidden rounded-2xl border shadow-xl ${theme.surfaceClass} ${theme.borderClass}`}
          >
            <div className="relative aspect-video w-full overflow-hidden">
              {imgFailed ? (
                <div
                  className={`flex h-full w-full flex-col items-center justify-center px-6 text-center ${theme.surfaceElevatedClass}`}
                >
                  <span className={`text-base font-semibold ${theme.accentTextClass}`}>
                    {settings.platformName}
                  </span>
                  <span className={`mt-1 text-xs ${theme.textMutedClass}`}>
                    {settings.meetingTitle}
                  </span>
                </div>
              ) : (
                <>
                  <motion.img
                    key={activeSlide.src}
                    src={activeSlide.src}
                    alt={activeSlide.title}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    initial={{ scale: 1.05, opacity: 0.7 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-5 py-4 text-left">
                    <div className="text-sm sm:text-base font-semibold text-white">
                      {activeSlide.title}
                    </div>
                    <div className="text-xs text-white/80">
                      {activeSlide.subtitle}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
