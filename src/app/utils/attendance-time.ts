export const ATTENDANCE_TIMEZONE = 'Asia/Kolkata';

const istDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ATTENDANCE_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

/**
 * Returns YYYY-MM-DD in Asia/Kolkata (IST), independent of the user's browser timezone.
 */
export function getIstDateString(date: Date = new Date()): string {
  const parts = istDateFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  return `${map['year']}-${map['month']}-${map['day']}`;
}

/**
 * Format duration in seconds into HH:MM:SS (e.g. 08:15:42).
 */
export function formatDurationHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

/**
 * Compute offset between server clock and browser clock in milliseconds.
 */
export function computeServerOffsetMs(record: any): number {
  if (!record?.server_time) return 0;
  const serverMs = new Date(record.server_time).getTime();
  return Number.isNaN(serverMs) ? 0 : serverMs - Date.now();
}

/**
 * Compute elapsed working seconds from the original UTC check_in_at timestamp and server-synced current time.
 */
export function computeElapsedSeconds(record: any, serverOffsetMs: number = 0): number {
  if (!record?.check_in) return 0;
  if (record.check_out) {
    if (record.working_seconds !== null && record.working_seconds !== undefined) {
      return Math.max(0, Math.floor(Number(record.working_seconds)));
    }
    if (record.check_in_at && record.check_out_at) {
      const start = new Date(record.check_in_at).getTime();
      const end = new Date(record.check_out_at).getTime();
      if (!Number.isNaN(start) && !Number.isNaN(end)) {
        return Math.max(0, Math.floor((end - start) / 1000));
      }
    }
    return record.working_hours ? Math.max(0, Math.round(Number(record.working_hours) * 3600)) : 0;
  }

  // Active session: calculate from original UTC check_in_at timestamp and current time (+ server offset)
  if (record.check_in_at) {
    const startMs = new Date(record.check_in_at).getTime();
    if (!Number.isNaN(startMs)) {
      return Math.max(0, Math.floor((Date.now() + serverOffsetMs - startMs) / 1000));
    }
  }

  return Math.max(0, Math.floor(Number(record.working_seconds || 0)));
}

/**
 * Format an attendance timestamp/time for IST display.
 */
export function formatIstTime(isoTimestamp?: string | null, fallbackTime?: string | null): string {
  if (isoTimestamp) {
    const d = new Date(isoTimestamp);
    if (!Number.isNaN(d.getTime())) {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: ATTENDANCE_TIMEZONE,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(d);
    }
  }
  return fallbackTime || '--:--';
}
