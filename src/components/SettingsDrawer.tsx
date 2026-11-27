import React, { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Clock,
  Maximize2,
  Minimize2,
  Music,
  Palette,
  Play,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { THEME_LIST, ThemeTokens } from '../constants/themes';
import {
  CustomAudioTrackMeta,
  PopupBgMusicId,
  SavedTimePreset,
  SeminarSettings,
  ThemeId,
  VisualEffectId,
} from '../types';
import {
  audioEngine,
  BUILT_IN_SOUNDS,
  POPUP_BG_MUSIC_OPTIONS,
} from '../utils/audioEngine';
import {
  computeTargetTimestampFromTimeString,
  convert12hTo24h,
  format24hToDisplay,
  formatDisplayTime,
  getTimeStringOffsetMinutes,
  parse24hTo12h,
} from '../utils/timeUtils';

interface SettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onDone: () => void;
  settings: SeminarSettings;
  theme: ThemeTokens;
  customTracks: CustomAudioTrackMeta[];
  isAudioPlaying: boolean;
  isPopupMusicPlaying: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onUpdateSettings: (patch: Partial<SeminarSettings>) => void;
  onUploadCustomAudio: (
    files: FileList,
    target?:
      | { type: 'lobby' }
      | { type: 'spotlight-default' }
      | { type: 'popup-music' }
      | { type: 'preset'; presetId: string }
  ) => Promise<void>;
  onDeleteCustomAudio: (id: string) => Promise<void>;
  onTestAudio: (soundIdOverride?: string) => Promise<void>;
  onStopAudio: () => void;
  onPreviewPopupMusic: (musicId: PopupBgMusicId) => Promise<void>;
  onStopPopupMusic: () => void;
  onPreviewSpotlight: () => void;
}

const QUICK_MINUTE_PRESETS = [5, 10, 15, 20, 30];

const INTERVAL_PRESETS = [
  { label: '1 min', seconds: 60 },
  { label: '2 min', seconds: 120 },
  { label: '3 min', seconds: 180 },
  { label: '4 min', seconds: 240 },
];

const PER_TIME_INTERVAL_MINUTES = [1, 2, 3, 4];

const VISUAL_EFFECTS: { id: VisualEffectId; label: string; desc: string }[] = [
  { id: 'soft-aura', label: 'Soft Aura', desc: 'Subtle ambient radial glow' },
  {
    id: 'architectural-grid',
    label: 'Architectural Grid',
    desc: 'Fine precision hairline grid',
  },
  {
    id: 'kinetic-horizon',
    label: 'Kinetic Drift',
    desc: 'Slow breathing backdrop motion',
  },
  { id: 'minimal', label: 'Minimal Clean', desc: 'Pure solid canvas' },
];

export function SettingsDrawer({
  isOpen,
  onClose,
  onDone,
  settings,
  theme,
  customTracks,
  isAudioPlaying,
  isPopupMusicPlaying,
  isFullscreen,
  onToggleFullscreen,
  onUpdateSettings,
  onUploadCustomAudio,
  onDeleteCustomAudio,
  onTestAudio,
  onStopAudio,
  onPreviewPopupMusic,
  onStopPopupMusic,
  onPreviewSpotlight,
}: SettingsDrawerProps) {
  const lobbyFileInputRef = useRef<HTMLInputElement | null>(null);
  const spotlightFileInputRef = useRef<HTMLInputElement | null>(null);
  const popupMusicFileInputRef = useRef<HTMLInputElement | null>(null);
  const presetFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingPresetUploadIdRef = useRef<string | null>(null);

  const initial12 = parse24hTo12h(settings.targetTime);
  const [hourInput, setHourInput] = useState<string>(String(initial12.hour12));
  const [minuteInput, setMinuteInput] = useState<string>(
    String(initial12.minute).padStart(2, '0')
  );
  const [periodInput, setPeriodInput] = useState<'AM' | 'PM'>(initial12.period);
  const [manualDirty, setManualDirty] = useState(false);

  // Only one saved time row's audio/interval sub-panel expands at a time (clean by default)
  const [expandedPresetId, setExpandedPresetId] = useState<string | null>(null);

  const [customIntervalMinutes, setCustomIntervalMinutes] = useState<string>(
    String(Math.max(1, Math.round(settings.audioIntervalSeconds / 60)))
  );
  const [customSpotlightMinutes, setCustomSpotlightMinutes] = useState<string>(
    String(Math.max(1, Math.round(settings.spotlightIntervalSeconds / 60)))
  );
  const [uploadError, setUploadError] = useState<string | null>(null);

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      const parsed = parse24hTo12h(settings.targetTime);
      setHourInput(String(parsed.hour12));
      setMinuteInput(String(parsed.minute).padStart(2, '0'));
      setPeriodInput(parsed.period);
      setManualDirty(false);
      setExpandedPresetId(null);
      setCustomIntervalMinutes(
        String(Math.max(1, Math.round(settings.audioIntervalSeconds / 60)))
      );
      setCustomSpotlightMinutes(
        String(Math.max(1, Math.round(settings.spotlightIntervalSeconds / 60)))
      );
    }
    wasOpenRef.current = isOpen;
  }, [
    isOpen,
    settings.targetTime,
    settings.audioIntervalSeconds,
    settings.spotlightIntervalSeconds,
  ]);

  if (!isOpen) return null;

  const getManualTime24 = (): string => {
    const h = Math.max(1, Math.min(12, parseInt(hourInput || '12', 10) || 12));
    const m = Math.max(0, Math.min(59, parseInt(minuteInput || '0', 10) || 0));
    return convert12hTo24h(h, m, periodInput);
  };

  const applyTime24 = (time24: string, presetId: string | null = null) => {
    const now = Date.now();
    const targetTimestamp = computeTargetTimestampFromTimeString(time24, now);
    const parsed = parse24hTo12h(time24);
    setHourInput(String(parsed.hour12));
    setMinuteInput(String(parsed.minute).padStart(2, '0'));
    setPeriodInput(parsed.period);
    setManualDirty(false);

    onUpdateSettings({
      targetTime: time24,
      activePresetId: presetId,
      targetTimestamp,
      sessionConfiguredAt: now,
    });
  };

  const handleSelectSavedPreset = (preset: SavedTimePreset) => {
    const now = Date.now();
    const targetTimestamp = computeTargetTimestampFromTimeString(preset.time24, now);
    const parsed = parse24hTo12h(preset.time24);
    setHourInput(String(parsed.hour12));
    setMinuteInput(String(parsed.minute).padStart(2, '0'));
    setPeriodInput(parsed.period);
    setManualDirty(false);

    const patch: Partial<SeminarSettings> = {
      targetTime: preset.time24,
      activePresetId: preset.id,
      targetTimestamp,
      sessionConfiguredAt: now,
    };

    if (typeof preset.intervalMinutes === 'number' && preset.intervalMinutes > 0) {
      patch.audioIntervalSeconds = preset.intervalMinutes * 60;
      setCustomIntervalMinutes(String(preset.intervalMinutes));
    }

    if (preset.announcementSoundId && preset.announcementSoundId !== 'none') {
      patch.audioEnabled = true;
    }

    onUpdateSettings(patch);
  };

  const handleUpdatePresetSound = (presetId: string, soundId: string) => {
    const updated = settings.savedTimes.map((p) =>
      p.id === presetId
        ? { ...p, announcementSoundId: soundId || undefined }
        : p
    );
    const preset = settings.savedTimes.find((p) => p.id === presetId);
    const isCurrentlyActive =
      settings.activePresetId === presetId ||
      (preset && settings.targetTime === preset.time24);

    const patch: Partial<SeminarSettings> = { savedTimes: updated };
    if (isCurrentlyActive && soundId && soundId !== 'none') {
      patch.audioEnabled = true;
    }
    onUpdateSettings(patch);
  };

  const handleUpdatePresetInterval = (presetId: string, minutes: number) => {
    const updated = settings.savedTimes.map((p) =>
      p.id === presetId ? { ...p, intervalMinutes: minutes } : p
    );
    const preset = settings.savedTimes.find((p) => p.id === presetId);
    const isCurrentlyActive =
      settings.activePresetId === presetId ||
      (preset && settings.targetTime === preset.time24);

    const patch: Partial<SeminarSettings> = { savedTimes: updated };
    if (isCurrentlyActive) {
      patch.audioIntervalSeconds = minutes * 60;
      setCustomIntervalMinutes(String(minutes));
    }
    onUpdateSettings(patch);
  };

  const handleApplyManualTime = () => {
    const time24 = getManualTime24();
    const existing = settings.savedTimes.find((p) => p.time24 === time24);
    applyTime24(time24, existing ? existing.id : null);
  };

  const handleSaveManualToPresets = () => {
    const time24 = getManualTime24();
    const existing = settings.savedTimes.find((p) => p.time24 === time24);
    if (existing) {
      applyTime24(time24, existing.id);
      return;
    }
    const newPreset: SavedTimePreset = {
      id: `preset-${Date.now()}`,
      time24,
    };
    const updatedList = [...settings.savedTimes, newPreset];
    const now = Date.now();
    const targetTimestamp = computeTargetTimestampFromTimeString(time24, now);
    setManualDirty(false);
    onUpdateSettings({
      savedTimes: updatedList,
      activePresetId: newPreset.id,
      targetTime: time24,
      targetTimestamp,
      sessionConfiguredAt: now,
    });
  };

  const handleRemovePreset = (id: string) => {
    const updated = settings.savedTimes.filter((p) => p.id !== id);
    if (expandedPresetId === id) {
      setExpandedPresetId(null);
    }
    onUpdateSettings({
      savedTimes: updated,
      activePresetId:
        settings.activePresetId === id ? null : settings.activePresetId,
    });
  };

  const handleQuickPreset = (minutes: number) => {
    const now = Date.now();
    const { timeString, targetTimestamp } = getTimeStringOffsetMinutes(
      minutes,
      now
    );
    const parsed = parse24hTo12h(timeString);
    setHourInput(String(parsed.hour12));
    setMinuteInput(String(parsed.minute).padStart(2, '0'));
    setPeriodInput(parsed.period);
    setManualDirty(false);

    onUpdateSettings({
      targetTime: timeString,
      activePresetId: null,
      targetTimestamp,
      sessionConfiguredAt: now,
    });
  };

  const handleDoneClick = () => {
    if (manualDirty) {
      const time24 = getManualTime24();
      const now = Date.now();
      const targetTimestamp = computeTargetTimestampFromTimeString(time24, now);
      const matched = settings.savedTimes.find((p) => p.time24 === time24);
      onUpdateSettings({
        targetTime: time24,
        activePresetId: matched ? matched.id : null,
        targetTimestamp,
        sessionConfiguredAt: now,
      });
    }
    onDone();
  };

  const handleUploadFiles = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target:
      | { type: 'lobby' }
      | { type: 'spotlight-default' }
      | { type: 'popup-music' }
      | { type: 'preset'; presetId: string }
  ) => {
    setUploadError(null);
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const validFiles = Array.from(files).filter(
      (f) =>
        f.type.startsWith('audio/') ||
        /\.(mp3|wav|ogg|m4a|aac|flac|webm|opus)$/i.test(f.name)
    );
    if (validFiles.length === 0) {
      setUploadError(
        'Please select valid audio files (MP3, WAV, OGG, or M4A).'
      );
      e.target.value = '';
      return;
    }

    try {
      await onUploadCustomAudio(files, target);
    } catch {
      setUploadError('Could not load one or more audio files.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCustomLobbyMinutesBlur = () => {
    const parsed = Number(customIntervalMinutes);
    if (Number.isFinite(parsed) && parsed >= 0.5 && parsed <= 120) {
      onUpdateSettings({ audioIntervalSeconds: Math.round(parsed * 60) });
    } else {
      setCustomIntervalMinutes(
        String(Math.max(1, Math.round(settings.audioIntervalSeconds / 60)))
      );
    }
  };

  const handleCustomSpotlightMinutesBlur = () => {
    const parsed = Number(customSpotlightMinutes);
    if (Number.isFinite(parsed) && parsed >= 0.5 && parsed <= 120) {
      onUpdateSettings({ spotlightIntervalSeconds: Math.round(parsed * 60) });
    } else {
      setCustomSpotlightMinutes(
        String(Math.max(1, Math.round(settings.spotlightIntervalSeconds / 60)))
      );
    }
  };

  const getCompactPresetSummary = (preset: SavedTimePreset): string => {
    const mins =
      preset.intervalMinutes ?? Math.round(settings.audioIntervalSeconds / 60);
    const sid = preset.announcementSoundId;
    if (sid === 'none') return 'Muted';
    let name = 'Default Audio';
    if (sid) {
      const builtIn = BUILT_IN_SOUNDS.find((s) => s.id === sid);
      if (builtIn) {
        name = builtIn.name;
      } else if (sid.startsWith('custom:')) {
        const track = customTracks.find(
          (t) => t.id === sid.slice('custom:'.length)
        );
        name = track ? track.name : 'Custom Audio';
      }
    }
    return `${name} · ${mins}m`;
  };

  const inputBaseClass = `w-full rounded-lg border px-3 py-2 text-sm transition-colors focus:outline-none focus:ring-2 ${theme.surfaceElevatedClass} ${theme.borderClass} ${theme.textPrimaryClass} ${theme.accentRingClass}`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Hidden file input for per-preset audio uploads */}
      <input
        ref={presetFileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.opus"
        onChange={(e) => {
          const presetId = pendingPresetUploadIdRef.current;
          if (presetId) {
            void handleUploadFiles(e, { type: 'preset', presetId });
          }
        }}
        className="hidden"
      />

      {/* Drawer Panel */}
      <aside
        className={`relative z-10 flex h-full w-full max-w-xl flex-col border-l shadow-2xl ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
      >
        {/* Drawer Header */}
        <div
          className={`flex items-center justify-between border-b px-6 py-4 ${theme.borderClass}`}
        >
          <div>
            <h2
              id="settings-drawer-title"
              className="font-display text-lg font-semibold tracking-tight"
            >
              Lobby Settings
            </h2>
            <p className={`text-xs ${theme.textMutedClass}`}>
              1. Meeting times · 2. Start-time popup · 3. Audio & appearance
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen mode'}
              className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${theme.borderClass} ${theme.textSecondaryClass} hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 ${theme.accentRingClass}`}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
              <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${theme.borderClass} ${theme.textSecondaryClass} hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 ${theme.accentRingClass}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* ===================================================================== */}
          {/* SECTION 1 (TOP): MEETING START TIMES (Clean Rows + Expandable Audio) */}
          {/* ===================================================================== */}
          <section aria-labelledby="section-schedule">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className={`h-4 w-4 ${theme.accentTextClass}`} />
                <h3
                  id="section-schedule"
                  className="text-sm font-semibold tracking-tight"
                >
                  Meeting Start Times
                </h3>
              </div>
              <span className={`text-xs font-medium ${theme.textMutedClass}`}>
                Active: {formatDisplayTime(settings.targetTimestamp)}
              </span>
            </div>

            <div className="mt-3.5 space-y-4">
              {/* Clean Saved Times List */}
              <div className="space-y-2">
                {settings.savedTimes.map((preset) => {
                  const isSelected =
                    settings.activePresetId === preset.id ||
                    settings.targetTime === preset.time24;
                  const isExpanded = expandedPresetId === preset.id;
                  const resolvedPresetSound =
                    preset.announcementSoundId ?? settings.soundId;

                  return (
                    <div
                      key={preset.id}
                      className={`rounded-xl border transition-colors ${
                        isSelected
                          ? `${theme.surfaceElevatedClass} border-current ${theme.accentTextClass}`
                          : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`
                      }`}
                    >
                      {/* Clean Compact Row: Time + Subtle Summary + Settings Toggle + Delete */}
                      <div className="flex items-center justify-between gap-2 p-2.5">
                        <button
                          type="button"
                          onClick={() => handleSelectSavedPreset(preset)}
                          className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            isSelected
                              ? theme.accentBgClass
                              : `${theme.surfaceElevatedClass} ${theme.textPrimaryClass} hover:opacity-85`
                          }`}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5" />}
                          <span>{format24hToDisplay(preset.time24)}</span>
                        </button>

                        <span
                          className={`min-w-0 flex-1 truncate text-[11px] text-right ${theme.textMutedClass}`}
                        >
                          {getCompactPresetSummary(preset)}
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPresetId((cur) =>
                                cur === preset.id ? null : preset.id
                              )
                            }
                            aria-expanded={isExpanded}
                            title="Configure audio & repeat timer for this time"
                            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                              isExpanded
                                ? theme.accentBgClass
                                : `${theme.surfaceClass} ${theme.borderClass} ${theme.textSecondaryClass} hover:opacity-85`
                            }`}
                          >
                            <SlidersHorizontal className="h-3 w-3" />
                            <span>Audio</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemovePreset(preset.id)}
                            aria-label={`Delete ${format24hToDisplay(
                              preset.time24
                            )}`}
                            title="Remove saved time"
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${theme.textMutedClass} hover:text-red-500`}
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Expandable Audio & Repeat Interval Sub-Panel */}
                      {isExpanded && (
                        <div
                          className={`border-t px-3 py-3 space-y-2.5 ${theme.borderClass}`}
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              aria-label={`Countdown audio for ${format24hToDisplay(
                                preset.time24
                              )}`}
                              value={preset.announcementSoundId ?? ''}
                              onChange={(e) =>
                                handleUpdatePresetSound(preset.id, e.target.value)
                              }
                              className={`flex-1 min-w-[160px] rounded-lg border px-2.5 py-1.5 text-xs ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
                            >
                              <option value="">Use Default Timer Audio</option>
                              <option value="none">Audio Off (Silent)</option>
                              <optgroup label="Studio Sounds">
                                {BUILT_IN_SOUNDS.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.name}
                                  </option>
                                ))}
                              </optgroup>
                              {customTracks.length > 0 && (
                                <optgroup label="Uploaded Voiceovers">
                                  {customTracks.map((t) => (
                                    <option key={t.id} value={`custom:${t.id}`}>
                                      {t.name}
                                    </option>
                                  ))}
                                </optgroup>
                              )}
                            </select>

                            <button
                              type="button"
                              onClick={() => {
                                pendingPresetUploadIdRef.current = preset.id;
                                presetFileInputRef.current?.click();
                              }}
                              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-80`}
                            >
                              <Upload className="h-3.5 w-3.5" />
                              <span>Upload</span>
                            </button>

                            {resolvedPresetSound &&
                              resolvedPresetSound !== 'none' && (
                                <button
                                  type="button"
                                  title="Test audio"
                                  onClick={() =>
                                    void onTestAudio(resolvedPresetSound)
                                  }
                                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${theme.surfaceClass} ${theme.borderClass} ${theme.accentTextClass} hover:opacity-80`}
                                >
                                  <Play className="h-3.5 w-3.5" />
                                </button>
                              )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`text-[11px] ${theme.textMutedClass}`}>
                              Play audio every:
                            </span>
                            <div className="flex items-center gap-1">
                              {PER_TIME_INTERVAL_MINUTES.map((mins) => {
                                const currentMins =
                                  preset.intervalMinutes ??
                                  Math.round(settings.audioIntervalSeconds / 60);
                                const activeMin = currentMins === mins;
                                return (
                                  <button
                                    key={mins}
                                    type="button"
                                    onClick={() =>
                                      handleUpdatePresetInterval(preset.id, mins)
                                    }
                                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                                      activeMin
                                        ? theme.accentBgClass
                                        : `${theme.surfaceClass} ${theme.borderClass} ${theme.textSecondaryClass} hover:opacity-85`
                                    }`}
                                  >
                                    {mins} min
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Manual AM / PM Custom Time Input */}
              <div
                className={`rounded-xl border p-3.5 ${theme.surfaceElevatedClass} ${theme.borderClass}`}
              >
                <span
                  className={`block text-xs font-medium mb-2.5 ${theme.textSecondaryClass}`}
                >
                  Add or set custom start time (AM / PM)
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      aria-label="Hour"
                      value={hourInput}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const digits = e.target.value
                          .replace(/\D/g, '')
                          .slice(0, 2);
                        setHourInput(digits);
                        setManualDirty(true);
                      }}
                      onBlur={() =>
                        setHourInput((prev) =>
                          String(
                            Math.max(
                              1,
                              Math.min(12, parseInt(prev || '12', 10) || 12)
                            )
                          )
                        )
                      }
                      className={`w-14 rounded-lg border px-2.5 py-2 text-center text-sm font-mono tabular-nums ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
                    />
                    <span className="font-mono font-semibold">:</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      aria-label="Minute"
                      value={minuteInput}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const digits = e.target.value
                          .replace(/\D/g, '')
                          .slice(0, 2);
                        setMinuteInput(digits);
                        setManualDirty(true);
                      }}
                      onBlur={() =>
                        setMinuteInput((prev) =>
                          String(
                            Math.max(
                              0,
                              Math.min(59, parseInt(prev || '0', 10) || 0)
                            )
                          ).padStart(2, '0')
                        )
                      }
                      className={`w-14 rounded-lg border px-2.5 py-2 text-center text-sm font-mono tabular-nums ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
                    />
                  </div>

                  {/* AM / PM Segmented Control */}
                  <div
                    className={`inline-flex rounded-lg border p-0.5 ${theme.surfaceClass} ${theme.borderClass}`}
                  >
                    {(['AM', 'PM'] as const).map((period) => (
                      <button
                        key={period}
                        type="button"
                        onClick={() => {
                          setPeriodInput(period);
                          setManualDirty(true);
                        }}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                          periodInput === period
                            ? theme.accentBgClass
                            : theme.textSecondaryClass
                        }`}
                      >
                        {period}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={handleApplyManualTime}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-80`}
                    >
                      Set
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveManualToPresets}
                      title="Save permanently to meeting times"
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${theme.accentBgClass}`}
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      Save Time
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Duration Presets */}
              <div>
                <span
                  className={`block text-xs font-medium mb-2 ${theme.textSecondaryClass}`}
                >
                  Or quick countdown from right now
                </span>
                <div className="flex flex-wrap gap-2">
                  {QUICK_MINUTE_PRESETS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handleQuickPreset(mins)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${theme.surfaceElevatedClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-80`}
                    >
                      +{mins} min
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <hr className={theme.borderClass} />

          {/* ===================================================================== */}
          {/* SECTION 2: START-TIME POPUP (20s) & POPUP BACKGROUND MUSIC           */}
          {/* ===================================================================== */}
          <section aria-labelledby="section-popup">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className={`h-4 w-4 ${theme.accentTextClass}`} />
                <div>
                  <h3
                    id="section-popup"
                    className="text-sm font-semibold tracking-tight"
                  >
                    Start-Time Popup (20s)
                  </h3>
                  <p className={`text-[11px] ${theme.textMutedClass}`}>
                    Plays soft background music without stopping timer audio
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPreviewSpotlight}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${theme.surfaceElevatedClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-85`}
                >
                  <Play className="h-3 w-3" />
                  Preview
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.spotlightAutoEnabled}
                  onClick={() =>
                    onUpdateSettings({
                      spotlightAutoEnabled: !settings.spotlightAutoEnabled,
                    })
                  }
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    settings.spotlightAutoEnabled
                      ? theme.accentBgClass
                      : `${theme.surfaceElevatedClass} border ${theme.borderClass} ${theme.textMutedClass}`
                  }`}
                >
                  {settings.spotlightAutoEnabled ? 'Popup On' : 'Popup Off'}
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              {/* Popup Repeat Interval */}
              {settings.spotlightAutoEnabled && (
                <div
                  className={`rounded-xl border p-3.5 space-y-2.5 ${theme.surfaceElevatedClass} ${theme.borderClass}`}
                >
                  <span
                    className={`block text-xs font-medium ${theme.textSecondaryClass}`}
                  >
                    Show popup every (minutes):
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {INTERVAL_PRESETS.map((preset) => {
                      const active =
                        settings.spotlightIntervalSeconds === preset.seconds;
                      return (
                        <button
                          key={preset.seconds}
                          type="button"
                          onClick={() => {
                            onUpdateSettings({
                              spotlightIntervalSeconds: preset.seconds,
                            });
                            setCustomSpotlightMinutes(
                              String(preset.seconds / 60)
                            );
                          }}
                          className={`rounded-lg border py-1.5 px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            active
                              ? theme.accentBgClass
                              : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="custom-spotlight-mins"
                        className={`text-xs ${theme.textMutedClass} whitespace-nowrap`}
                      >
                        Custom (min):
                      </label>
                      <input
                        id="custom-spotlight-mins"
                        type="number"
                        min={0.5}
                        max={120}
                        step={0.5}
                        value={customSpotlightMinutes}
                        onChange={(e) =>
                          setCustomSpotlightMinutes(e.target.value)
                        }
                        onBlur={handleCustomSpotlightMinutesBlur}
                        className={`w-20 rounded-lg border px-2 py-1 text-xs font-mono tabular-nums ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
                      />
                    </div>
                    <span className={`text-[11px] ${theme.textMutedClass}`}>
                      Displays for 20s
                    </span>
                  </div>
                </div>
              )}

              {/* Soft Background Music Selector + Custom Upload for the 20s Popup */}
              <div
                className={`rounded-xl border p-3.5 space-y-3 ${theme.surfaceElevatedClass} ${theme.borderClass}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold">
                      Popup Background Music (20s)
                    </div>
                    <div className={`text-[11px] ${theme.textMutedClass}`}>
                      Soft ambient music or upload your own track
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      ref={popupMusicFileInputRef}
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.opus"
                      onChange={(e) =>
                        void handleUploadFiles(e, { type: 'popup-music' })
                      }
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => popupMusicFileInputRef.current?.click()}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-80`}
                    >
                      <Upload className="h-3 w-3" />
                      Add Music
                    </button>

                    {isPopupMusicPlaying ? (
                      <button
                        type="button"
                        onClick={onStopPopupMusic}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
                      >
                        <Square className="h-3 w-3" />
                        Stop
                      </button>
                    ) : (
                      settings.spotlightBgMusicId !== 'none' && (
                        <button
                          type="button"
                          onClick={() =>
                            void onPreviewPopupMusic(settings.spotlightBgMusicId)
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${theme.surfaceClass} ${theme.borderClass} ${theme.accentTextClass}`}
                        >
                          <Play className="h-3 w-3" />
                          Listen
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {POPUP_BG_MUSIC_OPTIONS.map((music) => {
                    const active = settings.spotlightBgMusicId === music.id;
                    return (
                      <button
                        key={music.id}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ spotlightBgMusicId: music.id });
                          if (music.id === 'none') {
                            onStopPopupMusic();
                          } else if (isPopupMusicPlaying) {
                            void onPreviewPopupMusic(music.id);
                          }
                        }}
                        className={`flex items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                          active
                            ? `${theme.surfaceClass} border-current ${theme.accentTextClass}`
                            : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-85`
                        }`}
                      >
                        <div className="pr-2 min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {music.name}
                          </div>
                          <div
                            className={`text-[10px] leading-tight mt-0.5 ${theme.textMutedClass}`}
                          >
                            {music.description}
                          </div>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}

                  {customTracks.map((track) => {
                    const customMusicId = `custom:${track.id}` as PopupBgMusicId;
                    const active = settings.spotlightBgMusicId === customMusicId;
                    return (
                      <button
                        key={`bg-${track.id}`}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ spotlightBgMusicId: customMusicId });
                          if (isPopupMusicPlaying) {
                            void onPreviewPopupMusic(customMusicId);
                          }
                        }}
                        className={`flex items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                          active
                            ? `${theme.surfaceClass} border-current ${theme.accentTextClass}`
                            : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-85`
                        }`}
                      >
                        <div className="pr-2 min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {track.name}
                          </div>
                          <div
                            className={`text-[10px] leading-tight mt-0.5 ${theme.textMutedClass}`}
                          >
                            Uploaded background music
                          </div>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}
                </div>

                {settings.spotlightBgMusicId !== 'none' && (
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className={theme.textSecondaryClass}>
                        Popup Music Volume
                      </span>
                      <span className="font-mono tabular-nums">
                        {Math.round(settings.spotlightMusicVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round(settings.spotlightMusicVolume * 100)}
                      onChange={(e) =>
                        onUpdateSettings({
                          spotlightMusicVolume: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full cursor-pointer accent-current"
                    />
                  </div>
                )}
              </div>

              {/* Optional Popup Voiceover */}
              <div
                className={`rounded-xl border p-3.5 space-y-2.5 ${theme.surfaceElevatedClass} ${theme.borderClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold">
                      Popup Voiceover (Optional)
                    </div>
                    <div className={`text-[11px] ${theme.textMutedClass}`}>
                      Keep Off for background music only during the 20s popup
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        spotlightPlayAudio: !settings.spotlightPlayAudio,
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      settings.spotlightPlayAudio
                        ? theme.accentBgClass
                        : `${theme.surfaceClass} border ${theme.borderClass} ${theme.textMutedClass}`
                    }`}
                  >
                    {settings.spotlightPlayAudio ? 'Voiceover On' : 'Voiceover Off'}
                  </button>
                </div>

                {settings.spotlightPlayAudio && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Start Time Popup Voiceover"
                      value={settings.spotlightDefaultSoundId}
                      onChange={(e) =>
                        onUpdateSettings({
                          spotlightDefaultSoundId: e.target.value,
                        })
                      }
                      className={`flex-1 min-w-[170px] rounded-lg border px-2.5 py-1.5 text-xs ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
                    >
                      <option value="none">Audio Off (Silent)</option>
                      <optgroup label="Studio Sounds">
                        {BUILT_IN_SOUNDS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </optgroup>
                      {customTracks.length > 0 && (
                        <optgroup label="Uploaded Voiceovers">
                          {customTracks.map((t) => (
                            <option key={t.id} value={`custom:${t.id}`}>
                              {t.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    <input
                      ref={spotlightFileInputRef}
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.opus"
                      onChange={(e) =>
                        void handleUploadFiles(e, { type: 'spotlight-default' })
                      }
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => spotlightFileInputRef.current?.click()}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-80`}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Add Audio
                    </button>

                    {settings.spotlightDefaultSoundId !== 'none' && (
                      <button
                        type="button"
                        onClick={() =>
                          void onTestAudio(settings.spotlightDefaultSoundId)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${theme.accentBgClass}`}
                      >
                        <Play className="h-3.5 w-3.5" />
                        Test
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          <hr className={theme.borderClass} />

          {/* ===================================================================== */}
          {/* SECTION 3: DEFAULT TIMER AUDIO & SAVED AUDIO LIBRARY                 */}
          {/* ===================================================================== */}
          <section aria-labelledby="section-audio">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Music className={`h-4 w-4 ${theme.accentTextClass}`} />
                <h3
                  id="section-audio"
                  className="text-sm font-semibold tracking-tight"
                >
                  Default Timer Audio & Saved Library
                </h3>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={settings.audioEnabled}
                onClick={() =>
                  onUpdateSettings({ audioEnabled: !settings.audioEnabled })
                }
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  settings.audioEnabled
                    ? theme.accentBgClass
                    : `${theme.surfaceElevatedClass} border ${theme.borderClass} ${theme.textMutedClass}`
                }`}
              >
                {settings.audioEnabled ? 'Audio On' : 'Audio Off'}
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Built-in Studio Sounds */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {BUILT_IN_SOUNDS.map((sound) => {
                  const selected = settings.soundId === sound.id;
                  return (
                    <button
                      key={sound.id}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          soundId: sound.id,
                          audioEnabled: true,
                        })
                      }
                      className={`flex items-start justify-between rounded-lg border p-3 text-left transition-colors ${
                        selected
                          ? `${theme.surfaceElevatedClass} border-current ${theme.accentTextClass}`
                          : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-85`
                      }`}
                    >
                      <div className="pr-2">
                        <div className="text-xs font-semibold">{sound.name}</div>
                        <div
                          className={`mt-0.5 text-[11px] ${theme.textMutedClass}`}
                        >
                          {sound.description}
                        </div>
                      </div>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>

              {/* Saved Extra Custom Sounds Library */}
              <div
                className={`rounded-xl border p-3.5 ${theme.surfaceElevatedClass} ${theme.borderClass}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold">
                      Saved Audio Library
                    </div>
                    <div className={`mt-0.5 text-[11px] ${theme.textMutedClass}`}>
                      Uploaded audio files stay saved permanently until deleted
                    </div>
                  </div>

                  <input
                    ref={lobbyFileInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.opus"
                    multiple
                    onChange={(e) => void handleUploadFiles(e, { type: 'lobby' })}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => lobbyFileInputRef.current?.click()}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${theme.accentBgClass}`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Add Sound
                  </button>
                </div>

                {customTracks.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {customTracks.map((track) => {
                      const trackKey = `custom:${track.id}`;
                      const isSelected = settings.soundId === trackKey;
                      return (
                        <div
                          key={track.id}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                            isSelected
                              ? `${theme.surfaceClass} border-current ${theme.accentTextClass}`
                              : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateSettings({
                                soundId: trackKey,
                                audioEnabled: true,
                              })
                            }
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span className="truncate text-xs font-medium">
                              {track.name}
                            </span>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => void onTestAudio(trackKey)}
                              aria-label={`Play ${track.name}`}
                              title="Play audio"
                              className={`p-1 transition-colors ${theme.textSecondaryClass} hover:opacity-80`}
                            >
                              <Play className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteCustomAudio(track.id)}
                              aria-label={`Remove ${track.name}`}
                              title="Remove saved audio"
                              className={`p-1 transition-colors ${theme.textMutedClass} hover:text-red-500`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {uploadError && (
                  <p className="mt-2 text-xs text-red-500">{uploadError}</p>
                )}
              </div>

              {/* Default Repeat Interval */}
              <div>
                <span
                  className={`block text-xs font-medium mb-2 ${theme.textSecondaryClass}`}
                >
                  Default timer audio repeat interval
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {INTERVAL_PRESETS.map((preset) => {
                    const active = settings.audioIntervalSeconds === preset.seconds;
                    return (
                      <button
                        key={preset.seconds}
                        type="button"
                        onClick={() => {
                          onUpdateSettings({ audioIntervalSeconds: preset.seconds });
                          setCustomIntervalMinutes(String(preset.seconds / 60));
                        }}
                        className={`rounded-lg border py-2 px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? theme.accentBgClass
                            : `${theme.surfaceElevatedClass} ${theme.borderClass} ${theme.textPrimaryClass}`
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <label
                    htmlFor="custom-interval-mins"
                    className={`text-xs ${theme.textMutedClass} whitespace-nowrap`}
                  >
                    Custom (minutes):
                  </label>
                  <input
                    id="custom-interval-mins"
                    type="number"
                    min={0.5}
                    max={120}
                    step={0.5}
                    value={customIntervalMinutes}
                    onChange={(e) => setCustomIntervalMinutes(e.target.value)}
                    onBlur={handleCustomLobbyMinutesBlur}
                    className={`w-24 rounded-lg border px-2.5 py-1.5 text-xs font-mono tabular-nums ${theme.surfaceElevatedClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
                  />
                </div>
              </div>

              {/* Master Volume & Test / Stop */}
              <div className="flex items-center gap-3 pt-1">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span
                      className={`flex items-center gap-1.5 ${theme.textSecondaryClass}`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Timer Audio Volume
                    </span>
                    <span className="font-mono tabular-nums">
                      {Math.round(settings.audioVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.audioVolume * 100)}
                    onChange={(e) =>
                      onUpdateSettings({
                        audioVolume: Number(e.target.value) / 100,
                      })
                    }
                    className="w-full cursor-pointer accent-current"
                  />
                </div>

                {isAudioPlaying ? (
                  <button
                    type="button"
                    onClick={onStopAudio}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${theme.surfaceElevatedClass} ${theme.borderClass} ${theme.textPrimaryClass}`}
                  >
                    <Square className="h-3.5 w-3.5" />
                    Stop
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onTestAudio()}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${theme.accentBgClass}`}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Test Sound
                  </button>
                )}
              </div>

              <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                <span className={`text-xs ${theme.textSecondaryClass}`}>
                  Play countdown beep during final 10 seconds (10 to 00:00)
                </span>
                <input
                  type="checkbox"
                  checked={settings.finalCountdownBeep}
                  onChange={(e) =>
                    onUpdateSettings({ finalCountdownBeep: e.target.checked })
                  }
                  className="h-4 w-4 rounded cursor-pointer"
                />
              </label>

              <div className="flex items-center justify-between gap-3">
                <label className="flex flex-1 items-center justify-between gap-3 cursor-pointer">
                  <span className={`text-xs ${theme.textSecondaryClass}`}>
                    Play studio starting sound effect on Meeting Started screen
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.meetingStartSoundEnabled}
                    onChange={(e) =>
                      onUpdateSettings({
                        meetingStartSoundEnabled: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  title="Preview starting sound effect"
                  onClick={() => {
                    audioEngine.unlock();
                    void audioEngine.playMeetingStartFanfare(
                      settings.audioVolume
                    );
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${theme.surfaceElevatedClass} ${theme.borderClass} ${theme.accentTextClass} hover:opacity-85`}
                >
                  <Play className="h-3 w-3" />
                  <span>Preview</span>
                </button>
              </div>
            </div>
          </section>

          <hr className={theme.borderClass} />

          {/* ===================================================================== */}
          {/* SECTION 4: SESSION TEXT & UI APPEARANCE                               */}
          {/* ===================================================================== */}
          <section aria-labelledby="section-appearance">
            <div className="flex items-center gap-2">
              <Palette className={`h-4 w-4 ${theme.accentTextClass}`} />
              <h3
                id="section-appearance"
                className="text-sm font-semibold tracking-tight"
              >
                Session Copy, Theme & Visuals
              </h3>
            </div>

            <div className="mt-4 space-y-4">
              {/* Text Copy Fields */}
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label
                    htmlFor="platform-name-input"
                    className={`block text-xs font-medium mb-1 ${theme.textSecondaryClass}`}
                  >
                    Platform / Company Name
                  </label>
                  <input
                    id="platform-name-input"
                    type="text"
                    value={settings.platformName}
                    onChange={(e) =>
                      onUpdateSettings({ platformName: e.target.value })
                    }
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="meeting-title-input"
                    className={`block text-xs font-medium mb-1 ${theme.textSecondaryClass}`}
                  >
                    Seminar Heading
                  </label>
                  <input
                    id="meeting-title-input"
                    type="text"
                    value={settings.meetingTitle}
                    onChange={(e) =>
                      onUpdateSettings({ meetingTitle: e.target.value })
                    }
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="welcome-note-input"
                    className={`block text-xs font-medium mb-1 ${theme.textSecondaryClass}`}
                  >
                    Welcome Message
                  </label>
                  <input
                    id="welcome-note-input"
                    type="text"
                    value={settings.welcomeNote}
                    onChange={(e) =>
                      onUpdateSettings({ welcomeNote: e.target.value })
                    }
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="host-label-input"
                    className={`block text-xs font-medium mb-1 ${theme.textSecondaryClass}`}
                  >
                    Host / Counselor Label
                  </label>
                  <input
                    id="host-label-input"
                    type="text"
                    value={settings.hostLabel}
                    onChange={(e) =>
                      onUpdateSettings({ hostLabel: e.target.value })
                    }
                    className={inputBaseClass}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <span
                  className={`block text-xs font-medium ${theme.textSecondaryClass}`}
                >
                  Select screen-share color theme (10 styles)
                </span>

                <div>
                  <span
                    className={`block text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${theme.textMutedClass}`}
                  >
                    Light & Daylight Editions
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {THEME_LIST.filter((t) => !t.isDark).map((item) => {
                      const active = settings.themeId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ themeId: item.id as ThemeId })
                          }
                          className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                            active
                              ? `${theme.surfaceElevatedClass} border-current ${theme.accentTextClass}`
                              : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`
                          }`}
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-black/15"
                            style={{ backgroundColor: item.previewBg }}
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: item.previewAccent }}
                            />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">
                              {item.name}
                            </div>
                            <div
                              className={`text-[11px] truncate ${theme.textMutedClass}`}
                            >
                              {item.subtitle}
                            </div>
                          </div>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span
                    className={`block text-[10px] font-semibold uppercase tracking-wider mb-1.5 ${theme.textMutedClass}`}
                  >
                    Dark Studio Editions
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {THEME_LIST.filter((t) => t.isDark).map((item) => {
                      const active = settings.themeId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({ themeId: item.id as ThemeId })
                          }
                          className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                            active
                              ? `${theme.surfaceElevatedClass} border-current ${theme.accentTextClass}`
                              : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`
                          }`}
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/15"
                            style={{ backgroundColor: item.previewBg }}
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: item.previewAccent }}
                            />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold truncate">
                              {item.name}
                            </div>
                            <div
                              className={`text-[11px] truncate ${theme.textMutedClass}`}
                            >
                              {item.subtitle}
                            </div>
                          </div>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <span
                  className={`block text-xs font-medium mb-2 ${theme.textSecondaryClass}`}
                >
                  Background visual effect
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {VISUAL_EFFECTS.map((effect) => {
                    const active = settings.visualEffect === effect.id;
                    return (
                      <button
                        key={effect.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({ visualEffect: effect.id })
                        }
                        className={`rounded-lg border p-2.5 text-left transition-colors ${
                          active
                            ? `${theme.surfaceElevatedClass} border-current ${theme.accentTextClass}`
                            : `${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass}`
                        }`}
                      >
                        <div className="text-xs font-semibold">{effect.label}</div>
                        <div
                          className={`text-[11px] mt-0.5 ${theme.textMutedClass}`}
                        >
                          {effect.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer">
                <span className={`text-xs ${theme.textSecondaryClass}`}>
                  Show 16-image seminar showcase below timer
                </span>
                <input
                  type="checkbox"
                  checked={settings.showGuidanceStrip}
                  onChange={(e) =>
                    onUpdateSettings({ showGuidanceStrip: e.target.checked })
                  }
                  className="h-4 w-4 rounded cursor-pointer"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div
          className={`flex items-center justify-between border-t px-6 py-4 ${theme.borderClass}`}
        >
          <span className={`text-xs ${theme.textMutedClass}`}>
            Selected: {format24hToDisplay(getManualTime24())}
          </span>
          <button
            type="button"
            onClick={handleDoneClick}
            className={`rounded-lg px-6 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${theme.accentBgClass}`}
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
