// lib/repeatUtils.js
import dayjs from 'dayjs';

/**
 * Expand repeat events for a ±1-month window around currentDate.
 * Non-repeating events pass through unchanged.
 */
export function expandRepeatEvents(events, currentDate) {
  const windowStart = dayjs(currentDate).subtract(1, 'month').startOf('month');
  const windowEnd   = dayjs(currentDate).add(1, 'month').endOf('month');
  const result = [];

  for (const evt of events) {
    if (!evt.repeat || evt.repeat.frequency === 'none') {
      result.push(evt);
      continue;
    }

    const { frequency, interval = 1, weekDays = [], monthDay, endCondition, endDate, endCount, excludeDates = [] } = evt.repeat;
    const origin = dayjs(evt.startTime);
    const duration = dayjs(evt.endTime).diff(origin, 'minute');

    let count = 0;
    let cursor = origin;

    // Advance cursor into window efficiently
    while (cursor.isBefore(windowStart)) {
      cursor = advance(cursor, frequency, interval, weekDays);
      count++;
      if (isEndReached(cursor, endCondition, endDate, endCount, count)) break;
    }

    while (cursor.isBefore(windowEnd) || cursor.isSame(windowEnd, 'day')) {
      if (isEndReached(cursor, endCondition, endDate, endCount, count)) break;

      const dateStr = cursor.toISOString().slice(0, 10);
      if (!excludeDates.includes(dateStr)) {
        result.push({
          ...evt,
          startTime: cursor.toISOString(),
          endTime:   cursor.add(duration, 'minute').toISOString(),
          _repeatOccurrence: dateStr,
        });
      }

      cursor = advance(cursor, frequency, interval, weekDays);
      count++;
    }
  }

  return result;
}

function advance(cursor, frequency, interval, weekDays) {
  switch (frequency) {
    case 'daily':   return cursor.add(interval, 'day');
    case 'weekly': {
      // advance to next selected weekday
      if (!weekDays || weekDays.length === 0) return cursor.add(7 * interval, 'day');
      let next = cursor.add(1, 'day');
      for (let i = 0; i < 7 * interval; i++) {
        if (weekDays.includes(next.day())) return next;
        next = next.add(1, 'day');
      }
      return next;
    }
    case 'monthly': return cursor.add(interval, 'month');
    case 'yearly':  return cursor.add(interval, 'year');
    default:        return cursor.add(1, 'day');
  }
}

function isEndReached(cursor, endCondition, endDate, endCount, count) {
  if (endCondition === 'date' && endDate && cursor.isAfter(dayjs(endDate))) return true;
  if (endCondition === 'count' && endCount && count >= endCount) return true;
  return false;
}
