import { SavedTimePreset } from '../types';

export const DEFAULT_SAVED_TIMES: SavedTimePreset[] = [
  { id: 'preset-11am', time24: '11:00', label: 'Morning' },
  { id: 'preset-3pm', time24: '15:00', label: 'Afternoon' },
  { id: 'preset-7pm', time24: '19:00', label: 'Evening' },
];

/**
 * Computes the target epoch timestamp (ms) from a 24-hour "HH:MM" string.
 * If the chosen time is earlier than or equal to the current moment today,
 * it assumes the next occurrence (tomorrow).
 */
export function computeTargetTimestampFromTimeString(
  timeStr: string,
  nowMs: number = Date.now()
): number {
  const [hoursRaw, minutesRaw] = timeStr.split(':').map(Number);
  const hours = Number.isFinite(hoursRaw) ? hoursRaw : 19;
  const minutes = Number.isFinite(minutesRaw) ? minutesRaw : 0;

  const target = new Date(nowMs);
  target.setHours(hours, minutes, 0, 0);

  if (target.getTime() <= nowMs) {
    target.setDate(target.getDate() + 1);
  }

  return target.getTime();
}

/**
 * Converts 24-hour "HH:MM" to 12-hour parts (hour12: 1..12, minute: 0..59, period: 'AM'|'PM')
 */
export function parse24hTo12h(time24: string): {
  hour12: number;
  minute: number;
  period: 'AM' | 'PM';
} {
  const [hRaw, mRaw] = time24.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? Math.max(0, Math.min(23, hRaw)) : 19;
  const minute = Number.isFinite(mRaw) ? Math.max(0, Math.min(59, mRaw)) : 0;
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { hour12, minute, period };
}

/**
 * Converts 12-hour parts to 24-hour "HH:MM"
 */
export function convert12hTo24h(
  hour12: number,
  minute: number,
  period: 'AM' | 'PM'
): string {
  const safeHour = Math.max(1, Math.min(12, Math.floor(hour12)));
  const safeMin = Math.max(0, Math.min(59, Math.floor(minute)));
  let hour24 = safeHour % 12;
  if (period === 'PM') {
    hour24 += 12;
  }
  return `${String(hour24).padStart(2, '0')}:${String(safeMin).padStart(2, '0')}`;
}

/**
 * Formats a 24-hour "HH:MM" string as "11:00 AM", "3:00 PM", "7:00 PM"
 */
export function format24hToDisplay(time24: string): string {
  const { hour12, minute, period } = parse24hTo12h(time24);
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

/**
 * Computes a "HH:MM" string N minutes from now.
 */
export function getTimeStringOffsetMinutes(
  offsetMinutes: number,
  nowMs: number = Date.now()
): { timeString: string; targetTimestamp: number } {
  const targetMs = nowMs + offsetMinutes * 60 * 1000;
  const date = new Date(targetMs);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return {
    timeString: `${hh}:${mm}`,
    targetTimestamp: targetMs,
  };
}

/**
 * Formats a timestamp into crisp 12-hour display e.g. "7:00 PM" or "11:10 AM".
 */
export function formatDisplayTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatCurrentClock(nowMs: number): string {
  const date = new Date(nowMs);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export interface RemainingBreakdown {
  totalSeconds: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLive: boolean;
  clockDisplay: string;
  humanReadable: string;
}

export function getRemainingBreakdown(
  targetTimestamp: number,
  nowMs: number
): RemainingBreakdown {
  const diffMs = Math.max(0, targetTimestamp - nowMs);
  const totalSeconds = Math.ceil(diffMs / 1000);
  const isLive = diffMs <= 0;

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const clockDisplay =
    hours > 0
      ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;

  let humanReadable = 'The seminar is starting now';
  if (!isLive) {
    const parts: string[] = [];
    if (hours > 0) {
      parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
    }
    if (minutes > 0) {
      parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
    }
    if (hours === 0) {
      parts.push(`${seconds} ${seconds === 1 ? 'second' : 'seconds'}`);
    }
    humanReadable = `Meeting begins in ${parts.join(' ')}`;
  }

  return {
    totalSeconds,
    hours,
    minutes,
    seconds,
    isLive,
    clockDisplay,
    humanReadable,
  };
}

export function formatIntervalLabel(seconds: number): string {
  if (seconds < 60) {
    return `Every ${seconds} sec`;
  }
  const mins = seconds / 60;
  if (Number.isInteger(mins)) {
    return mins === 1 ? 'Every 1 minute' : `Every ${mins} minutes`;
  }
  const wholeMins = Math.floor(seconds / 60);
  const remSecs = seconds % 60;
  return `Every ${wholeMins}m ${remSecs}s`;
}
