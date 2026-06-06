// types/task.js
/**
 * @typedef {Object} Task
 * @property {string} taskId
 * @property {string} userId
 * @property {string|null} localId
 * @property {string} title
 * @property {string} deadline - ISO 8601
 * @property {boolean} isCompleted
 * @property {string|null} completedAt - ISO 8601
 * @property {'none'|'1day'|'1hour'|'30min'} alert
 * @property {string} note
 * @property {string} createdAt - ISO 8601
 * @property {string} updatedAt - ISO 8601
 * @property {'user'|'agent'} createdBy
 */
