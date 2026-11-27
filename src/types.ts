export type ThemeId =
  | 'alabaster-white'
  | 'royal-ivory'
  | 'sky-daylight'
  | 'mint-atelier'
  | 'lavender-mist'
  | 'obsidian-black'
  | 'midnight-cobalt'
  | 'emerald-editorial'
  | 'royal-amethyst'
  | 'crimson-velvet';

export type VisualEffectId =
  | 'minimal'
  | 'soft-aura'
  | 'architectural-grid'
  | 'kinetic-horizon';

export type BuiltInSoundId =
  | 'seminar-chime'
  | 'warm-piano'
  | 'executive-bell'
  | 'crystal-harp';

export type PopupBgMusicId =
  | 'none'
  | 'ambient-horizon'
  | 'ambient-velvet'
  | 'ambient-serenity'
  | 'ambient-dawn'
  | `custom:${string}`;

export interface SavedTimePreset {
  id: string;
  /** 24-hour "HH:MM" value, e.g. "11:00", "15:00", "19:00" */
  time24: string;
  /** Optional custom label, e.g. "Morning", "Afternoon", "Evening" */
  label?: string;
  /** Dedicated audio ID ("seminar-chime", "custom:<id>", "none") played on the periodic countdown timer for this time */
  announcementSoundId?: string;
  /** Dedicated repeat interval in minutes (1, 2, 3, 4, etc.) when this saved time is selected */
  intervalMinutes?: number;
}

export interface CustomAudioTrackMeta {
  id: string;
  name: string;
  type: string;
  createdAt: number;
}

export interface SeminarSettings {
  platformName: string;
  meetingTitle: string;
  welcomeNote: string;
  hostLabel: string;
  /** Target time in 24h "HH:MM" format, e.g., "11:00", "15:00", "19:00" */
  targetTime: string;
  /** Active saved preset ID if selected from savedTimes */
  activePresetId: string | null;
  /** Saved reusable start time presets */
  savedTimes: SavedTimePreset[];
  /** Timestamp (ms) captured when user sets/resets the schedule, used for progress bar calculation */
  sessionConfiguredAt: number;
  /** Target timestamp (ms) computed from targetTime or quick duration */
  targetTimestamp: number;
  /** UI appearance */
  themeId: ThemeId;
  visualEffect: VisualEffectId;
  /** Periodic Lobby Audio configuration: BuiltInSoundId or "custom:<trackId>" */
  audioEnabled: boolean;
  soundId: string;
  /** Repeat interval in seconds after audio finishes playing (e.g. 60, 120, 180) */
  audioIntervalSeconds: number;
  /** Master volume 0 to 1 */
  audioVolume: number;
  /** Play a chime immediately when countdown reaches 00:00 */
  playAtStart: boolean;
  /** Play crisp countdown beep on each of the final 10 seconds (10..1) */
  finalCountdownBeep: boolean;
  /** Play a studio starting sound effect automatically when transitioning to the Meeting Started screen */
  meetingStartSoundEnabled: boolean;
  /** Start Time Spotlight & Auto-Switch configuration */
  spotlightAutoEnabled: boolean;
  /** How often (seconds) to switch to the Start Time spotlight card */
  spotlightIntervalSeconds: number;
  /** Minimum display duration (seconds) before returning to main countdown */
  spotlightDurationSeconds: number;
  /** Whether to optionally play voiceover announcement when Start Time spotlight appears */
  spotlightPlayAudio: boolean;
  /** Default sound ID for Start Time spotlight voiceover */
  spotlightDefaultSoundId: string;
  /** Soft background music track (built-in or "custom:<id>") played gently during the 20s Start Time popup */
  spotlightBgMusicId: PopupBgMusicId;
  /** Gentle volume level (0 to 1) for 20s popup background music */
  spotlightMusicVolume: number;
  /** Show 16-image seminar gallery strip below timer */
  showGuidanceStrip: boolean;
}
