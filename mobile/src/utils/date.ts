/**
 * Central date utilities.
 *
 * All date presentation goes through here so a format change lands everywhere
 * at once and no screen re-implements "02 Sep • 8:30 PM". Built on the JS
 * Date API only — the app pulls in no date library for this.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Parses an ISO string (or Date) defensively; returns null for anything unusable. */
export const toDate = (value?: string | Date | null): Date | null => {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const pad = (value: number) => String(value).padStart(2, '0');

/** `8:30 PM` */
export const formatTime = (value?: string | Date | null): string => {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  const hours = date.getHours();
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${pad(date.getMinutes())} ${suffix}`;
};

/** `02 Sep` — the year is appended only when it is not the current one. */
export const formatDate = (value?: string | Date | null): string => {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  const base = `${pad(date.getDate())} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === new Date().getFullYear() ? base : `${base} ${date.getFullYear()}`;
};

/** `02 Sep • 8:30 PM` — the app's standard date+time presentation. */
export const formatDateTime = (value?: string | Date | null): string => {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return `${formatDate(date)} • ${formatTime(date)}`;
};

/** `Wednesday, 02 Sep` — used for the dashboard header. */
export const formatLongDate = (value: string | Date = new Date()): string => {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return `${DAYS[date.getDay()]}, ${formatDate(date)}`;
};

export const isSameDay = (a?: string | Date | null, b?: string | Date | null): boolean => {
  const first = toDate(a);
  const second = toDate(b);
  if (!first || !second) {
    return false;
  }
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
};

export const isToday = (value?: string | Date | null): boolean => isSameDay(value, new Date());

export const isTomorrow = (value?: string | Date | null): boolean => {
  const tomorrow = new Date(Date.now() + DAY);
  return isSameDay(value, tomorrow);
};

/**
 * Short relative wording for deadlines: `Overdue by 2h`, `In 45m`, `In 3d`.
 * Deliberately terse — it sits inside a task card next to the absolute date.
 */
export const formatRelative = (value?: string | Date | null, now: Date = new Date()): string => {
  const date = toDate(value);
  if (!date) {
    return '';
  }

  const diff = date.getTime() - now.getTime();
  const overdue = diff < 0;
  const abs = Math.abs(diff);

  let amount: string;
  if (abs < MINUTE) {
    amount = 'less than a minute';
  } else if (abs < HOUR) {
    amount = `${Math.round(abs / MINUTE)}m`;
  } else if (abs < DAY) {
    amount = `${Math.round(abs / HOUR)}h`;
  } else if (abs < 30 * DAY) {
    amount = `${Math.round(abs / DAY)}d`;
  } else {
    amount = `${Math.round(abs / (30 * DAY))}mo`;
  }

  return overdue ? `Overdue by ${amount}` : `In ${amount}`;
};

/** Friendly deadline label preferring "Today"/"Tomorrow" over a bare date. */
export const formatDeadlineLabel = (value?: string | Date | null): string => {
  const date = toDate(value);
  if (!date) {
    return 'No deadline';
  }
  if (isToday(date)) {
    return `Today • ${formatTime(date)}`;
  }
  if (isTomorrow(date)) {
    return `Tomorrow • ${formatTime(date)}`;
  }
  return formatDateTime(date);
};

/** Time-of-day greeting for the dashboard. */
export const greetingForNow = (now: Date = new Date()): string => {
  const hour = now.getHours();
  if (hour < 12) {
    return 'Good Morning';
  }
  if (hour < 17) {
    return 'Good Afternoon';
  }
  return 'Good Evening';
};

/**
 * Merges a date picked in a date picker with a time picked in a time picker.
 * The two pickers are independent, so the calendar part comes from `datePart`
 * and the clock part from `timePart`.
 */
export const combineDateAndTime = (datePart: Date, timePart: Date): Date => {
  const result = new Date(datePart);
  result.setHours(timePart.getHours(), timePart.getMinutes(), 0, 0);
  return result;
};

export const startOfDay = (value: string | Date = new Date()): Date => {
  const date = toDate(value) ?? new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

export const endOfDay = (value: string | Date = new Date()): Date => {
  const date = toDate(value) ?? new Date();
  date.setHours(23, 59, 59, 999);
  return date;
};

export const MS_IN_DAY = DAY;
