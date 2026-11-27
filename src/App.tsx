import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Settings as SettingsIcon } from 'lucide-react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { CountdownStage } from './components/CountdownStage';
import { FinalTenStage } from './components/FinalTenStage';
import { SessionLiveStage } from './components/SessionLiveStage';
import { SettingsDrawer } from './components/SettingsDrawer';
import { StartAnnouncementOverlay } from './components/StartAnnouncementOverlay';
import { THEMES } from './constants/themes';
import { CustomAudioTrackMeta, PopupBgMusicId, SeminarSettings } from './types';
import {
  addCustomAudioTrack,
  audioEngine,
  deleteCustomAudioTrack,
  listCustomAudioTracks,
  loadSettingsFromDb,
  saveSettingsToDb,
} from './utils/audioEngine';
import {
  computeTargetTimestampFromTimeString,
  DEFAULT_SAVED_TIMES,
  getTimeStringOffsetMinutes,
} from './utils/timeUtils';

const STORAGE_KEY = 'unity_earning_seminar_permanent_settings';
const SPOTLIGHT_DISPLAY_SECONDS = 20;

function createDefaultSettings(): SeminarSettings {
  const now = Date.now();
  const initial = getTimeStringOffsetMinutes(15, now);

  return {
    platformName: 'Unity Earning E-Learning Platform',
    meetingTitle: 'Counseling Live Seminar Meeting',
    welcomeNote:
      'Welcome to our live Google Meet session. Please remain seated while participants join.',
    hostLabel: 'Unity Counseling Team',
    targetTime: initial.timeString,
    activePresetId: null,
    savedTimes: DEFAULT_SAVED_TIMES,
    sessionConfiguredAt: now,
    targetTimestamp: initial.targetTimestamp,
    themeId: 'obsidian-black',
    visualEffect: 'soft-aura',
    audioEnabled: true,
    soundId: 'seminar-chime',
    audioIntervalSeconds: 120,
    audioVolume: 0.8,
    playAtStart: false,
    finalCountdownBeep: true,
    meetingStartSoundEnabled: true,
    spotlightAutoEnabled: true,
    spotlightIntervalSeconds: 120,
    spotlightDurationSeconds: SPOTLIGHT_DISPLAY_SECONDS,
    spotlightPlayAudio: false,
    spotlightDefaultSoundId: 'executive-bell',
    spotlightBgMusicId: 'ambient-horizon',
    spotlightMusicVolume: 0.65,
    showGuidanceStrip: true,
  };
}

function hydrateSettings(
  parsed: Partial<SeminarSettings> | null,
  defaults: SeminarSettings
): SeminarSettings {
  if (!parsed) return defaults;
  const now = Date.now();
  const savedTargetTime = parsed.targetTime || defaults.targetTime;
  const hasSavedTimestamp =
    typeof parsed.targetTimestamp === 'number' &&
    Number.isFinite(parsed.targetTimestamp) &&
    parsed.targetTimestamp > 0;

  const resolvedTimestamp = hasSavedTimestamp
    ? (parsed.targetTimestamp as number)
    : parsed.targetTime
    ? computeTargetTimestampFromTimeString(parsed.targetTime, now)
    : defaults.targetTimestamp;

  return {
    ...defaults,
    ...parsed,
    spotlightDurationSeconds: SPOTLIGHT_DISPLAY_SECONDS,
    spotlightBgMusicId: parsed.spotlightBgMusicId ?? defaults.spotlightBgMusicId,
    spotlightMusicVolume:
      typeof parsed.spotlightMusicVolume === 'number'
        ? parsed.spotlightMusicVolume
        : defaults.spotlightMusicVolume,
    savedTimes: Array.isArray(parsed.savedTimes)
      ? parsed.savedTimes
      : defaults.savedTimes,
    themeId:
      parsed.themeId && parsed.themeId in THEMES
        ? parsed.themeId
        : defaults.themeId,
    targetTime: savedTargetTime,
    targetTimestamp: resolvedTimestamp,
    sessionConfiguredAt: hasSavedTimestamp
      ? parsed.sessionConfiguredAt || now
      : now,
  };
}

function loadInitialSettings(): SeminarSettings {
  const defaults = createDefaultSettings();
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('unity_earning_seminar_lobby_v4') ||
      localStorage.getItem('unity_earning_seminar_lobby_v3') ||
      localStorage.getItem('unity_earning_seminar_lobby_v2') ||
      localStorage.getItem('unity_earning_seminar_lobby_v1');
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SeminarSettings>;
    return hydrateSettings(parsed, defaults);
  } catch {
    return defaults;
  }
}

export default function App() {
  const [settings, setSettings] = useState<SeminarSettings>(loadInitialSettings);
  const [customTracks, setCustomTracks] = useState<CustomAudioTrackMeta[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Independent audio channel states
  const [isLobbyAudioPlaying, setIsLobbyAudioPlaying] = useState(false);
  const [isSpotlightAudioPlaying, setIsSpotlightAudioPlaying] = useState(false);
  const [isPopupMusicPlaying, setIsPopupMusicPlaying] = useState(false);
  const [nextChimeInSeconds, setNextChimeInSeconds] = useState<number | null>(
    () => (settings.audioEnabled ? settings.audioIntervalSeconds : null)
  );

  // Full-Screen 20s Start Time Popup state
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [popupSecondsLeft, setPopupSecondsLeft] = useState<number>(
    SPOTLIGHT_DISPLAY_SECONDS
  );
  const [nextSpotlightInSeconds, setNextSpotlightInSeconds] = useState<
    number | null
  >(() =>
    settings.spotlightAutoEnabled ? settings.spotlightIntervalSeconds : null
  );

  const prevIsLiveRef = useRef<boolean>(settings.targetTimestamp <= Date.now());
  const isLobbyAudioPlayingRef = useRef<boolean>(false);
  const isSpotlightAudioPlayingRef = useRef<boolean>(false);
  const isPopupMusicPlayingRef = useRef<boolean>(false);
  const isAnnouncementOpenRef = useRef<boolean>(false);
  const spotlightSecondsRemainingRef = useRef<number>(0);
  const lastCountdownBeepSecRef = useRef<number | null>(null);
  const hasUserInteractedWithStateRef = useRef<boolean>(false);
  const settingsRef = useRef(settings);

  settingsRef.current = settings;
  isAnnouncementOpenRef.current = isAnnouncementOpen;

  const theme = THEMES[settings.themeId] ?? THEMES['obsidian-black'];

  // Hydrate from IndexedDB if localStorage was empty
  useEffect(() => {
    let active = true;
    const hasLocal = Boolean(localStorage.getItem(STORAGE_KEY));
    if (!hasLocal) {
      void loadSettingsFromDb().then((dbSettings) => {
        if (active && dbSettings && !hasUserInteractedWithStateRef.current) {
          setSettings((prev) => hydrateSettings(dbSettings, prev));
        }
      });
    }
    return () => {
      active = false;
    };
  }, []);

  // Persist settings permanently to localStorage and IndexedDB
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
    void saveSettingsToDb(settings);
  }, [settings]);

  // Sync Tailwind .dark class on root element
  useEffect(() => {
    const root = document.documentElement;
    if (theme.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme.isDark]);

  // Sync live volume adjustments immediately
  useEffect(() => {
    audioEngine.setVolume(settings.audioVolume);
  }, [settings.audioVolume]);

  useEffect(() => {
    audioEngine.setMusicVolume(settings.spotlightMusicVolume);
  }, [settings.spotlightMusicVolume]);

  // Load saved custom audio library from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void listCustomAudioTracks().then((tracks) => {
      if (active) {
        setCustomTracks(tracks);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Unlock Web Audio API on first user pointer/keyboard interaction
  useEffect(() => {
    const handleUnlock = () => {
      audioEngine.unlock();
    };
    window.addEventListener('pointerdown', handleUnlock, { once: true });
    window.addEventListener('keydown', handleUnlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  const stopAllAudio = useCallback(() => {
    audioEngine.stopAll();
    isLobbyAudioPlayingRef.current = false;
    isSpotlightAudioPlayingRef.current = false;
    isPopupMusicPlayingRef.current = false;
    setIsLobbyAudioPlaying(false);
    setIsSpotlightAudioPlaying(false);
    setIsPopupMusicPlaying(false);
  }, []);

  const stopPopupMusic = useCallback(() => {
    audioEngine.stopPopupMusic();
    isPopupMusicPlayingRef.current = false;
    setIsPopupMusicPlaying(false);
  }, []);

  const previewPopupMusic = useCallback(
    async (musicId: PopupBgMusicId) => {
      if (musicId === 'none') {
        stopPopupMusic();
        return;
      }
      audioEngine.unlock();
      const started = await audioEngine.playPopupMusic(
        musicId,
        settingsRef.current.spotlightMusicVolume
      );
      isPopupMusicPlayingRef.current = started;
      setIsPopupMusicPlaying(started);
    },
    [stopPopupMusic]
  );

  // Resolves the selected time's dedicated audio first; falls back to default lobby audio
  const triggerLobbySound = useCallback(async (soundIdOverride?: string) => {
    const cur = settingsRef.current;

    let targetSoundId = soundIdOverride;
    if (targetSoundId === undefined) {
      const activePreset = cur.savedTimes.find(
        (p) => p.id === cur.activePresetId || p.time24 === cur.targetTime
      );
      targetSoundId =
        activePreset?.announcementSoundId &&
        activePreset.announcementSoundId !== ''
          ? activePreset.announcementSoundId
          : cur.soundId;
    }

    if (!targetSoundId || targetSoundId === 'none') return;

    audioEngine.unlock();
    isLobbyAudioPlayingRef.current = true;
    setIsLobbyAudioPlaying(true);

    const started = await audioEngine.playLobby(
      targetSoundId,
      cur.audioVolume,
      () => {
        isLobbyAudioPlayingRef.current = false;
        setIsLobbyAudioPlaying(false);
        if (settingsRef.current.audioEnabled && !soundIdOverride) {
          setNextChimeInSeconds(settingsRef.current.audioIntervalSeconds);
        }
      }
    );

    if (!started) {
      isLobbyAudioPlayingRef.current = false;
      setIsLobbyAudioPlaying(false);
    }
  }, []);

  const closeSpotlight = useCallback(() => {
    setIsAnnouncementOpen(false);
    spotlightSecondsRemainingRef.current = 0;
    setPopupSecondsLeft(0);

    // Stop popup voiceover and popup background music; main timer audio cycle resumes smoothly
    if (isSpotlightAudioPlayingRef.current) {
      audioEngine.stopPopup();
      isSpotlightAudioPlayingRef.current = false;
      setIsSpotlightAudioPlaying(false);
    }
    if (isPopupMusicPlayingRef.current) {
      audioEngine.stopPopupMusic();
      isPopupMusicPlayingRef.current = false;
      setIsPopupMusicPlaying(false);
    }

    if (settingsRef.current.spotlightAutoEnabled) {
      setNextSpotlightInSeconds(settingsRef.current.spotlightIntervalSeconds);
    }
  }, []);

  const openSpotlight = useCallback(async () => {
    const cur = settingsRef.current;

    // Keep any currently playing meeting/timer audio running uninterrupted while the 20s popup opens
    spotlightSecondsRemainingRef.current = SPOTLIGHT_DISPLAY_SECONDS;
    setPopupSecondsLeft(SPOTLIGHT_DISPLAY_SECONDS);
    setIsAnnouncementOpen(true);

    // 1. Start soft background music (built-in or user-uploaded) for the 20s popup
    if (cur.spotlightBgMusicId && cur.spotlightBgMusicId !== 'none') {
      audioEngine.unlock();
      const musicStarted = await audioEngine.playPopupMusic(
        cur.spotlightBgMusicId,
        cur.spotlightMusicVolume
      );
      isPopupMusicPlayingRef.current = musicStarted;
      setIsPopupMusicPlaying(musicStarted);
    }

    // 2. Optionally play Start-Time Popup Voiceover ONLY if explicitly enabled in Settings
    if (
      cur.spotlightPlayAudio &&
      cur.spotlightDefaultSoundId &&
      cur.spotlightDefaultSoundId !== 'none'
    ) {
      audioEngine.unlock();
      isSpotlightAudioPlayingRef.current = true;
      setIsSpotlightAudioPlaying(true);

      const started = await audioEngine.playPopup(
        cur.spotlightDefaultSoundId,
        cur.audioVolume,
        () => {
          isSpotlightAudioPlayingRef.current = false;
          setIsSpotlightAudioPlaying(false);

          if (
            isAnnouncementOpenRef.current &&
            spotlightSecondsRemainingRef.current <= 0
          ) {
            closeSpotlight();
          }
        }
      );

      if (!started) {
        isSpotlightAudioPlayingRef.current = false;
        setIsSpotlightAudioPlaying(false);
      }
    }
  }, [closeSpotlight]);

  // Reset lobby audio countdown whenever audioEnabled or interval duration changes
  useEffect(() => {
    if (!settings.audioEnabled) {
      audioEngine.stopLobby();
      isLobbyAudioPlayingRef.current = false;
      setIsLobbyAudioPlaying(false);
      setNextChimeInSeconds(null);
    } else {
      setNextChimeInSeconds(settings.audioIntervalSeconds);
    }
  }, [settings.audioEnabled, settings.audioIntervalSeconds]);

  // Reset spotlight auto-switch countdown whenever spotlightAutoEnabled or interval changes
  useEffect(() => {
    if (!settings.spotlightAutoEnabled) {
      setNextSpotlightInSeconds(null);
    } else {
      setNextSpotlightInSeconds(settings.spotlightIntervalSeconds);
    }
  }, [settings.spotlightAutoEnabled, settings.spotlightIntervalSeconds]);

  // Master 1-second clock: runs Per-Time Countdown Audio, Final 10s Beeps & 20s Popup independently
  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      const cur = settingsRef.current;
      const remainingMs = cur.targetTimestamp - currentNow;
      const isCurrentlyLive = remainingMs <= 0;
      const remainingSeconds = isCurrentlyLive
        ? 0
        : Math.ceil(remainingMs / 1000);

      if (!prevIsLiveRef.current && isCurrentlyLive) {
        prevIsLiveRef.current = true;
        lastCountdownBeepSecRef.current = null;

        // Immediately stop any active voiceovers, recordings, or popups on entering live stage
        if (isAnnouncementOpenRef.current) {
          closeSpotlight();
        }
        stopAllAudio();

        // Play ONLY the default starting sound effect — never trigger any voiceover or recording afterwards
        if (cur.meetingStartSoundEnabled) {
          audioEngine.unlock();
          void audioEngine.playMeetingStartFanfare(cur.audioVolume);
        } else if (cur.finalCountdownBeep) {
          audioEngine.unlock();
          void audioEngine.playCountdownFinish(cur.audioVolume);
        }
      } else if (prevIsLiveRef.current && !isCurrentlyLive) {
        prevIsLiveRef.current = false;
      }

      // While Meeting Has Started page is active: keep all popups, voiceovers, and recordings completely inactive until settings change
      if (isCurrentlyLive) {
        if (isAnnouncementOpenRef.current) {
          closeSpotlight();
        }
        if (
          isLobbyAudioPlayingRef.current ||
          isSpotlightAudioPlayingRef.current ||
          isPopupMusicPlayingRef.current
        ) {
          stopAllAudio();
        }
        return;
      }

      // Final 10-second acoustic isolation: stop any playing background/meeting/popup audio so ONLY the timer beep plays
      if (remainingSeconds <= 10) {
        if (isAnnouncementOpenRef.current) {
          closeSpotlight();
        }
        if (isLobbyAudioPlayingRef.current) {
          audioEngine.stopLobby();
          isLobbyAudioPlayingRef.current = false;
          setIsLobbyAudioPlaying(false);
        }
        if (isSpotlightAudioPlayingRef.current) {
          audioEngine.stopPopup();
          isSpotlightAudioPlayingRef.current = false;
          setIsSpotlightAudioPlaying(false);
        }
        if (isPopupMusicPlayingRef.current) {
          audioEngine.stopPopupMusic();
          isPopupMusicPlayingRef.current = false;
          setIsPopupMusicPlaying(false);
        }
      } else if (remainingSeconds <= 11 && isAnnouncementOpenRef.current) {
        closeSpotlight();
      }

      if (
        !isCurrentlyLive &&
        remainingSeconds >= 1 &&
        remainingSeconds <= 10 &&
        cur.finalCountdownBeep
      ) {
        if (lastCountdownBeepSecRef.current !== remainingSeconds) {
          lastCountdownBeepSecRef.current = remainingSeconds;
          audioEngine.unlock();
          void audioEngine.playCountdownTick(remainingSeconds, cur.audioVolume);
        }
      } else if (remainingSeconds > 10) {
        lastCountdownBeepSecRef.current = null;
      }

      // 1. Per-Time / Timer Audio continues uninterrupted even while 20s popup is open (silenced only in final 10s)
      if (
        cur.audioEnabled &&
        !isCurrentlyLive &&
        remainingSeconds > 10 &&
        !isLobbyAudioPlayingRef.current
      ) {
        setNextChimeInSeconds((prev) => {
          if (prev === null) return cur.audioIntervalSeconds;
          if (prev <= 1) {
            void triggerLobbySound();
            return cur.audioIntervalSeconds;
          }
          return prev - 1;
        });
      }

      // 2. Full-Screen 20s Start-Time Popup lifecycle
      if (isAnnouncementOpenRef.current) {
        spotlightSecondsRemainingRef.current = Math.max(
          0,
          spotlightSecondsRemainingRef.current - 1
        );
        setPopupSecondsLeft(spotlightSecondsRemainingRef.current);
        if (
          spotlightSecondsRemainingRef.current <= 0 &&
          !isSpotlightAudioPlayingRef.current
        ) {
          closeSpotlight();
        }
      } else if (
        cur.spotlightAutoEnabled &&
        !isCurrentlyLive &&
        remainingSeconds > 25
      ) {
        setNextSpotlightInSeconds((prev) => {
          if (prev === null) return cur.spotlightIntervalSeconds;
          if (prev <= 1) {
            void openSpotlight();
            return cur.spotlightIntervalSeconds;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [closeSpotlight, openSpotlight, stopAllAudio, triggerLobbySound]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted in embedded preview iframes
    }
  }, []);

  const updateSettings = useCallback((patch: Partial<SeminarSettings>) => {
    hasUserInteractedWithStateRef.current = true;
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      void saveSettingsToDb(next);
      return next;
    });
  }, []);

  const handleUploadCustomAudio = useCallback(
    async (
      files: FileList,
      target:
        | { type: 'lobby' }
        | { type: 'spotlight-default' }
        | { type: 'popup-music' }
        | { type: 'preset'; presetId: string } = { type: 'lobby' }
    ) => {
      hasUserInteractedWithStateRef.current = true;
      const validFiles = Array.from(files).filter(
        (f) =>
          f.type.startsWith('audio/') ||
          /\.(mp3|wav|ogg|m4a|aac|flac|webm|opus)$/i.test(f.name)
      );
      let lastAddedId: string | null = null;
      for (const file of validFiles) {
        const meta = await addCustomAudioTrack(file);
        lastAddedId = meta.id;
      }
      const updatedList = await listCustomAudioTracks();
      setCustomTracks(updatedList);

      if (lastAddedId) {
        const soundKey = `custom:${lastAddedId}`;
        if (target.type === 'preset') {
          setSettings((prev) => ({
            ...prev,
            audioEnabled: true,
            savedTimes: prev.savedTimes.map((p) =>
              p.id === target.presetId
                ? { ...p, announcementSoundId: soundKey }
                : p
            ),
          }));
        } else if (target.type === 'popup-music') {
          setSettings((prev) => ({
            ...prev,
            spotlightBgMusicId: soundKey as PopupBgMusicId,
          }));
        } else if (target.type === 'spotlight-default') {
          setSettings((prev) => ({
            ...prev,
            spotlightDefaultSoundId: soundKey,
            spotlightPlayAudio: true,
          }));
        } else {
          setSettings((prev) => ({
            ...prev,
            soundId: soundKey,
            audioEnabled: true,
          }));
        }
      }
    },
    []
  );

  const handleDeleteCustomAudio = useCallback(
    async (id: string) => {
      hasUserInteractedWithStateRef.current = true;
      const deletedKey = `custom:${id}`;
      if (settingsRef.current.soundId === deletedKey) {
        stopAllAudio();
      }
      if (settingsRef.current.spotlightBgMusicId === deletedKey) {
        stopPopupMusic();
      }
      await deleteCustomAudioTrack(id);
      const updatedList = await listCustomAudioTracks();
      setCustomTracks(updatedList);
      setSettings((prev) => ({
        ...prev,
        soundId: prev.soundId === deletedKey ? 'seminar-chime' : prev.soundId,
        spotlightDefaultSoundId:
          prev.spotlightDefaultSoundId === deletedKey
            ? 'executive-bell'
            : prev.spotlightDefaultSoundId,
        spotlightBgMusicId:
          prev.spotlightBgMusicId === deletedKey
            ? 'ambient-horizon'
            : prev.spotlightBgMusicId,
        savedTimes: prev.savedTimes.map((p) =>
          p.announcementSoundId === deletedKey
            ? { ...p, announcementSoundId: undefined }
            : p
        ),
      }));
    },
    [stopAllAudio, stopPopupMusic]
  );

  const handlePreviewSpotlight = useCallback(() => {
    audioEngine.unlock();
    setIsSettingsOpen(false);
    stopPopupMusic();
    void openSpotlight();
  }, [openSpotlight, stopPopupMusic]);

  const handleDoneSettings = useCallback(() => {
    audioEngine.unlock();
    setIsSettingsOpen(false);
    stopPopupMusic();
    if (settingsRef.current.spotlightAutoEnabled) {
      setNextSpotlightInSeconds(settingsRef.current.spotlightIntervalSeconds);
    } else {
      setNextSpotlightInSeconds(null);
    }
    if (settingsRef.current.audioEnabled) {
      setNextChimeInSeconds(settingsRef.current.audioIntervalSeconds);
    } else {
      setNextChimeInSeconds(null);
    }
  }, [stopPopupMusic]);

  const handleCloseSettings = useCallback(() => {
    setIsSettingsOpen(false);
    stopPopupMusic();
  }, [stopPopupMusic]);

  const anyAudioPlaying = isLobbyAudioPlaying || isSpotlightAudioPlaying;
  const remainingMs = settings.targetTimestamp - nowMs;
  const isLive = remainingMs <= 0;
  const remainingSeconds = isLive ? 0 : Math.ceil(remainingMs / 1000);
  const isFinalTen = !isLive && remainingSeconds >= 1 && remainingSeconds <= 10;

  return (
    <div
      className={`relative flex h-dvh w-full flex-col overflow-hidden transition-colors duration-300 ${theme.bgClass} ${theme.textPrimaryClass}`}
    >
      <AmbientBackdrop theme={theme} effect={settings.visualEffect} />

      {/* Ultra-Clean Top Bar for Screen Sharing */}
      <header
        className={`relative z-20 flex shrink-0 items-center justify-between gap-6 border-b px-6 py-2.5 md:px-10 ${theme.borderClass}`}
      >
        <div
          className={`font-display text-sm sm:text-base font-semibold tracking-tight whitespace-nowrap shrink-0 truncate max-w-[65vw] ${theme.textPrimaryClass}`}
        >
          {settings.platformName}
        </div>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => {
              audioEngine.unlock();
              setIsSettingsOpen(true);
            }}
            aria-label="Open seminar settings"
            title="Settings"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors shrink-0 ${theme.surfaceClass} ${theme.borderClass} ${theme.textPrimaryClass} hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 ${theme.accentRingClass}`}
          >
            <SettingsIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Stage: Waiting Lobby -> Giant Final 10s Countdown -> Live Meeting Started Screen */}
      <AnimatePresence mode="wait">
        {isLive ? (
          <SessionLiveStage
            key="session-live-stage"
            settings={settings}
            theme={theme}
            nowMs={nowMs}
            onOpenSettings={() => {
              audioEngine.unlock();
              setIsSettingsOpen(true);
            }}
            onReplayStartSound={() => {
              audioEngine.unlock();
              void audioEngine.playMeetingStartFanfare(settings.audioVolume);
            }}
          />
        ) : isFinalTen ? (
          <FinalTenStage
            key="final-ten-stage"
            secondsLeft={remainingSeconds}
            settings={settings}
            theme={theme}
          />
        ) : (
          <motion.div
            key="countdown-lobby-stage"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{
              opacity: 0,
              scale: 0.94,
              filter: 'blur(4px)',
              transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] },
            }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-1 min-h-0 flex-col"
          >
            <CountdownStage
              settings={settings}
              theme={theme}
              customTracks={customTracks}
              nowMs={nowMs}
              nextChimeInSeconds={nextChimeInSeconds}
              nextSpotlightInSeconds={nextSpotlightInSeconds}
              isAudioPlaying={anyAudioPlaying}
              onOpenSettings={() => {
                audioEngine.unlock();
                setIsSettingsOpen(true);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quiet Compact Footer */}
      <footer
        className={`relative z-10 flex shrink-0 items-center justify-between px-6 py-2 text-[11px] md:px-10 ${theme.textMutedClass}`}
      >
        <span>{settings.platformName}</span>
        <span>Counseling Live Seminar Lobby</span>
      </footer>

      {/* Full-Screen Animated 20-Second Start Time Spotlight Takeover */}
      <StartAnnouncementOverlay
        isOpen={isAnnouncementOpen}
        isSpotlightAudioPlaying={isSpotlightAudioPlaying}
        isPopupMusicPlaying={isPopupMusicPlaying}
        totalDisplaySeconds={SPOTLIGHT_DISPLAY_SECONDS}
        secondsRemainingInPopup={popupSecondsLeft}
        onClose={closeSpotlight}
        settings={settings}
        theme={theme}
        nowMs={nowMs}
      />

      {/* Settings Drawer */}
      <SettingsDrawer
        isOpen={isSettingsOpen}
        onClose={handleCloseSettings}
        onDone={handleDoneSettings}
        settings={settings}
        theme={theme}
        customTracks={customTracks}
        isAudioPlaying={anyAudioPlaying}
        isPopupMusicPlaying={isPopupMusicPlaying}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => void toggleFullscreen()}
        onUpdateSettings={updateSettings}
        onUploadCustomAudio={handleUploadCustomAudio}
        onDeleteCustomAudio={handleDeleteCustomAudio}
        onTestAudio={triggerLobbySound}
        onStopAudio={stopAllAudio}
        onPreviewPopupMusic={previewPopupMusic}
        onStopPopupMusic={stopPopupMusic}
        onPreviewSpotlight={handlePreviewSpotlight}
      />
    </div>
  );
}
