// --- EST Date & Formatting Utilities ---

const EST_TIME_ZONE = "America/New_York";

export function getESTDate(date = new Date()): Date {
  const options: Intl.DateTimeFormatOptions = {
    timeZone: "America/New_York",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  };
  const parts = new Intl.DateTimeFormat("en-US", options).formatToParts(date);
  const year = parseInt(parts.find((p) => p.type === "year")!.value, 10);
  const month = parseInt(parts.find((p) => p.type === "month")!.value, 10) - 1;
  const day = parseInt(parts.find((p) => p.type === "day")!.value, 10);
  return new Date(year, month, day);
}

export function getMonday(d: Date): Date {
  const estDate = getESTDate(d);
  const day = estDate.getDay();
  const diff = estDate.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(estDate.setDate(diff));
}

export function parseLocalDate(isoString: string): Date {
  const [year, month, day] = isoString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatDateISO(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatESTDate(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: EST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

/**
 * Returns true if the given YYYY-MM-DD date string falls within
 * the current Monday-Sunday EST (America/New_York) work week.
 */
export function isWithinCurrentESTWorkWeek(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;

  const estTodayStr = formatESTDate(new Date());
  const [y, m, d] = estTodayStr.split("-").map(Number);
  const estNoon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  // Monday = 0 ... Sunday = 6
  const dayOfWeek = (estNoon.getUTCDay() + 6) % 7;
  const weekStart = new Date(estNoon);
  weekStart.setUTCDate(estNoon.getUTCDate() - dayOfWeek);

  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6);

  const startStr = weekStart.toISOString().slice(0, 10);
  const endStr = weekEnd.toISOString().slice(0, 10);
  return dateStr >= startStr && dateStr <= endStr;
}

/**
 * Returns true when creating/updating/deleting/un-drafting a job
 * will trigger a team email notification.
 */
export function shouldWarnTeamEmail(params: {
  draft?: boolean;
  scheduledDay?: string | null;
}): boolean {
  if (params.draft || !params.scheduledDay) {
    return false;
  }
  return isWithinCurrentESTWorkWeek(params.scheduledDay.slice(0, 10));
}