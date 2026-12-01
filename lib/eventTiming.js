import moment from "moment";

/** An event start date (ISO string or moment) as epoch ms, or null when missing or invalid. */
export function parseStart(startDate) {
  if (!startDate) return null;
  // Strict ISO parsing for strings avoids moment's lenient Date() fallback.
  const start = typeof startDate === "string" ? moment(startDate, moment.ISO_8601) : moment(startDate);
  return start.isValid() ? start.valueOf() : null;
}

/** Mirrors the API's RSVP guard, `now > event.startDate`. */
export function hasStarted(start, now = Date.now()) {
  return start !== null && now > start;
}
