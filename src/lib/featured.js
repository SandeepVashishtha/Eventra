import { normalizeEventDate } from "./dateUtils";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Picks the item to feature from an unordered list: the soonest upcoming one,
 * otherwise the most recent past one, otherwise the first item.
 * Date-only values count as upcoming until that day is over.
 */
export function getFeaturedByDate(items, dateField, now = Date.now()) {
  let upcoming = null;
  let past = null;

  for (const item of items) {
    const value = item[dateField];
    const time = normalizeEventDate(value)?.getTime();
    if (time === undefined) continue;

    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const isUpcoming = isDateOnly ? time + DAY_MS > now : time >= now;

    if (isUpcoming) {
      if (!upcoming || time < upcoming.time) upcoming = { item, time };
    } else if (!past || time > past.time) {
      past = { item, time };
    }
  }

  return (upcoming || past)?.item ?? items[0];
}

/** Projects have no schedule, so feature the most upvoted one (first wins ties). */
export function getFeaturedProject(projects) {
  return [...projects].sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0))[0];
}
