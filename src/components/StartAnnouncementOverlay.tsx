import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Clock, Music, Volume2, X } from 'lucide-react';
import { ThemeTokens } from '../constants/themes';
import { SEMINAR_SLIDES, SeminarSlide } from '../constants/slides';
import { SeminarSettings } from '../types';
import { formatDisplayTime, getRemainingBreakdown } from '../utils/timeUtils';
import { AmbientBackdrop } from './AmbientBackdrop';

interface StartAnnouncementOverlayProps {
  isOpen: boolean;
  isSpotlightAudioPlaying: boolean;
  isPopupMusicPlaying: boolean;
  totalDisplaySeconds: number;
  secondsRemainingInPopup: number;
  onClose: () => void;
  settings: SeminarSettings;
  theme: ThemeTokens;
  nowMs: number;
}

function SeminarFrameCard({
  slide,
  theme,
}: {
  slide: SeminarSlide;
  theme: ThemeTokens;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`overflow-hidden rounded-2xl border shadow-lg ${theme.surfaceClass} ${theme.borderClass}`}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        {imgFailed ? (
          <div
            className={`flex h-full w-full flex-col items-center justify-center px-6 text-center ${theme.surfaceElevatedClass}`}
          >
            <span className={`text-sm font-semibold ${theme.accentTextClass}`}>
              {slide.title}
            </span>
            <span className={`mt-1 text-xs ${theme.textMutedClass}`}>
              {slide.subtitle}
            </span>
          </div>
        ) : (
          <>
            <img
              src={slide.src}
              alt={`${slide.title} — ${slide.subtitle}`}
              loading="eager"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-4 py-3 text-left">
              <div className="text-xs sm:text-sm font-semibold text-white">
                {slide.title}
              </div>
              <div className="text-[11px] text-white/80">{slide.subtitle}</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function StartAnnouncementOverlay({
  isOpen,
  isSpotlightAudioPlaying,
  isPopupMusicPlaying,
  totalDisplaySeconds,
  secondsRemainingInPopup,
  onClose,
  settings,
  theme,
  nowMs,
}: StartAnnouncementOverlayProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const formattedStartTime = formatDisplayTime(settings.targetTimestamp);
  const [timeDigits, timePeriod] = formattedStartTime.split(' ');
  const remaining = getRemainingBreakdown(settings.targetTimestamp, nowMs);

  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const scrollingSlides = [...SEMINAR_SLIDES, ...SEMINAR_SLIDES];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="start-announcement-fullscreen"
          initial={{ opacity: 0, scale: 1.015 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.99 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className={`fixed inset-0 z-40 flex h-dvh w-screen flex-col justify-between overflow-hidden ${theme.bgClass} ${theme.textPrimaryClass}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="announcement-heading"
        >
          {/* Theme-matched Full-Screen Ambient Backdrop */}
          <AmbientBackdrop theme={theme} effect={settings.visualEffect} />

          {/* Top Bar */}
          <header
            className={`relative z-10 flex shrink-0 items-center justify-between border-b px-6 py-3 md:px-10 ${theme.borderClass}`}
          >
            <motion.span
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className={`font-display text-sm sm:text-base font-semibold tracking-tight ${theme.textPrimaryClass}`}
            >
              {settings.platformName}
            </motion.span>

            {/* Top-Right Cross Icon Only */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close start time screen"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${theme.surfaceClass} ${theme.borderClass} ${theme.textSecondaryClass} hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 ${theme.accentRingClass}`}
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          {/* Full-Screen Widescreen Stage: Refined Editorial Left Card + Top-to-Bottom Scrolling 16:9 Gallery */}
          <main className="relative z-10 flex flex-1 min-h-0 items-center overflow-hidden px-6 py-4 md:px-10 lg:px-14">
            <div className="mx-auto grid h-full w-full max-w-[1340px] grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: Centered, Balanced Museum-Grade Typographic Schedule Card */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className={`lg:col-span-6 flex flex-col items-center text-center rounded-2xl border p-6 sm:p-8 lg:p-9 shadow-sm ${theme.surfaceClass} ${theme.borderClass}`}
              >
                {/* Symmetric Header Row: Spacer · Centered Editorial Eyebrow · 20s Circular Ring */}
                <div className="grid w-full grid-cols-[3.5rem_1fr_3.5rem] items-center gap-3">
                  <div className="h-14 w-14" aria-hidden="true" />

                  <div className="flex min-w-0 flex-col items-center text-center">
                    <div
                      className={`h-0.5 w-12 rounded-full ${theme.progressFillClass}`}
                    />
                    <p
                      className={`mt-3 text-[11px] font-semibold uppercase tracking-[0.2em] ${theme.accentTextClass}`}
                    >
                      Official Session Schedule
                    </p>
                    <p
                      className={`mt-1 truncate max-w-full text-xs sm:text-sm font-medium ${theme.textSecondaryClass}`}
                    >
                      {settings.platformName}
                    </p>
                  </div>

                  {/* Live 20s Circular Countdown Ring */}
                  <div
                    className="relative flex h-14 w-14 shrink-0 items-center justify-center justify-self-end"
                    aria-label={`${secondsRemainingInPopup} seconds remaining`}
                  >
                    <svg
                      className="absolute inset-0 h-14 w-14 -rotate-90"
                      viewBox="0 0 56 56"
                      aria-hidden="true"
                    >
                      <circle
                        cx="28"
                        cy="28"
                        r={ringRadius}
                        fill="none"
                        stroke={theme.gridStroke}
                        strokeWidth="2.5"
                      />
                      <motion.circle
                        cx="28"
                        cy="28"
                        r={ringRadius}
                        fill="none"
                        stroke={theme.previewAccent}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        initial={{ strokeDashoffset: ringCircumference }}
                        animate={{ strokeDashoffset: 0 }}
                        transition={{
                          duration: totalDisplaySeconds,
                          ease: 'linear',
                        }}
                      />
                    </svg>
                    <span
                      className={`font-mono tabular-nums text-xs font-semibold ${theme.textPrimaryClass}`}
                    >
                      {Math.max(0, secondsRemainingInPopup)}s
                    </span>
                  </div>
                </div>

                {/* Bold Centered Seminar Heading */}
                <motion.h2
                  id="announcement-heading"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.16,
                    duration: 0.45,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{ textWrap: 'balance' }}
                  className={`mt-4 max-w-lg font-display text-[clamp(1.6rem,2.9vw,2.5rem)] font-semibold tracking-tight leading-[1.1] ${theme.textPrimaryClass}`}
                >
                  {settings.meetingTitle}
                </motion.h2>

                {/* Centered Typographic Start Time Showcase with Hairline Dividers */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.24,
                    duration: 0.48,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`mt-6 flex w-full flex-col items-center border-y py-5 sm:py-6 text-center ${theme.borderClass}`}
                >
                  <div className="flex items-center justify-center gap-2">
                    <Clock className={`h-3.5 w-3.5 ${theme.accentTextClass}`} />
                    <span
                      className={`text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] ${theme.textMutedClass}`}
                    >
                      Live Seminar Begins Promptly At
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-baseline justify-center gap-3">
                    <span
                      className={`font-mono tabular-nums text-[clamp(3.25rem,6.8vw,5.4rem)] font-bold tracking-tight leading-none ${theme.accentTextClass}`}
                    >
                      {timeDigits}
                    </span>
                    {timePeriod && (
                      <span
                        className={`font-display text-2xl sm:text-3xl font-semibold tracking-wide ${theme.textPrimaryClass}`}
                      >
                        {timePeriod}
                      </span>
                    )}
                  </div>
                </motion.div>

                {/* Structured Centered 2-Column Editorial Telemetry Strip */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.32,
                    duration: 0.42,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="mt-5 grid w-full grid-cols-1 sm:grid-cols-2 gap-4"
                >
                  <div
                    className={`rounded-xl border px-4 py-3 text-center ${theme.surfaceElevatedClass} ${theme.borderClass}`}
                  >
                    <div
                      className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${theme.textMutedClass}`}
                    >
                      Time Remaining
                    </div>
                    <div
                      className={`mt-1 text-sm font-semibold ${theme.textPrimaryClass}`}
                    >
                      {remaining.isLive
                        ? 'Starting now'
                        : remaining.humanReadable}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border px-4 py-3 text-center ${theme.surfaceElevatedClass} ${theme.borderClass}`}
                  >
                    <div
                      className={`text-[10px] font-semibold uppercase tracking-[0.14em] ${theme.textMutedClass}`}
                    >
                      Presented By
                    </div>
                    <div
                      className={`mt-1 truncate text-sm font-semibold ${theme.textPrimaryClass}`}
                    >
                      {settings.hostLabel.trim() || 'Unity Counseling Team'}
                    </div>
                  </div>
                </motion.div>

                {/* Subtle Active Audio / Background Music Bar */}
                {(isSpotlightAudioPlaying || isPopupMusicPlaying) && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.36, duration: 0.3 }}
                    className={`mt-4 flex w-full items-center justify-between border-t pt-3.5 text-xs ${theme.borderClass} ${theme.textSecondaryClass}`}
                  >
                    <div className="inline-flex items-center gap-2">
                      {isSpotlightAudioPlaying ? (
                        <Volume2 className={`h-3.5 w-3.5 ${theme.accentTextClass}`} />
                      ) : (
                        <Music className={`h-3.5 w-3.5 ${theme.accentTextClass}`} />
                      )}
                      <span className="font-medium">
                        {isSpotlightAudioPlaying && isPopupMusicPlaying
                          ? 'Announcement & soft background music'
                          : isSpotlightAudioPlaying
                          ? 'Playing announcement audio'
                          : 'Soft background music active'}
                      </span>
                    </div>

                    <div className="flex h-3 items-end gap-0.5">
                      {[0.45, 0.85, 0.6, 0.95, 0.55].map((h, i) => (
                        <span
                          key={i}
                          className={`w-1 rounded-sm ${theme.progressFillClass}`}
                          style={{ height: `${Math.round(h * 100)}%` }}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>

              {/* Right Column: Top-to-Bottom Scrolling 16:9 YouTube-Frame Seminar Images */}
              <div
                className="relative hidden lg:block h-full max-h-[78dvh] overflow-hidden lg:col-span-6"
                style={{
                  maskImage:
                    'linear-gradient(to bottom, transparent 0%, #000 10%, #000 90%, transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to bottom, transparent 0%, #000 10%, #000 90%, transparent 100%)',
                }}
              >
                <motion.div
                  initial={{ y: '-50%' }}
                  animate={{ y: '0%' }}
                  transition={{
                    duration: 64,
                    ease: 'linear',
                    repeat: Infinity,
                  }}
                  className="flex flex-col gap-5 py-2 will-change-transform"
                >
                  {scrollingSlides.map((slide, idx) => (
                    <SeminarFrameCard
                      key={`${slide.src}-${idx}`}
                      slide={slide}
                      theme={theme}
                    />
                  ))}
                </motion.div>
              </div>
            </div>
          </main>

          {/* Quiet Footer + Sleek Full-Width 20s Progress Sweep */}
          <footer className="relative z-10 shrink-0">
            <div
              className={`flex items-center justify-between px-6 py-2.5 text-[11px] md:px-10 ${theme.textMutedClass}`}
            >
              <span>{settings.platformName}</span>
              <span>Counseling Live Seminar</span>
            </div>
            <div className={`h-1 w-full ${theme.progressTrackClass}`}>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: totalDisplaySeconds, ease: 'linear' }}
                className={`h-full w-full origin-left ${theme.progressFillClass}`}
              />
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
