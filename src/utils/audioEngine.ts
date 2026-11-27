import {
  BuiltInSoundId,
  CustomAudioTrackMeta,
  PopupBgMusicId,
  SeminarSettings,
} from '../types';

export interface SoundOptionMeta {
  id: BuiltInSoundId;
  name: string;
  description: string;
  durationMs: number;
}

export interface PopupBgMusicMeta {
  id: PopupBgMusicId;
  name: string;
  description: string;
}

export const POPUP_BG_MUSIC_OPTIONS: PopupBgMusicMeta[] = [
  {
    id: 'ambient-horizon',
    name: 'Soft Horizon Pad',
    description: 'Warm, gentle Cmaj9 ambient pad for calm waiting',
  },
  {
    id: 'ambient-velvet',
    name: 'Velvet Keynote Piano',
    description: 'Soft slow arpeggio notes over warm harmonic bed',
  },
  {
    id: 'ambient-serenity',
    name: 'Executive Lounge',
    description: 'Mellow atmospheric chords with delicate shimmer',
  },
  {
    id: 'ambient-dawn',
    name: 'Morning Clarity',
    description: 'Light minimalist pulse and airy acoustic fifths',
  },
  {
    id: 'none',
    name: 'Music Off',
    description: 'Silent background (no popup music)',
  },
];

export const BUILT_IN_SOUNDS: SoundOptionMeta[] = [
  {
    id: 'seminar-chime',
    name: 'Seminar Chime',
    description: 'Warm ascending three-note studio bell',
    durationMs: 1900,
  },
  {
    id: 'warm-piano',
    name: 'Warm Chord',
    description: 'Soft harmonic pad chord for calm waiting',
    durationMs: 2600,
  },
  {
    id: 'executive-bell',
    name: 'Executive Bell',
    description: 'Crisp single resonant broadcast tone',
    durationMs: 2100,
  },
  {
    id: 'crystal-harp',
    name: 'Crystal Harp',
    description: 'Gentle four-note arpeggio flourish',
    durationMs: 2100,
  },
];

interface StoredAudioRecord extends CustomAudioTrackMeta {
  buffer: ArrayBuffer;
}

const DB_NAME = 'unity_seminar_db_permanent';
const LEGACY_DB_NAME = 'unity_seminar_audio_library_v2';
const TRACKS_STORE = 'custom_tracks';
const SETTINGS_STORE = 'app_settings';
const SETTINGS_RECORD_KEY = 'seminar_settings';

function openPermanentDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TRACKS_STORE)) {
        db.createObjectStore(TRACKS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function migrateLegacyTracksIfNeeded(): Promise<void> {
  try {
    const permDb = await openPermanentDb();
    const existingCount = await new Promise<number>((resolve) => {
      const tx = permDb.transaction(TRACKS_STORE, 'readonly');
      const req = tx.objectStore(TRACKS_STORE).count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
    if (existingCount > 0) return;

    const legacyReq = indexedDB.open(LEGACY_DB_NAME, 1);
    legacyReq.onupgradeneeded = () => {
      const db = legacyReq.result;
      if (!db.objectStoreNames.contains(TRACKS_STORE)) {
        db.createObjectStore(TRACKS_STORE, { keyPath: 'id' });
      }
    };
    await new Promise<void>((resolve) => {
      legacyReq.onsuccess = async () => {
        const legacyDb = legacyReq.result;
        if (!legacyDb.objectStoreNames.contains(TRACKS_STORE)) {
          resolve();
          return;
        }
        const tx = legacyDb.transaction(TRACKS_STORE, 'readonly');
        const getAllReq = tx.objectStore(TRACKS_STORE).getAll();
        getAllReq.onsuccess = async () => {
          const items = (getAllReq.result as StoredAudioRecord[]) || [];
          if (items.length > 0) {
            const writeTx = permDb.transaction(TRACKS_STORE, 'readwrite');
            const store = writeTx.objectStore(TRACKS_STORE);
            for (const item of items) {
              store.put(item);
            }
          }
          resolve();
        };
        getAllReq.onerror = () => resolve();
      };
      legacyReq.onerror = () => resolve();
    });
  } catch {
    // Ignore migration errors
  }
}

export async function saveSettingsToDb(settings: SeminarSettings): Promise<void> {
  try {
    const db = await openPermanentDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SETTINGS_STORE, 'readwrite');
      tx.objectStore(SETTINGS_STORE).put(settings, SETTINGS_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback is localStorage
  }
}

export async function loadSettingsFromDb(): Promise<Partial<SeminarSettings> | null> {
  try {
    const db = await openPermanentDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(SETTINGS_STORE, 'readonly');
      const req = tx.objectStore(SETTINGS_STORE).get(SETTINGS_RECORD_KEY);
      req.onsuccess = () =>
        resolve((req.result as Partial<SeminarSettings>) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

function inferAudioMimeType(file: File): string {
  if (file.type && file.type.startsWith('audio/')) {
    return file.type;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg') || lower.endsWith('.opus')) return 'audio/ogg';
  if (lower.endsWith('.m4a') || lower.endsWith('.aac')) return 'audio/mp4';
  if (lower.endsWith('.flac')) return 'audio/flac';
  if (lower.endsWith('.webm')) return 'audio/webm';
  return 'audio/mpeg';
}

export async function addCustomAudioTrack(
  file: File
): Promise<CustomAudioTrackMeta> {
  if (navigator.storage && typeof navigator.storage.persist === 'function') {
    void navigator.storage.persist().catch(() => undefined);
  }
  const db = await openPermanentDb();
  const buffer = await file.arrayBuffer();
  const id = `track-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const mimeType = inferAudioMimeType(file);
  const record: StoredAudioRecord = {
    id,
    name: file.name,
    type: mimeType,
    createdAt: Date.now(),
    buffer,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(TRACKS_STORE, 'readwrite');
    tx.objectStore(TRACKS_STORE).put(record);
    tx.oncomplete = () =>
      resolve({
        id: record.id,
        name: record.name,
        type: record.type,
        createdAt: record.createdAt,
      });
    tx.onerror = () => reject(tx.error);
  });
}

export async function listCustomAudioTracks(): Promise<CustomAudioTrackMeta[]> {
  try {
    await migrateLegacyTracksIfNeeded();
    const db = await openPermanentDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(TRACKS_STORE, 'readonly');
      const req = tx.objectStore(TRACKS_STORE).getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredAudioRecord[]) || [];
        const sorted = records
          .map(({ id, name, type, createdAt }) => ({
            id,
            name,
            type,
            createdAt,
          }))
          .sort((a, b) => a.createdAt - b.createdAt);
        resolve(sorted);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function getCustomAudioBlobUrl(id: string): Promise<string | null> {
  try {
    const db = await openPermanentDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(TRACKS_STORE, 'readonly');
      const req = tx.objectStore(TRACKS_STORE).get(id);
      req.onsuccess = () => {
        const record = req.result as StoredAudioRecord | undefined;
        if (!record) {
          resolve(null);
          return;
        }
        const blob = new Blob([record.buffer], { type: record.type });
        resolve(URL.createObjectURL(blob));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteCustomAudioTrack(id: string): Promise<void> {
  try {
    const db = await openPermanentDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(TRACKS_STORE, 'readwrite');
      tx.objectStore(TRACKS_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore delete errors
  }
}

class SingleChannelPlayer {
  private ctx: AudioContext | null = null;
  private activeAudioEl: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private synthEndTimer: number | null = null;
  private activeOnEnded: (() => void) | null = null;

  constructor(private sharedContextGetter: () => AudioContext) {}

  public setVolume(volume: number): void {
    const clampedVol = Math.max(0, Math.min(1, volume));
    if (this.activeAudioEl) {
      this.activeAudioEl.volume = clampedVol;
    }
  }

  public stop(): void {
    if (this.synthEndTimer !== null) {
      window.clearTimeout(this.synthEndTimer);
      this.synthEndTimer = null;
    }
    if (this.activeAudioEl) {
      this.activeAudioEl.onended = null;
      this.activeAudioEl.onerror = null;
      this.activeAudioEl.pause();
      this.activeAudioEl.currentTime = 0;
      this.activeAudioEl = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
    this.activeOnEnded = null;
  }

  public async play(
    soundId: string,
    volume: number,
    onEnded?: () => void
  ): Promise<boolean> {
    this.stop();
    if (!soundId || soundId === 'none') {
      return false;
    }

    const clampedVol = Math.max(0, Math.min(1, volume));
    this.activeOnEnded = onEnded ?? null;

    if (soundId.startsWith('custom:')) {
      const trackId = soundId.slice('custom:'.length);
      const url = await getCustomAudioBlobUrl(trackId);
      if (!url) {
        this.stop();
        return false;
      }
      try {
        const el = new Audio(url);
        el.preload = 'auto';
        el.volume = clampedVol;
        this.activeAudioEl = el;
        this.activeObjectUrl = url;

        const finish = () => {
          const cb = this.activeOnEnded;
          this.stop();
          cb?.();
        };

        el.onended = finish;
        el.onerror = finish;
        el.load();
        await el.play();
        return true;
      } catch {
        this.stop();
        return false;
      }
    }

    try {
      this.ctx = this.sharedContextGetter();
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      const now = this.ctx.currentTime;
      const meta =
        BUILT_IN_SOUNDS.find((s) => s.id === soundId) ?? BUILT_IN_SOUNDS[0];

      if (clampedVol > 0) {
        switch (meta.id) {
          case 'seminar-chime':
            this.playTone(this.ctx, 523.25, now, 0.9, clampedVol * 0.35, 'sine');
            this.playTone(this.ctx, 659.25, now + 0.16, 1.0, clampedVol * 0.32, 'sine');
            this.playTone(this.ctx, 783.99, now + 0.32, 1.5, clampedVol * 0.36, 'sine');
            break;

          case 'warm-piano':
            this.playTone(this.ctx, 261.63, now, 2.2, clampedVol * 0.28, 'triangle');
            this.playTone(this.ctx, 329.63, now + 0.04, 2.2, clampedVol * 0.22, 'sine');
            this.playTone(this.ctx, 392.0, now + 0.08, 2.2, clampedVol * 0.22, 'sine');
            this.playTone(this.ctx, 493.88, now + 0.12, 2.4, clampedVol * 0.18, 'sine');
            break;

          case 'executive-bell':
            this.playTone(this.ctx, 587.33, now, 2.0, clampedVol * 0.4, 'sine');
            this.playTone(this.ctx, 1174.66, now, 1.2, clampedVol * 0.12, 'sine');
            break;

          case 'crystal-harp':
            this.playTone(this.ctx, 523.25, now, 0.8, clampedVol * 0.25, 'sine');
            this.playTone(this.ctx, 659.25, now + 0.12, 0.9, clampedVol * 0.25, 'sine');
            this.playTone(this.ctx, 783.99, now + 0.24, 1.0, clampedVol * 0.25, 'sine');
            this.playTone(this.ctx, 1046.5, now + 0.36, 1.6, clampedVol * 0.3, 'sine');
            break;
        }
      }

      this.synthEndTimer = window.setTimeout(() => {
        const cb = this.activeOnEnded;
        this.synthEndTimer = null;
        this.activeOnEnded = null;
        cb?.();
      }, meta.durationMs);

      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, peakGain),
      startTime + 0.025
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }
}

class PopupBgMusicPlayer {
  private loopTimer: number | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private activeOscs: OscillatorNode[] = [];
  private activeAudioEl: HTMLAudioElement | null = null;
  private activeObjectUrl: string | null = null;
  private fadeTimer: number | null = null;
  private isPlayingFlag = false;
  private currentStep = 0;

  constructor(private sharedContextGetter: () => AudioContext) {}

  public setVolume(volume: number): void {
    const clampedVol = Math.max(0, Math.min(1, volume));
    if (this.activeAudioEl && this.isPlayingFlag) {
      this.activeAudioEl.volume = clampedVol;
    }
    if (this.masterGain && this.isPlayingFlag) {
      const ctx = this.masterGain.context;
      this.masterGain.gain.setTargetAtTime(
        Math.max(0.0001, clampedVol * 0.72),
        ctx.currentTime,
        0.12
      );
    }
  }

  public stop(): void {
    this.isPlayingFlag = false;
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (this.activeAudioEl) {
      this.activeAudioEl.onended = null;
      this.activeAudioEl.onerror = null;
      this.activeAudioEl.pause();
      this.activeAudioEl.currentTime = 0;
      this.activeAudioEl = null;
    }
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }

    const oldMaster = this.masterGain;
    const oldOscs = this.activeOscs;
    this.masterGain = null;
    this.filterNode = null;
    this.activeOscs = [];

    if (oldMaster) {
      try {
        const ctx = oldMaster.context;
        const now = ctx.currentTime;
        oldMaster.gain.cancelScheduledValues(now);
        oldMaster.gain.setTargetAtTime(0.0001, now, 0.14);
        window.setTimeout(() => {
          for (const osc of oldOscs) {
            try {
              osc.stop();
              osc.disconnect();
            } catch {
              // Ignore already stopped oscillators
            }
          }
          try {
            oldMaster.disconnect();
          } catch {
            // Ignore disconnect errors
          }
        }, 600);
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  public async play(
    musicId: PopupBgMusicId,
    volume: number
  ): Promise<boolean> {
    this.stop();
    if (!musicId || musicId === 'none') {
      return false;
    }

    const clampedVol = Math.max(0, Math.min(1, volume));

    if (musicId.startsWith('custom:')) {
      const trackId = musicId.slice('custom:'.length);
      const url = await getCustomAudioBlobUrl(trackId);
      if (!url) {
        return false;
      }
      try {
        const el = new Audio(url);
        el.preload = 'auto';
        el.loop = true;
        el.volume = Math.min(1, clampedVol * 0.25);
        this.activeAudioEl = el;
        this.activeObjectUrl = url;
        this.isPlayingFlag = true;
        el.load();
        await el.play();

        // Gentle 1.2s fade-in up to target soft background volume
        let step = 0;
        const steps = 12;
        this.fadeTimer = window.setInterval(() => {
          step += 1;
          if (!this.activeAudioEl || !this.isPlayingFlag) {
            if (this.fadeTimer !== null) {
              window.clearInterval(this.fadeTimer);
              this.fadeTimer = null;
            }
            return;
          }
          const progress = Math.min(1, step / steps);
          this.activeAudioEl.volume = Math.min(
            1,
            clampedVol * (0.25 + 0.75 * progress)
          );
          if (step >= steps && this.fadeTimer !== null) {
            window.clearInterval(this.fadeTimer);
            this.fadeTimer = null;
          }
        }, 100);
        return true;
      } catch {
        this.stop();
        return false;
      }
    }

    try {
      const ctx = this.sharedContextGetter();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const masterGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, ctx.currentTime);
      filter.Q.setValueAtTime(0.5, ctx.currentTime);

      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(
        Math.max(0.0001, clampedVol * 0.72),
        ctx.currentTime + 0.9
      );

      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.masterGain = masterGain;
      this.filterNode = filter;
      this.isPlayingFlag = true;
      this.currentStep = 0;

      const triggerPhrase = () => {
        if (!this.isPlayingFlag || !this.filterNode) return;
        this.schedulePhrase(ctx, this.filterNode, musicId, this.currentStep);
        this.currentStep = (this.currentStep + 1) % 4;
      };

      triggerPhrase();
      this.loopTimer = window.setInterval(triggerPhrase, 4000);
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  private schedulePhrase(
    ctx: AudioContext,
    dest: AudioNode,
    musicId: PopupBgMusicId,
    step: number
  ): void {
    const now = ctx.currentTime;

    if (musicId === 'ambient-horizon') {
      const chords = [
        [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
        [110.0, 164.81, 220.0, 261.63, 329.63], // Am7
        [87.31, 174.61, 220.0, 261.63, 329.63], // Fmaj7
        [98.0, 146.83, 220.0, 246.94, 293.66], // G6
      ];
      const freqs = chords[step % chords.length];
      freqs.forEach((f, idx) => {
        this.spawnSoftNote(
          ctx,
          dest,
          f,
          now + idx * 0.08,
          4.2,
          idx === 0 ? 0.24 : 0.17,
          idx === 0 ? 'triangle' : 'sine'
        );
      });
      return;
    }

    if (musicId === 'ambient-velvet') {
      const progressions = [
        [146.83, 220.0, 293.66, 369.99, 440.0, 554.37], // Dmaj7
        [123.47, 185.0, 246.94, 293.66, 369.99, 440.0], // Bm7
        [98.0, 196.0, 246.94, 293.66, 369.99, 440.0], // Gmaj7
        [110.0, 220.0, 277.18, 329.63, 392.0, 440.0], // A7sus4
      ];
      const notes = progressions[step % progressions.length];
      this.spawnSoftNote(ctx, dest, notes[0], now, 4.1, 0.22, 'sine');
      this.spawnSoftNote(ctx, dest, notes[1], now + 0.05, 4.0, 0.17, 'sine');
      notes.slice(2).forEach((f, i) => {
        this.spawnSoftNote(
          ctx,
          dest,
          f,
          now + 0.25 + i * 0.72,
          2.1,
          0.18,
          'triangle'
        );
      });
      return;
    }

    if (musicId === 'ambient-serenity') {
      const chords = [
        [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
        [164.81, 196.0, 246.94, 293.66, 392.0], // Em7
        [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
        [130.81, 196.0, 246.94, 293.66, 392.0], // Cmaj9
      ];
      const chord = chords[step % chords.length];
      chord.forEach((f, idx) => {
        this.spawnSoftNote(
          ctx,
          dest,
          f,
          now + idx * 0.12,
          4.1,
          0.17,
          'sine'
        );
      });
      this.spawnSoftNote(
        ctx,
        dest,
        chord[chord.length - 1] * 2,
        now + 1.8,
        2.0,
        0.09,
        'sine'
      );
      return;
    }

    // 'ambient-dawn': Crisp airy fifths & soft pulse
    const fifths = [
      [130.81, 196.0, 293.66, 392.0],
      [146.83, 220.0, 329.63, 440.0],
      [164.81, 246.94, 369.99, 493.88],
      [130.81, 196.0, 261.63, 392.0],
    ];
    const bar = fifths[step % fifths.length];
    this.spawnSoftNote(ctx, dest, bar[0], now, 4.1, 0.22, 'sine');
    this.spawnSoftNote(ctx, dest, bar[1], now + 0.1, 3.9, 0.17, 'sine');
    for (let beat = 0; beat < 4; beat++) {
      this.spawnSoftNote(
        ctx,
        dest,
        bar[2 + (beat % 2)],
        now + beat * 1.0,
        1.4,
        0.15,
        'sine'
      );
    }
  }

  private spawnSoftNote(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    const attack = Math.min(0.65, duration * 0.25);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);

    this.activeOscs.push(osc);
    osc.onended = () => {
      this.activeOscs = this.activeOscs.filter((o) => o !== osc);
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };

    osc.start(startTime);
    osc.stop(startTime + duration + 0.08);
  }
}

class SeminarAudioEngine {
  private sharedCtx: AudioContext | null = null;
  private lobbyChannel: SingleChannelPlayer;
  private popupChannel: SingleChannelPlayer;
  private popupBgMusicChannel: PopupBgMusicPlayer;

  constructor() {
    const getCtx = () => this.ensureContext();
    this.lobbyChannel = new SingleChannelPlayer(getCtx);
    this.popupChannel = new SingleChannelPlayer(getCtx);
    this.popupBgMusicChannel = new PopupBgMusicPlayer(getCtx);
  }

  private ensureContext(): AudioContext {
    if (!this.sharedCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.sharedCtx = new AudioCtx();
    }
    if (this.sharedCtx.state === 'suspended') {
      void this.sharedCtx.resume();
    }
    return this.sharedCtx;
  }

  public unlock(): void {
    try {
      this.ensureContext();
    } catch {
      // Ignore if AudioContext cannot initialize yet
    }
  }

  public setVolume(volume: number): void {
    this.lobbyChannel.setVolume(volume);
    this.popupChannel.setVolume(volume);
  }

  public setMusicVolume(volume: number): void {
    this.popupBgMusicChannel.setVolume(volume);
  }

  public playLobby(
    soundId: string,
    volume: number,
    onEnded?: () => void
  ): Promise<boolean> {
    return this.lobbyChannel.play(soundId, volume, onEnded);
  }

  public stopLobby(): void {
    this.lobbyChannel.stop();
  }

  public playPopup(
    soundId: string,
    volume: number,
    onEnded?: () => void
  ): Promise<boolean> {
    return this.popupChannel.play(soundId, volume, onEnded);
  }

  public stopPopup(): void {
    this.popupChannel.stop();
  }

  public playPopupMusic(
    musicId: PopupBgMusicId,
    volume: number
  ): Promise<boolean> {
    return this.popupBgMusicChannel.play(musicId, volume);
  }

  public stopPopupMusic(): void {
    this.popupBgMusicChannel.stop();
  }

  /** Plays a crisp studio timer beep ("tu") during the final 10 seconds */
  public async playCountdownTick(
    secondsLeft: number,
    volume: number
  ): Promise<void> {
    const clampedVol = Math.max(0, Math.min(1, volume));
    if (clampedVol <= 0) return;
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const now = ctx.currentTime;
      const isFinalThree = secondsLeft <= 3;
      const freq = isFinalThree ? 1046.5 : 880; // C6 for 3-2-1, A5 for 10-4
      const duration = isFinalThree ? 0.16 : 0.12;
      const peakGain = Math.min(0.45, clampedVol * (isFinalThree ? 0.42 : 0.34));

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      };
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio context errors
    }
  }

  /** Plays a crisp resolving double-tone cue when the countdown reaches 00:00 */
  public async playCountdownFinish(volume: number): Promise<void> {
    const clampedVol = Math.max(0, Math.min(1, volume));
    if (clampedVol <= 0) return;
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const now = ctx.currentTime;
      const notes = [
        { freq: 880, offset: 0, dur: 0.16 },
        { freq: 1318.51, offset: 0.14, dur: 0.45 },
      ];
      for (const n of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.offset);
        gain.gain.setValueAtTime(0.0001, now + n.offset);
        gain.gain.linearRampToValueAtTime(
          Math.min(0.48, clampedVol * 0.42),
          now + n.offset + 0.015
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.offset + n.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // Ignore cleanup errors
          }
        };
        osc.start(now + n.offset);
        osc.stop(now + n.offset + n.dur + 0.03);
      }
    } catch {
      // Ignore audio context errors
    }
  }

  /**
   * Default Studio Starting Sound Effect:
   * Warm harmonic broadcast curtain-rise played when transitioning into the "Meeting Started" screen.
   */
  public async playMeetingStartFanfare(volume: number): Promise<void> {
    const clampedVol = Math.max(0, Math.min(1, volume));
    if (clampedVol <= 0) return;
    try {
      const ctx = this.ensureContext();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const now = ctx.currentTime;

      const masterFilter = ctx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(3400, now);
      masterFilter.Q.setValueAtTime(0.6, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(Math.max(0.0001, clampedVol), now);
      masterFilter.connect(masterGain);
      masterGain.connect(ctx.destination);

      const triggerTone = (
        freq: number,
        offset: number,
        duration: number,
        peak: number,
        type: OscillatorType = 'sine',
        attack = 0.025
      ) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + offset);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.linearRampToValueAtTime(peak, now + offset + attack);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
        osc.connect(g);
        g.connect(masterFilter);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
          } catch {
            // Ignore cleanup errors
          }
        };
        osc.start(now + offset);
        osc.stop(now + offset + duration + 0.05);
      };

      // 1. Warm foundational fifth pad swell (C3 + G3)
      triggerTone(130.81, 0.0, 2.5, 0.22, 'triangle', 0.14);
      triggerTone(196.0, 0.04, 2.45, 0.16, 'sine', 0.16);

      // 2. Ascending Cmaj9 crystalline studio chime arpeggio (C5 -> E5 -> G5 -> B5 -> D6)
      const chimeNotes = [
        { freq: 523.25, offset: 0.02, dur: 1.5, gain: 0.24 },
        { freq: 659.25, offset: 0.14, dur: 1.55, gain: 0.22 },
        { freq: 783.99, offset: 0.26, dur: 1.75, gain: 0.24 },
        { freq: 987.77, offset: 0.38, dur: 1.95, gain: 0.2 },
        { freq: 1174.66, offset: 0.52, dur: 2.25, gain: 0.26 },
      ];
      for (const note of chimeNotes) {
        triggerTone(note.freq, note.offset, note.dur, note.gain, 'sine', 0.016);
        // Subtle octave shimmer
        triggerTone(note.freq * 2, note.offset + 0.01, note.dur * 0.75, note.gain * 0.18, 'sine', 0.02);
      }

      // 3. Soft golden air shimmer on resolution
      triggerTone(1567.98, 0.56, 1.9, 0.07, 'sine', 0.08);
    } catch {
      // Ignore audio context errors
    }
  }

  public stopAll(): void {
    this.lobbyChannel.stop();
    this.popupChannel.stop();
    this.popupBgMusicChannel.stop();
  }
}

export const audioEngine = new SeminarAudioEngine();
