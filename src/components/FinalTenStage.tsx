import { AnimatePresence, motion } from 'motion/react';
import { ThemeTokens } from '../constants/themes';
import { SeminarSettings } from '../types';
import { formatDisplayTime } from '../utils/timeUtils';

interface FinalTenStageProps {
  secondsLeft: number;
  settings: SeminarSettings;
  theme: ThemeTokens;
}

export function FinalTenStage({
  secondsLeft,
  settings,
  theme,
}: FinalTenStageProps) {
  const clampedSec = Math.max(1, Math.min(10, secondsLeft));
  const formattedStartTime = formatDisplayTime(settings.targetTimestamp);

  // Precision SVG ring geometry (viewBox 0 0 280 280)
  const radius = 118;
  const circumference = 2 * Math.PI * radius;
  const progressRatio = clampedSec / 10;
  const strokeOffset = circumference * (1 - progressRatio);
  const isFinalThree = clampedSec <= 3;

  return (
    <motion.main
      key="final-ten-stage"
      initial={{ opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)' }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 flex flex-1 min-h-0 flex-col items-center justify-center overflow-hidden px-6 py-4"
      aria-label="Final 10-second countdown"
    >
      {/* Subtle radial stage glow behind the monumental timer */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        aria-hidden="true"
      >
        <motion.div
          animate={{
            scale: isFinalThree ? [1, 1.08, 1] : [1, 1.03, 1],
            opacity: isFinalThree ? 0.24 : 0.14,
          }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
          className="h-[460px] w-[460px] rounded-full blur-3xl"
          style={{ backgroundColor: theme.previewAccent }}
        />
      </div>

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center text-center">
        {/* Platform & Meeting Header */}
        <motion.p
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className={`text-xs sm:text-sm font-bold uppercase tracking-[0.22em] ${theme.accentTextClass}`}
        >
          {settings.platformName}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.04 }}
          style={{ textWrap: 'balance' }}
          className={`mt-1 font-display text-lg sm:text-2xl font-semibold tracking-tight ${theme.textPrimaryClass}`}
        >
          {settings.meetingTitle}
        </motion.h1>

        {/* Giant Animated Circular Countdown Ring + Per-Second Pulse */}
        <div className="relative mt-5 sm:mt-7 flex items-center justify-center">
          {/* Expanding concentric pulse wave triggered cleanly on each second tick */}
          <AnimatePresence>
            <motion.div
              key={`pulse-${clampedSec}`}
              initial={{ scale: 0.92, opacity: isFinalThree ? 0.65 : 0.42 }}
              animate={{ scale: 1.38, opacity: 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute h-[240px] w-[240px] sm:h-[290px] sm:w-[290px] md:h-[320px] md:w-[320px] rounded-full border-2"
              style={{ borderColor: theme.previewAccent }}
              aria-hidden="true"
            />
          </AnimatePresence>

          {/* Elevated circular dial housing */}
          <div
            className={`relative flex h-[240px] w-[240px] sm:h-[290px] sm:w-[290px] md:h-[320px] md:w-[320px] items-center justify-center rounded-full border shadow-2xl ${theme.surfaceClass} ${theme.borderClass}`}
          >
            {/* Precision SVG Sweep Gauge */}
            <svg
              className="absolute inset-0 h-full w-full -rotate-90 p-2"
              viewBox="0 0 280 280"
              aria-hidden="true"
            >
              {/* Subtle outer 40-tick broadcast dial markers */}
              {Array.from({ length: 40 }, (_, i) => {
                const angle = (i * 360) / 40;
                const isMajor = i % 4 === 0;
                return (
                  <line
                    key={i}
                    x1="140"
                    y1={isMajor ? '6' : '9'}
                    x2="140"
                    y2="14"
                    stroke={theme.gridStroke}
                    strokeWidth={isMajor ? '2' : '1.25'}
                    strokeLinecap="round"
                    transform={`rotate(${angle} 140 140)`}
                  />
                );
              })}

              {/* Track Circle */}
              <circle
                cx="140"
                cy="140"
                r={radius}
                fill="none"
                stroke={theme.gridStroke}
                strokeWidth="7"
              />

              {/* Animated Remaining Sweep */}
              <motion.circle
                cx="140"
                cy="140"
                r={radius}
                fill="none"
                stroke={theme.previewAccent}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                animate={{ strokeDashoffset: strokeOffset }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>

            {/* Giant Pop-Animated Countdown Number */}
            <div className="relative flex flex-col items-center justify-center">
              <span
                className={`mb-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] ${theme.textMutedClass}`}
              >
                Starting In
              </span>

              <div className="relative flex h-[96px] sm:h-[124px] md:h-[140px] items-center justify-center overflow-visible">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={clampedSec}
                    initial={{
                      opacity: 0,
                      scale: 1.42,
                      y: -8,
                      filter: 'blur(6px)',
                    }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      y: 0,
                      filter: 'blur(0px)',
                    }}
                    exit={{
                      opacity: 0,
                      scale: 0.72,
                      y: 10,
                      filter: 'blur(4px)',
                    }}
                    transition={{
                      duration: 0.34,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    role="timer"
                    aria-live="assertive"
                    className={`font-mono tabular-nums text-[clamp(4.75rem,min(15vw,18dvh),8.75rem)] font-bold tracking-tighter leading-none select-none ${theme.accentTextClass}`}
                  >
                    {clampedSec}
                  </motion.span>
                </AnimatePresence>
              </div>

              <span
                className={`mt-1 text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em] ${theme.textSecondaryClass}`}
              >
                {clampedSec === 1 ? 'Second' : 'Seconds'}
              </span>
            </div>
          </div>
        </div>

        {/* 10-Step Precision Progress Bar */}
        <div
          className="mt-6 sm:mt-8 flex w-full max-w-md items-center justify-center gap-2"
          aria-hidden="true"
        >
          {Array.from({ length: 10 }, (_, idx) => {
            const stepNum = 10 - idx;
            const active = clampedSec <= stepNum;
            return (
              <motion.span
                key={stepNum}
                animate={{
                  scaleY: active ? 1.25 : 1,
                  opacity: active ? 1 : 0.45,
                }}
                transition={{ duration: 0.25 }}
                className={`h-2 flex-1 rounded-full ${
                  active ? theme.progressFillClass : theme.progressTrackClass
                }`}
              />
            );
          })}
        </div>

        {/* Calm Broadcast Guidance Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className={`mt-4 text-xs sm:text-sm font-medium ${theme.textSecondaryClass}`}
        >
          Session begins at{' '}
          <strong className={`font-semibold ${theme.textPrimaryClass}`}>
            {formattedStartTime}
          </strong>{' '}
          · Please keep your microphone muted
        </motion.p>
      </div>
    </motion.main>
  );
}
