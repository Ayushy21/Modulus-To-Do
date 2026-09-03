import {
  combineDateAndTime,
  formatDate,
  formatDateTime,
  formatDeadlineLabel,
  formatRelative,
  formatTime,
  greetingForNow,
  isSameDay,
  isToday,
  toDate,
} from '../date';

/*
 * Dates are constructed with local-time components on purpose: the formatters
 * render in the device's timezone, so building the fixtures the same way keeps
 * these assertions valid wherever the suite runs.
 */
const localDate = (year: number, month: number, day: number, hour = 0, minute = 0): Date =>
  new Date(year, month - 1, day, hour, minute, 0, 0);

describe('toDate', () => {
  it('parses ISO strings and passes Dates through', () => {
    const date = localDate(2026, 9, 2, 20, 30);
    expect(toDate(date.toISOString())?.getTime()).toBe(date.getTime());
    expect(toDate(date)?.getTime()).toBe(date.getTime());
  });

  it('returns null for empty or unparseable input', () => {
    expect(toDate(undefined)).toBeNull();
    expect(toDate(null)).toBeNull();
    expect(toDate('')).toBeNull();
    expect(toDate('not a date')).toBeNull();
  });
});

describe('formatTime', () => {
  it('renders 12-hour time with a meridiem', () => {
    expect(formatTime(localDate(2026, 9, 2, 20, 30))).toBe('8:30 PM');
    expect(formatTime(localDate(2026, 9, 2, 8, 5))).toBe('8:05 AM');
  });

  it('renders midnight and noon as 12', () => {
    expect(formatTime(localDate(2026, 9, 2, 0, 0))).toBe('12:00 AM');
    expect(formatTime(localDate(2026, 9, 2, 12, 0))).toBe('12:00 PM');
  });

  it('returns an empty string for no value', () => {
    expect(formatTime(undefined)).toBe('');
  });
});

describe('formatDate', () => {
  it('renders a zero-padded day and short month', () => {
    const thisYear = new Date().getFullYear();
    expect(formatDate(localDate(thisYear, 9, 2))).toBe('02 Sep');
  });

  it('appends the year only when it is not the current one', () => {
    expect(formatDate(localDate(2019, 1, 15))).toBe('15 Jan 2019');
  });
});

describe('formatDateTime', () => {
  it('joins date and time with the app separator', () => {
    const thisYear = new Date().getFullYear();
    expect(formatDateTime(localDate(thisYear, 9, 2, 20, 30))).toBe('02 Sep • 8:30 PM');
  });
});

describe('formatRelative', () => {
  const now = localDate(2026, 9, 2, 12, 0);

  it('describes future deadlines', () => {
    expect(formatRelative(localDate(2026, 9, 2, 12, 45), now)).toBe('In 45m');
    expect(formatRelative(localDate(2026, 9, 2, 15, 0), now)).toBe('In 3h');
    expect(formatRelative(localDate(2026, 9, 5, 12, 0), now)).toBe('In 3d');
  });

  it('describes past deadlines as overdue', () => {
    expect(formatRelative(localDate(2026, 9, 2, 10, 0), now)).toBe('Overdue by 2h');
    expect(formatRelative(localDate(2026, 8, 31, 12, 0), now)).toBe('Overdue by 2d');
  });
});

describe('isSameDay / isToday', () => {
  it('compares calendar days, ignoring the time', () => {
    expect(isSameDay(localDate(2026, 9, 2, 1, 0), localDate(2026, 9, 2, 23, 0))).toBe(true);
    expect(isSameDay(localDate(2026, 9, 2), localDate(2026, 9, 3))).toBe(false);
  });

  it('recognises today', () => {
    expect(isToday(new Date())).toBe(true);
  });
});

describe('formatDeadlineLabel', () => {
  it('prefers a friendly word over a bare date', () => {
    const today = new Date();
    today.setHours(18, 0, 0, 0);
    expect(formatDeadlineLabel(today)).toBe(`Today • ${formatTime(today)}`);
  });

  it('says so when there is no deadline', () => {
    expect(formatDeadlineLabel(undefined)).toBe('No deadline');
  });
});

describe('greetingForNow', () => {
  it('changes with the time of day', () => {
    expect(greetingForNow(localDate(2026, 9, 2, 8, 0))).toBe('Good Morning');
    expect(greetingForNow(localDate(2026, 9, 2, 14, 0))).toBe('Good Afternoon');
    expect(greetingForNow(localDate(2026, 9, 2, 20, 0))).toBe('Good Evening');
  });
});

describe('combineDateAndTime', () => {
  it('takes the calendar from one value and the clock from the other', () => {
    const result = combineDateAndTime(localDate(2026, 12, 25), localDate(2020, 1, 1, 18, 45));

    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(11);
    expect(result.getDate()).toBe(25);
    expect(result.getHours()).toBe(18);
    expect(result.getMinutes()).toBe(45);
  });
});
