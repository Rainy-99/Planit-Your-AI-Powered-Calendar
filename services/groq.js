// services/groq.js
import Constants from 'expo-constants';
import dayjs from 'dayjs';
import { useEventStore } from '../store/eventStore';
import { useTaskStore } from '../store/taskStore';
import { useSettingsStore } from '../store/settingsStore';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL   = 'llama-3.3-70b-versatile';

function buildCalendarContext() {
  const events = useEventStore.getState().events;
  const tasks  = useTaskStore.getState().tasks;
  const today  = dayjs().format('YYYY-MM-DD');

  const upcoming = events
    .filter((e) => dayjs(e.startTime).isAfter(dayjs().subtract(1, 'day')))
    .slice(0, 10)
    .map((e) => `[Event] ${e.title} @ ${dayjs(e.startTime).format('YYYY-MM-DD HH:mm')}`);

  const pendingTasks = tasks
    .filter((t) => !t.isCompleted)
    .slice(0, 10)
    .map((t) => `[Task] ${t.title} due ${dayjs(t.deadline).format('YYYY-MM-DD HH:mm')}`);

  return [...upcoming, ...pendingTasks].join('\n') || 'No upcoming events or tasks.';
}

function buildSystemPrompt() {
  const settings = useSettingsStore.getState();
  const agentName = settings.agentName || 'Planit';
  const personality = settings.personalityPrompt || 'You are a helpful AI calendar assistant.';
  const today = dayjs().format('YYYY-MM-DD HH:mm');
  const context = buildCalendarContext();

  return `You are ${agentName}, an AI calendar assistant.

${personality}

Today is ${today}.

Here is the user's current calendar data:
${context}

When the user wants to add an Event or Task, return STRICTLY a pure JSON object only (no markdown, no extra text):
- Event: { "type": "event", "title": string, "color": "blue"|"green"|"red"|"purple", "isAllDay": boolean, "startTime": ISO8601, "endTime": ISO8601, "location": string, "repeat": { "frequency": "none", "interval": 1, "weekDays": [], "endCondition": "none", "excludeDates": [] }, "alert": "none"|"5min"|"30min"|"1hour", "note": string, "createdBy": "agent" }
- Task: { "type": "task", "title": string, "deadline": ISO8601, "isCompleted": false, "completedAt": null, "alert": "none"|"1day"|"1hour"|"30min", "note": string, "createdBy": "agent" }

Use ISO 8601 time format (e.g. ${dayjs().format('YYYY-MM-DDTHH:mm:ss+08:00')}).
Output JSON ONLY — no other text.
If the user's intent is NOT to add an item, respond naturally in plain language.`;
}

export async function sendMessage(messages) {
  const apiKey = Constants.expoConfig.extra.GROQ_API_KEY;

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        ...messages,
      ],
      temperature: 0.2,
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error: ${err}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';

  // Try to parse as JSON (add/event intent)
  try {
    const trimmed = content.trim().replace(/^```json\s*/i, '').replace(/```\s*$/, '');
    const parsed = JSON.parse(trimmed);
    if (parsed.type === 'event' || parsed.type === 'task') {
      return { type: 'confirm', data: parsed };
    }
  } catch {
    // Not JSON — plain language reply
  }

  return { type: 'text', content };
}
