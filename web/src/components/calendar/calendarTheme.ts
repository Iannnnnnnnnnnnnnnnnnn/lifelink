import type { CalendarItemType } from '../../api/calendar';

export type CalendarVisualType = CalendarItemType | 'FESTIVAL';

const eventColors: Record<CalendarVisualType, string> = {
  TODO: 'info', TODO_DONE: 'success', ANNIVERSARY: 'primary', DAILY_POST: 'warning',
  TRANSACTION: 'success', HOLIDAY: 'primary', FESTIVAL: 'primary', SOLAR_TERM: 'success',
  CUSTOM_EVENT: 'icon', FOCUS_SESSION: 'violet', FOCUS_ROOM_SESSION: 'info', FOCUS_DAILY_SUMMARY: 'success',
  CYCLE_PERIOD_ACTUAL: 'primary', CYCLE_PERIOD_PREDICTED: 'warning', CYCLE_OVULATION_ESTIMATED: 'violet',
  CYCLE_FERTILE_WINDOW_ESTIMATED: 'success', CYCLE_WARNING: 'danger', CYCLE_CARE_DAY: 'icon', CYCLE_DAILY_REPORT: 'info',
};

export function getCalendarEventStyle(type: CalendarVisualType) {
  const tone = 'var(--ll-' + (eventColors[type] || 'icon') + ')';
  return {
    dot: tone,
    bg: 'color-mix(in srgb, ' + tone + ' 7%, white)',
    border: 'color-mix(in srgb, ' + tone + ' 14%, white)',
    text: 'color-mix(in srgb, ' + tone + ' 80%, black)',
  };
}

// These swatches are persisted in calendar records.
export const calendarEventColorOptions = ['#78879d', '#4f7fd8', '#5e9b74', '#b98a4a', '#8d7cc3', '#c06b65'];
