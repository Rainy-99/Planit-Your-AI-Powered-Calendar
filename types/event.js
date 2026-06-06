// types/event.js
/**
 * @typedef {Object} RepeatConfig
 * @property {'none'|'daily'|'weekly'|'monthly'|'yearly'} frequency
 * @property {number} interval
 * @property {number[]} [weekDays] - 0=Sun…6=Sat
 * @property {number} [monthDay]
 * @property {'none'|'date'|'count'} endCondition
 * @property {string} [endDate] - ISO 8601
 * @property {number} [endCount]
 * @property {string[]} [excludeDates] - ISO 8601 dates
 */

/**
 * @typedef {Object} Event
 * @property {string} eventId
 * @property {string} userId
 * @property {string|null} localId
 * @property {string} title
 * @property {'blue'|'green'|'red'|'purple'} color
 * @property {boolean} isAllDay
 * @property {string} startTime - ISO 8601
 * @property {string} endTime   - ISO 8601
 * @property {string} location
 * @property {RepeatConfig} repeat
 * @property {'none'|'5min'|'30min'|'1hour'} alert
 * @property {string} note
 * @property {string} createdAt - ISO 8601
 * @property {string} updatedAt - ISO 8601
 * @property {'user'|'agent'} createdBy
 */

export const DEFAULT_REPEAT = {
  frequency: 'none',
  interval: 1,
  weekDays: [],
  monthDay: null,
  endCondition: 'none',
  endDate: null,
  endCount: null,
  excludeDates: [],
};
