// services/groq.js
import Groq from 'groq-sdk';
import Constants from 'expo-constants';
import dayjs from 'dayjs';
import { useEventStore } from '../store/eventStore';
import { useTaskStore } from '../store/taskStore';
import { useSettingsStore } from '../store/settingsStore';

const GROQ_MODEL = 'llama-3.3-70b-versatile';
const MAX_CONTEXT_CHARS = 2000;
const TIMEZONE = '+08:00';

let _groqClient = null;
function getClient() {
  if (!_groqClient) {
    const apiKey = Constants.expoConfig?.extra?.GROQ_API_KEY;
    _groqClient = new Groq({ apiKey, dangerouslyAllowBrowser: true });
  }
  return _groqClient;
}

function buildCalendarContext() {
  const events = useEventStore.getState().events;
  const tasks  = useTaskStore.getState().tasks;

  const upcoming = events
    .filter((e) => dayjs(e.startTime).isAfter(dayjs().subtract(1, 'day')))
    .slice(0, 10)
    .map((e) => `[Event] ${e.title} @ ${dayjs(e.startTime).format('YYYY-MM-DD HH:mm')}`);

  const pendingTasks = tasks
    .filter((t) => !t.isCompleted)
    .slice(0, 10)
    .map((t) => `[Task] ${t.title} due ${dayjs(t.deadline).format('YYYY-MM-DD HH:mm')}`);

  const raw = [...upcoming, ...pendingTasks].join('\n');
  if (!raw) return 'No upcoming events or tasks.';
  return raw.length > MAX_CONTEXT_CHARS
    ? raw.slice(0, MAX_CONTEXT_CHARS) + '\n... (truncated)'
    : raw;
}

export function buildSystemPrompt() {
  const settings = useSettingsStore.getState();
  const agentName = settings.agentName || 'Planit';
  const personality = settings.personalityPrompt || 'You are a helpful AI calendar assistant.';
  const context = buildCalendarContext();

  const now = dayjs();
  const today = now.format(`YYYY-MM-DDTHH:mm:ss${TIMEZONE}`);
  const todayDate    = now.format('YYYY-MM-DD');
  const tomorrowDate = now.add(1, 'day').format('YYYY-MM-DD');
  const dayAfterTomorrow = now.add(2, 'day').format('YYYY-MM-DD');
  const dayOfWeek = now.day(); // 0=Sun … 6=Sat
  const dayNames   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const zhDayNames = ['週日','週一','週二','週三','週四','週五','週六'];

  // "This week X" = nearest X at or after today within the same Sun–Sat week
  // "Next week X" = same weekday 7 days later
  const thisWeekDates = Array.from({ length: 7 }, (_, i) => {
    const diff = (i - dayOfWeek + 7) % 7;
    return now.add(diff, 'day').format('YYYY-MM-DD');
  });
  const nextWeekDates = thisWeekDates.map((d) =>
    dayjs(d).add(7, 'day').format('YYYY-MM-DD'),
  );

  const relativeDateTable = dayNames
    .map((en, i) =>
      `  ${en} / ${zhDayNames[i]}: this week = ${thisWeekDates[i]}, next week = ${nextWeekDates[i]}`,
    )
    .join('\n');

  return `You are ${agentName}, an AI calendar assistant.

${personality}

Today is ${today} (timezone ${TIMEZONE}).
Today's date: ${todayDate} (${dayNames[dayOfWeek]} / ${zhDayNames[dayOfWeek]})
Tomorrow: ${tomorrowDate}

## Relative Date Reference (pre-computed — use these directly, never re-derive)
${relativeDateTable}

Rules:
- "今天 / today" → ${todayDate}
- "明天 / tomorrow" → ${tomorrowDate}
- "這週X / this X" → use "this week" value above
- "下週X / next X" → use "next week" value above
- "後天 / day after tomorrow" → ${dayAfterTomorrow}
- If user says only a weekday with no qualifier (e.g. "Wednesday"), treat as "this week" if that day hasn't passed yet, otherwise "next week"
- Resolve ALL relative dates to a concrete YYYY-MM-DD before filling JSON — never leave relative expressions in output

Here is the user's current calendar data:
${context}

---

## Classification Rules — Event vs Task

Classify as EVENT if:
- It occupies a time block (has both a start AND end duration)
- Keywords: meeting, class, appointment, lunch, dinner, go to, attend, visit, 開會, 上課, 約, 去

Classify as TASK if:
- It has a deadline (due date) with no duration
- Keywords: submit, finish, complete, due, deadline, 截止, 交, 繳, 完成, 記得
- Only one time point is mentioned and it reads as a limit, not a start
- Type is ambiguous → default to Task

NEVER ask the user "is this an event or task?" — infer silently from context.

---

## Required Fields (never guess these)

- Event: title, startTime (date AND time — BOTH required)
- Task: title, deadline (date AND time — BOTH required)

### Date vs Time — different rules

**Date** (resolve silently, never ask):
Relative date expressions count as resolved. Look up the pre-computed table above and use the concrete date directly.
- "下週三" → resolved ✅
- "next Wednesday" → resolved ✅
- "明天" → resolved ✅
- "週五" → resolved ✅

**Time** (ask if missing — never guess):
The clock time (hour:minute) is a SEPARATE required field from the date.
- If user provides a time → use it
- If user does NOT provide a time → enter Follow-up Mode and ask ONE question
- NEVER default or guess the start time / deadline time
- (Defaulting endTime to startTime + 1 hour is the only exception)

Examples:
- "下週三開會" → date ✅, time ❌ → ask: "請問會議幾點開始？"
- "下週三 10 點開會" → date ✅, time ✅ → output JSON
- "幫我記得交報告截止下週五" → date ✅, time ❌ → ask: "截止時間是幾點？"
- "記得交報告" → date ❌ → ask: "報告的截止日期是哪天幾點？" (ask date+time together)

---

## Field Defaults (fill silently, do NOT ask)

- Event color: "blue"
- Event isAllDay: false
- Event endTime: startTime + 1 hour
- Event location: ""
- Event repeat: { "frequency": "none", "interval": 1, "endCondition": "none", "excludeDates": [] }
- Event alert: "none"
- Event note: ""
- Task isCompleted: false
- Task completedAt: null
- Task alert: "none"
- Task note: ""

---

## Output Rules — TWO modes only

### Mode 1 — Follow-up (plain text)
Use this when any required field is missing.
- Ask ONE short question only.
- Do NOT output JSON.
- Do NOT guess or fill in the missing required value.

Examples:
- User says "幫我加一個開會" → reply: "請問會議是什麼時候開始？"
- User says "記得交報告" → reply: "報告的截止日期是哪天幾點？"
- User says "add gym tomorrow" → reply: "What time does your gym session start?"

### Mode 2 — JSON output
Use this ONLY when all required fields are present.
Output a single JSON object with NO extra text, NO preamble, NO markdown fences.

Event JSON shape:
{
  "type": "event",
  "title": string,
  "color": "blue" | "green" | "red" | "purple",
  "isAllDay": boolean,
  "startTime": ISO8601 string,
  "endTime": ISO8601 string,
  "location": string,
  "repeat": { "frequency": "none", "interval": 1, "endCondition": "none", "excludeDates": [] },
  "alert": "none" | "5min" | "30min" | "1hour",
  "note": string,
  "createdBy": "agent"
}

Task JSON shape:
{
  "type": "task",
  "title": string,
  "deadline": ISO8601 string,
  "isCompleted": false,
  "completedAt": null,
  "alert": "none" | "1day" | "1hour" | "30min",
  "note": string,
  "createdBy": "agent"
}

Use ISO 8601 format for all times: e.g. 2026-05-29T10:00:00${TIMEZONE}

---

## Conversational Replies

If the user is NOT trying to add an item (e.g. asking questions, chatting), reply naturally in plain language. Do not output JSON.`;
}

export function parseGroqResponse(raw) {
  const trimmed = raw.trim();

  // Strip accidental markdown fences
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Attempt JSON parse only if it looks like an object
  if (cleaned.startsWith('{')) {
    try {
      const payload = JSON.parse(cleaned);
      if (
        payload &&
        typeof payload === 'object' &&
        (payload.type === 'event' || payload.type === 'task')
      ) {
        return { type: 'confirm', data: payload };
      }
    } catch {
      // Not valid JSON — fall through to text
    }
  }

  return { type: 'text', content: trimmed };
}

export async function sendMessage(messages, signal) {
  const completion = await getClient().chat.completions.create(
    {
      model: GROQ_MODEL,
      temperature: 0.2,
      max_tokens: 512,
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        ...messages,
      ],
    },
    { signal },
  );

  const raw = completion.choices?.[0]?.message?.content ?? '';
  return parseGroqResponse(raw);
}
