import { MocefError } from "./types";

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|([+-])(\d{2}):(\d{2}))$/;

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

function isValidCalendarDate(year: string, month: string, day: string): boolean {
  const yearNumber = Number(year);
  const monthNumber = Number(month);
  const dayNumber = Number(day);
  if (!Number.isInteger(yearNumber) || !Number.isInteger(monthNumber) || !Number.isInteger(dayNumber)) return false;
  if (monthNumber < 1 || monthNumber > 12) return false;
  if (dayNumber < 1 || dayNumber > daysInMonth(yearNumber, monthNumber)) return false;
  return true;
}

/**
 * Export-boundary normalization for the MOCEF v1 `applicationDate` field.
 *
 * - Stored calendar date `YYYY-MM-DD` (historical RIS/demo shape) is emitted as
 *   the technical UTC-midnight ISO timestamp `YYYY-MM-DDT00:00:00.000Z`. This
 *   is a wire-format anchor only, never the claimed actual apply time.
 * - Valid ISO date-times with an explicit `Z` or `±HH:MM` offset are preserved
 *   exactly as stored, without timezone or calendar-day shifts. Fractional
 *   seconds accept 1-9 digits (nanosecond precision): `Date.parse` is used only
 *   for finite validation (it may truncate to milliseconds) and never rewrites
 *   the returned string; more than 9 fractional digits are rejected.
 * - Calendar validation uses the proleptic Gregorian calendar, including
 *   ISO 8601 four-digit year `0000` (so `0000-02-29` is a valid leap date and
 *   `0000-02-30` is rejected).
 * - Missing/`undefined` is omitted by the caller.
 * - Empty, non-string, invalid calendar dates and invalid date-times are never
 *   silently repaired: a typed `mocef_application_date_invalid` error is thrown.
 *
 * The stored application object is never mutated.
 */
export function normalizeMocefApplicationDate(
  value: unknown,
  path = "$.snapshot.applicationDate",
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    throw new MocefError(
      "mocef_application_date_invalid",
      "Invalid applicationDate: expected a calendar date YYYY-MM-DD or an ISO date-time with explicit Z or ±HH:MM offset",
      path,
    );
  }
  if (value.length === 0) {
    throw new MocefError("mocef_application_date_invalid", "Invalid applicationDate: empty value", path);
  }
  const dateOnly = DATE_ONLY.exec(value);
  if (dateOnly) {
    if (!isValidCalendarDate(dateOnly[1], dateOnly[2], dateOnly[3])) {
      throw new MocefError("mocef_application_date_invalid", "Invalid applicationDate: not a real calendar date", path);
    }
    return `${value}T00:00:00.000Z`;
  }
  const dateTime = DATE_TIME.exec(value);
  if (!dateTime) {
    throw new MocefError(
      "mocef_application_date_invalid",
      "Invalid applicationDate: expected a calendar date YYYY-MM-DD or an ISO date-time with explicit Z or ±HH:MM offset",
      path,
    );
  }
  const [, year, month, day, hour, minute, second, , offset, offsetSign, offsetHour, offsetMinute] = dateTime;
  if (!isValidCalendarDate(year, month, day)) {
    throw new MocefError("mocef_application_date_invalid", "Invalid applicationDate: not a real calendar date", path);
  }
  const hours = Number(hour);
  const minutes = Number(minute);
  const seconds = second === undefined ? 0 : Number(second);
  if (hours > 23 || minutes > 59 || seconds > 59) {
    throw new MocefError("mocef_application_date_invalid", "Invalid applicationDate: invalid time", path);
  }
  if (offset !== "Z") {
    const offsetHours = Number(offsetHour);
    const offsetMinutes = Number(offsetMinute);
    if (!offsetSign || offsetHours > 23 || offsetMinutes > 59) {
      throw new MocefError("mocef_application_date_invalid", "Invalid applicationDate: invalid offset", path);
    }
  }
  if (!Number.isFinite(Date.parse(value))) {
    throw new MocefError("mocef_application_date_invalid", "Invalid applicationDate: date-time is not parseable", path);
  }
  return value;
}
