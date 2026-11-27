import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ThemeTokens } from '../constants/themes';
import { SEMINAR_SLIDES, SeminarSlide } from '../constants/slides';
import { CustomAudioTrackMeta, SeminarSettings } from '../types';
import { POPUP_BG_MUSIC_OPTIONS } from '../utils/audioEngine';
import {
  formatCurrentClock,
  formatDisplayTime,
  formatIntervalLabel,
  getRemainingBreakdown,
} from '../utils/timeUtils';

interface CountdownStageProps {
  settings: SeminarSettings;
  theme: ThemeTokens;
  customTracks: CustomAudioTrackMeta[];
  nowMs: number;
  nextChimeInSeconds: number | null;
  nextSpotlightInSeconds: number | null;
  isAudioPlaying: boolean;
  onOpenSettings: () => void;
}

function ShowcaseCard({
  slide,
  theme,
}: {
  slide: SeminarSlide;
  theme: ThemeTokens;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      className={`group relative overflow-hidden rounded-xl border shadow-sm transition-all duration-300 hover:-translate-y-0.5 ${theme.surfaceClass} ${theme.borderClass}`}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        {imgFailed ? (
          <div
            className={`flex h-full w-full flex-col items-center justify-center px-3 text-center ${theme.surfaceElevatedClass}`}
          >
            <span className={`text-[11px] font-semibold ${theme.accentTextClass}`}>
              {slide.title}
            </span>
            <span className={`mt-0.5 text-[10px] ${theme.textMutedClass}`}>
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
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-2.5 py-2 text-left">
              <div className="truncate text-[11px] font-semibold leading-tight text-white">
                {slide.title}
              </div>
              <div className="truncate text-[10px] leading-tight text-white/75">
                {slide.subtitle}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Group 16 unique slides into 4 crisp pages of 4 widescreen cards each (+ seamless Page 0 clone at end)
const SLIDE_PAGES: SeminarSlide[][] = [
  SEMINAR_SLIDES.slice(0, 4),
  SEMINAR_SLIDES.slice(4, 8),
  SEMINAR_SLIDES.slice(8, 12),
  SEMINAR_SLIDES.slice(12, 16),
];
const TOTAL_PAGES = SLIDE_PAGES.length;
const LOOPED_PAGES: SeminarSlide[][] = [...SLIDE_PAGES, SLIDE_PAGES[0]];

export function CountdownStage({
  settings,
  theme,
  customTracks,
  nowMs,
  nextChimeInSeconds,
  nextSpotlightInSeconds,
  isAudioPlaying,
  onOpenSettings,
}: CountdownStageProps) {
  // Stepped pause-and-glide carousel state: rests 4.6s, then glides smoothly right-to-left (0.85s)
  const [pageIndex, setPageIndex] = useState(0);
  const [disableTransition, setDisableTransition] = useState(false);

  useEffect(() => {
    if (!settings.showGuidanceStrip) return;
    const interval = window.setInterval(() => {
      setDisableTransition(false);
      setPageIndex((prev) => prev + 1);
    }, 5200);
    return () => window.clearInterval(interval);
  }, [settings.showGuidanceStrip]);

  // Snap invisibly from cloned Page 4 back to Page 0 after the slide animation completes
  useEffect(() => {
    if (pageIndex === TOTAL_PAGES) {
      const snapTimeout = window.setTimeout(() => {
        setDisableTransition(true);
        setPageIndex(0);
      }, 920);
      return () => window.clearTimeout(snapTimeout);
    }
    if (disableTransition) {
      const raf = window.requestAnimationFrame(() => {
        setDisableTransition(false);
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [pageIndex, disableTransition]);

  const activeDotIndex = pageIndex % TOTAL_PAGES;

  const remaining = getRemainingBreakdown(settings.targetTimestamp, nowMs);
  const isFinalTen =
    !remaining.isLive &&
    remaining.totalSeconds >= 1 &&
    remaining.totalSeconds <= 10;
  const formattedStartTime = formatDisplayTime(settings.targetTimestamp);
  const formattedCurrentTime = formatCurrentClock(nowMs);

  const totalWindowMs = Math.max(
    1000,
    settings.targetTimestamp - settings.sessionConfiguredAt
  );
  const elapsedMs = Math.max(0, nowMs - settings.sessionConfiguredAt);
  const progressPercent = remaining.isLive
    ? 100
    : Math.min(100, Math.max(2, (elapsedMs / totalWindowMs) * 100));

  const formatNextChime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const resolvePopupMusicLabel = () => {
    if (settings.spotlightBgMusicId === 'none') return 'Music Off';
    if (settings.spotlightBgMusicId.startsWith('custom:')) {
      const id = settings.spotlightBgMusicId.slice('custom:'.length);
      return customTracks.find((t) => t.id === id)?.name ?? 'Custom Music';
    }
    return (
      POPUP_BG_MUSIC_OPTIONS.find((m) => m.id === settings.spotlightBgMusicId)
        ?.name ?? 'Soft Horizon Pad'
    );
  };

  // Circular dial math for left flanking panel
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (progressPercent / 100) * ringCircumference;

  const secProgress = (60 - remaining.seconds) / 60;
  const dotAngleRad = secProgress * 2 * Math.PI - Math.PI / 2;
  const dotX = 48 + ringRadius * Math.cos(dotAngleRad);
  const dotY = 48 + ringRadius * Math.sin(dotAngleRad);

  return (
    <main className="relative z-10 flex flex-1 min-h-0 flex-col items-center overflow-x-hidden overflow-y-auto px-4 py-2 sm:px-7 lg:px-10">
      <div className="my-auto w-full max-w-[1340px] flex flex-col items-center">
        {/* Refined Editorial Header */}
        <div className="text-center shrink-0">
          <p
            className={`text-xs sm:text-sm font-bold uppercase tracking-[0.2em] ${theme.accentTextClass}`}
          >
            {settings.platformName}
          </p>

          <h1
            style={{ textWrap: 'balance' }}
            className={`mt-0.5 font-display text-[clamp(1.4rem,min(2.8vw,4.6dvh),2.45rem)] font-semibold tracking-tight leading-[1.12] max-w-4xl mx-auto ${theme.textPrimaryClass}`}
          >
            {settings.meetingTitle}
          </h1>

          {settings.welcomeNote.trim() && (
            <p
              className={`mt-0.5 max-w-2xl mx-auto truncate text-xs sm:text-sm ${theme.textSecondaryClass}`}
            >
              {settings.welcomeNote}
            </p>
          )}
        </div>

        {/* 3-Column Widescreen Stage: Left Telemetry · Center Hero Countdown · Right Audio */}
        <section
          aria-label="Seminar Countdown Display"
          className="mt-2.5 sm:mt-3.5 w-full grid grid-cols-1 lg:grid-cols-[235px_minmax(0,1fr)_235px] xl:grid-cols-[260px_minmax(0,1fr)_260px] items-stretch gap-3.5 lg:gap-5"
        >
          {/* Left Flanking Panel: Orbital Progress & Schedule */}
          <aside
            className={`hidden lg:flex flex-col justify-between rounded-2xl border p-4 ${theme.surfaceClass} ${theme.borderClass}`}
          >
            <div className="flex flex-col items-center text-center">
              <span className={`text-[11px] font-medium ${theme.textMutedClass}`}>
                Session Progress
              </span>

              <div className="relative mt-2 flex items-center justify-center">
                <svg className="h-24 w-24" viewBox="0 0 96 96" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke={theme.gridStroke}
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke={theme.previewAccent}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    transform="rotate(-90 48 48)"
                    className="transition-all duration-500 ease-out"
                  />
                  {!remaining.isLive && (
                    <circle
                      cx={dotX}
                      cy={dotY}
                      r="3"
                      fill={theme.previewAccent}
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span
                    className={`font-mono tabular-nums text-base font-semibold ${theme.textPrimaryClass}`}
                  >
                    {Math.round(progressPercent)}%
                  </span>
                </div>
              </div>
            </div>

            <div className={`border-t pt-2.5 space-y-1 text-left ${theme.borderClass}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`text-[11px] ${theme.textMutedClass}`}>
                  Starts
                </span>
                <span
                  className={`text-xs font-semibold font-mono tabular-nums ${theme.textPrimaryClass}`}
                >
                  {formattedStartTime}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`text-[11px] ${theme.textMutedClass}`}>
                  Local
                </span>
                <span
                  className={`text-xs font-medium font-mono tabular-nums ${theme.textSecondaryClass}`}
                >
                  {formattedCurrentTime}
                </span>
              </div>
              {settings.spotlightAutoEnabled &&
                nextSpotlightInSeconds !== null &&
                !remaining.isLive && (
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`text-[11px] ${theme.textMutedClass}`}>
                      Popup
                    </span>
                    <span
                      className={`text-xs font-medium font-mono tabular-nums ${theme.accentTextClass}`}
                    >
                      {formatNextChime(nextSpotlightInSeconds)}
                    </span>
                  </div>
                )}
            </div>
          </aside>

          {/* Center Focal Anchor: Oversized Tabular Countdown */}
          <div
            className={`relative flex flex-col justify-center rounded-2xl border ${theme.surfaceClass} ${theme.borderClass} px-6 py-4 sm:px-8 sm:py-5 shadow-sm text-center transition-colors duration-200`}
          >
            <div
              className={`mx-auto mb-2.5 h-0.5 w-16 rounded-full ${theme.progressFillClass}`}
            />

            <div
              className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs sm:text-sm font-medium ${theme.textMutedClass}`}
            >
              <span>
                {remaining.isLive ? (
                  'Ready to begin'
                ) : isFinalTen ? (
                  <span className={`font-semibold uppercase tracking-[0.18em] text-xs ${theme.accentTextClass}`}>
                    Final Countdown · Get Ready
                  </span>
                ) : (
                  <>
                    Starts at{' '}
                    <strong className={`font-semibold ${theme.textPrimaryClass}`}>
                      {formattedStartTime}
                    </strong>
                  </>
                )}
              </span>
              {!isFinalTen && (
                <>
                  <span className="lg:hidden" aria-hidden="true">
                    ·
                  </span>
                  <span className="lg:hidden font-mono tabular-nums">
                    {formattedCurrentTime}
                  </span>
                </>
              )}
            </div>

            <div className="mt-1.5 sm:mt-2">
              {remaining.isLive ? (
                <div className="py-1">
                  <div
                    className={`font-mono tabular-nums text-[clamp(2.5rem,min(6vw,9.5dvh),4.75rem)] font-semibold tracking-tight leading-none ${theme.accentTextClass}`}
                  >
                    00:00
                  </div>
                  <p
                    className={`mt-2 text-sm sm:text-base font-medium ${theme.textPrimaryClass}`}
                  >
                    Counseling Live Seminar is starting now
                  </p>
                </div>
              ) : isFinalTen ? (
                <div className="flex flex-col items-center">
                  <div className="relative flex items-center justify-center">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.div
                        key={remaining.totalSeconds}
                        initial={{ opacity: 0.35, scale: 1.16 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        role="timer"
                        aria-live="assertive"
                        className={`font-mono tabular-nums text-[clamp(3.1rem,min(7.2vw,11dvh),5.5rem)] font-bold tracking-tight leading-none ${theme.accentTextClass}`}
                      >
                        {String(remaining.totalSeconds).padStart(2, '0')}
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Crisp 10-Second Precision Step Meter */}
                  <div
                    className="mt-2.5 flex items-center justify-center gap-1.5 w-full max-w-[260px]"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 10 }, (_, idx) => {
                      const stepNum = 10 - idx;
                      const filled = remaining.totalSeconds <= stepNum;
                      return (
                        <span
                          key={stepNum}
                          className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                            filled
                              ? theme.progressFillClass
                              : theme.progressTrackClass
                          }`}
                        />
                      );
                    })}
                  </div>

                  <p
                    className={`mt-2 text-xs sm:text-sm md:text-base font-medium ${theme.textPrimaryClass}`}
                  >
                    Meeting starts in {remaining.totalSeconds}{' '}
                    {remaining.totalSeconds === 1 ? 'second' : 'seconds'}
                  </p>
                </div>
              ) : (
                <div>
                  <div
                    role="timer"
                    aria-live="polite"
                    className={`font-mono tabular-nums text-[clamp(2.65rem,min(6.4vw,10dvh),5rem)] font-semibold tracking-tight leading-none ${theme.textPrimaryClass}`}
                  >
                    {remaining.clockDisplay}
                  </div>

                  <div
                    className={`mt-1 flex items-center justify-center gap-12 sm:gap-16 text-[11px] font-medium tracking-wider ${theme.textMutedClass}`}
                  >
                    {remaining.hours > 0 && <span>Hours</span>}
                    <span>Minutes</span>
                    <span>Seconds</span>
                  </div>

                  <p
                    className={`mt-1.5 text-xs sm:text-sm md:text-base font-medium ${theme.textSecondaryClass}`}
                  >
                    {remaining.humanReadable}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 sm:mt-4 mx-auto w-full max-w-lg">
              <div
                className={`h-1.5 w-full overflow-hidden rounded-full ${theme.progressTrackClass}`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${theme.progressFillClass}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div
                className={`mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] ${theme.textMutedClass}`}
              >
                <span>
                  {settings.hostLabel.trim()
                    ? settings.hostLabel
                    : 'Google Meet Session'}
                </span>

                <span>
                  {isFinalTen
                    ? settings.finalCountdownBeep
                      ? 'Final 10s timer sound'
                      : 'Final 10s countdown'
                    : isAudioPlaying
                    ? 'Playing audio...'
                    : settings.audioEnabled && nextChimeInSeconds !== null
                    ? `${formatIntervalLabel(
                        settings.audioIntervalSeconds
                      )} · ${formatNextChime(nextChimeInSeconds)}`
                    : 'Audio muted'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Flanking Panel: Minimal Readiness & Acoustic Equalizer */}
          <aside
            className={`hidden lg:flex flex-col justify-between rounded-2xl border p-4 text-left ${theme.surfaceClass} ${theme.borderClass}`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-medium ${theme.textMutedClass}`}>
                  Participant Notes
                </span>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className={`text-[11px] font-medium underline underline-offset-2 ${theme.accentTextClass} hover:opacity-80`}
                >
                  Edit
                </button>
              </div>
              <ul className={`space-y-1.5 text-xs ${theme.textSecondaryClass}`}>
                <li className="flex items-center gap-2">
                  <span
                    className={`h-1 w-1 shrink-0 rounded-full ${theme.progressFillClass}`}
                  />
                  <span>Keep mic muted on join</span>
                </li>
                <li className="flex items-center gap-2">
                  <span
                    className={`h-1 w-1 shrink-0 rounded-full ${theme.progressFillClass}`}
                  />
                  <span>Keep notebook ready</span>
                </li>
              </ul>

              <div className={`border-t pt-2.5 ${theme.borderClass}`}>
                <div className={`text-[11px] ${theme.textMutedClass}`}>
                  Popup Music (20s)
                </div>
                <div
                  className={`mt-0.5 truncate text-xs font-medium ${theme.textPrimaryClass}`}
                >
                  {resolvePopupMusicLabel()}
                </div>
              </div>
            </div>

            <div className={`border-t pt-3 ${theme.borderClass}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[11px] ${theme.textMutedClass}`}>
                  Timer Audio
                </span>
                <span
                  className={`text-[11px] font-mono tabular-nums ${theme.textSecondaryClass}`}
                >
                  {isFinalTen
                    ? `${remaining.totalSeconds}s Beep`
                    : isAudioPlaying
                    ? 'Playing'
                    : settings.audioEnabled && nextChimeInSeconds !== null
                    ? formatNextChime(nextChimeInSeconds)
                    : 'Muted'}
                </span>
              </div>

              <div className="mt-2 flex h-4 items-end justify-between gap-1">
                {[0.42, 0.78, 0.55, 0.95, 0.64, 0.86, 0.48, 0.72, 0.52].map(
                  (h, idx) => (
                    <span
                      key={idx}
                      className={`w-full rounded-sm transition-all duration-300 ${
                        isAudioPlaying
                          ? theme.progressFillClass
                          : theme.progressTrackClass
                      }`}
                      style={{
                        height: isAudioPlaying
                          ? `${Math.round(h * 100)}%`
                          : '28%',
                        opacity: isAudioPlaying ? 0.9 : 0.75,
                      }}
                    />
                  )
                )}
              </div>
            </div>
          </aside>
        </section>

        {/* Stepped Right-to-Left 16-Image Showcase (Glides smoothly, pauses cleanly on every 4 cards) */}
        {settings.showGuidanceStrip && (
          <section
            aria-label="Counseling Seminar Highlights"
            className="mt-3 sm:mt-4 w-full shrink-0"
          >
            {/* Subtle Editorial Header + 4-Segment Progress Hairlines */}
            <div className="mb-1.5 flex items-center justify-between px-0.5">
              <span
                className={`text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.14em] ${theme.textMutedClass}`}
              >
                Seminar Highlights · {String(activeDotIndex + 1).padStart(2, '0')} /{' '}
                {String(TOTAL_PAGES).padStart(2, '0')}
              </span>

              <div className="flex items-center gap-1.5">
                {SLIDE_PAGES.map((_, idx) => {
                  const isActive = idx === activeDotIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Show seminar slide group ${idx + 1}`}
                      onClick={() => {
                        setDisableTransition(false);
                        setPageIndex(idx);
                      }}
                      className={`h-1 rounded-full transition-all duration-500 ${
                        isActive
                          ? `w-7 ${theme.progressFillClass}`
                          : `w-2.5 ${theme.progressTrackClass} hover:opacity-80`
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Viewport showing 4 completely framed, unclipped 16:9 cards per stop */}
            <div className="w-full overflow-hidden rounded-xl">
              <div
                className="flex will-change-transform"
                style={{
                  transform: `translate3d(-${pageIndex * 100}%, 0, 0)`,
                  transition: disableTransition
                    ? 'none'
                    : 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {LOOPED_PAGES.map((pageSlides, pageIdx) => (
                  <div
                    key={pageIdx}
                    className="grid w-full shrink-0 grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4"
                  >
                    {pageSlides.map((slide, slideIdx) => (
                      <ShowcaseCard
                        key={`${pageIdx}-${slide.src}-${slideIdx}`}
                        slide={slide}
                        theme={theme}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
