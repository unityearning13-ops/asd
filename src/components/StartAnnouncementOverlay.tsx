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
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 py-3 text-left">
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
  const remaining = getRemainingBreakdown(settings.targetTimestamp, nowMs);

  const ringRadius = 28;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const scrollingSlides = [...SEMINAR_SLIDES, ...SEMINAR_SLIDES];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="start-announcement-fullscreen"
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.985 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className={`fixed inset-0 z-40 flex h-dvh w-screen flex-col justify-between overflow-hidden ${theme.bgClass} ${theme.textPrimaryClass}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="announcement-heading"
        >
          {/* Theme-matched Full-Screen Ambient Backdrop */}
          <AmbientBackdrop theme={theme} effect={settings.visualEffect} />

          {/* Top Bar Inside Full-Screen Stage */}
          <header
            className={`relative z-10 flex shrink-0 items-center justify-between border-b px-6 py-3 md:px-10 ${theme.borderClass}`}
          >
            <motion.span
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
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

          {/* Full-Screen Widescreen Stage: Left Start Announcement + Right Top-to-Bottom Scrolling 16:9 Gallery */}
          <main className="relative z-10 flex-1 min-h-0 overflow-hidden px-6 py-4 md:px-10 lg:px-14">
            <div className="mx-auto grid h-full max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              {/* Left Column: Start Time Announcement */}
              <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
                {/* Animated 14-Second Circular Timepiece Emblem */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.75 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    delay: 0.1,
                    duration: 0.45,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative flex h-16 w-16 items-center justify-center"
                >
                  <svg
                    className="absolute inset-0 h-16 w-16 -rotate-90"
                    viewBox="0 0 64 64"
                    aria-hidden="true"
                  >
                    <circle
                      cx="32"
                      cy="32"
                      r={ringRadius}
                      fill="none"
                      stroke={theme.gridStroke}
                      strokeWidth="2.5"
                    />
                    <motion.circle
                      cx="32"
                      cy="32"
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
                  <Clock className={`h-6 w-6 ${theme.accentTextClass}`} />
                </motion.div>

                {/* Architectural Divider Line Reveal */}
                <motion.div
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{
                    delay: 0.16,
                    duration: 0.5,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`mt-5 h-px w-24 origin-center lg:origin-left ${theme.progressFillClass}`}
                />

                {/* Platform Label */}
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.2,
                    duration: 0.38,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`mt-4 text-xs sm:text-sm font-semibold tracking-wide ${theme.accentTextClass}`}
                >
                  {settings.platformName}
                </motion.p>

                {/* Seminar Heading */}
                <motion.h2
                  id="announcement-heading"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.24,
                    duration: 0.45,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{ textWrap: 'balance' }}
                  className={`mt-2 font-display text-[clamp(1.65rem,3vw,2.75rem)] font-semibold tracking-tight leading-[1.15] ${theme.textPrimaryClass}`}
                >
                  {settings.meetingTitle}
                </motion.h2>

                {/* Lead-in Copy */}
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.3,
                    duration: 0.4,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`mt-3 text-sm sm:text-lg font-medium ${theme.textSecondaryClass}`}
                >
                  The live session will begin promptly at
                </motion.p>

                {/* Massive Full-Screen Start Time Display */}
                <motion.div
                  initial={{ opacity: 0, y: 22, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{
                    delay: 0.36,
                    duration: 0.52,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`mt-4 font-mono tabular-nums text-[clamp(3.75rem,9vw,7.25rem)] font-bold tracking-tight leading-none ${theme.accentTextClass}`}
                >
                  {formattedStartTime}
                </motion.div>

                {/* Remaining Time & Host Metadata */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.44,
                    duration: 0.4,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-x-2.5 gap-y-1 text-sm sm:text-base font-medium ${theme.textMutedClass}`}
                >
                  <span>
                    {remaining.isLive
                      ? 'The seminar is starting now'
                      : remaining.humanReadable}
                  </span>
                  {settings.hostLabel.trim() && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Hosted by {settings.hostLabel}</span>
                    </>
                  )}
                </motion.div>

                {/* Subtle Active Audio / Soft Background Music Indicator */}
                {(isSpotlightAudioPlaying || isPopupMusicPlaying) && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3, duration: 0.3 }}
                    className={`mt-4 inline-flex items-center gap-2 text-xs sm:text-sm font-medium ${theme.textSecondaryClass}`}
                  >
                    {isSpotlightAudioPlaying ? (
                      <Volume2 className={`h-4 w-4 ${theme.accentTextClass}`} />
                    ) : (
                      <Music className={`h-4 w-4 ${theme.accentTextClass}`} />
                    )}
                    <span>
                      {isSpotlightAudioPlaying && isPopupMusicPlaying
                        ? 'Playing announcement & soft music'
                        : isSpotlightAudioPlaying
                        ? 'Playing announcement audio'
                        : 'Playing soft background music'}
                    </span>
                  </motion.div>
                )}
              </div>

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

          {/* Quiet Footer + Sleek Full-Width 14s Progress Sweep */}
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
