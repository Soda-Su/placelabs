import {
  addDays,
  addMinutes,
  endOfDay,
  formatISO,
  isBefore,
  max as maxDate,
  setHours,
  setMinutes,
  startOfDay
} from "date-fns";
import env, { isGoogleConfigured } from "@/lib/env";

export type BusyWindow = {
  start: string;
  end: string;
};

export type SuggestedSlot = {
  start: string;
  end: string;
  label: string;
};

function overlaps(candidateStart: Date, candidateEnd: Date, busy: BusyWindow[]) {
  return busy.some((window) => {
    const busyStart = new Date(window.start);
    const busyEnd = new Date(window.end);
    return candidateStart < busyEnd && candidateEnd > busyStart;
  });
}

export function buildSuggestedSlots(input: {
  busy: BusyWindow[];
  deadline: string;
  count?: number;
}) {
  const slots: SuggestedSlot[] = [];
  const desiredCount = input.count ?? 3;
  const now = new Date();
  const deadline = new Date(input.deadline);
  const start = maxDate([addMinutes(now, 30), startOfDay(now)]);
  const finalDay = endOfDay(isBefore(deadline, addDays(now, 3)) ? deadline : addDays(now, 3));

  let cursor = start;

  while (slots.length < desiredCount && cursor <= finalDay) {
    const dayStart = setMinutes(setHours(startOfDay(cursor), 9), 0);
    const dayEnd = setMinutes(setHours(startOfDay(cursor), 18), 0);
    let slotStart = maxDate([cursor, dayStart]);

    while (slotStart < dayEnd && slots.length < desiredCount) {
      const slotEnd = addMinutes(slotStart, 30);
      if (slotEnd <= deadline && !overlaps(slotStart, slotEnd, input.busy)) {
        slots.push({
          start: formatISO(slotStart),
          end: formatISO(slotEnd),
          label: new Intl.DateTimeFormat("en-US", {
            weekday: "short",
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
          }).format(slotStart)
        });
      }
      slotStart = addMinutes(slotStart, 30);
    }

    cursor = addDays(startOfDay(cursor), 1);
  }

  if (!slots.length) {
    const fallbackStart = addMinutes(now, 60);
    slots.push({
      start: formatISO(fallbackStart),
      end: formatISO(addMinutes(fallbackStart, 30)),
      label: "Next available 30-minute block"
    });
  }

  return slots;
}

export async function fetchBusyWindows(input: {
  accessToken: string;
  timeMin: string;
  timeMax: string;
}) {
  const response = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.accessToken}`
    },
    body: JSON.stringify({
      timeMin: input.timeMin,
      timeMax: input.timeMax,
      timeZone: "America/Los_Angeles",
      items: [{ id: "primary" }]
    })
  });

  if (!response.ok) {
    throw new Error(`Google freeBusy failed with ${response.status}`);
  }

  const json = (await response.json()) as {
    calendars?: {
      primary?: {
        busy?: BusyWindow[];
      };
    };
  };

  return json.calendars?.primary?.busy ?? [];
}

export async function createCalendarEvent(input: {
  accessToken: string;
  title: string;
  description: string;
  slotStart: string;
  slotEnd: string;
}) {
  const response = await fetch(
    "https://www.googleapis.com/calendar/v3/calendars/primary/events",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.accessToken}`
      },
      body: JSON.stringify({
        summary: input.title,
        description: input.description,
        start: {
          dateTime: input.slotStart
        },
        end: {
          dateTime: input.slotEnd
        },
        reminders: {
          useDefault: true
        }
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Google event creation failed with ${response.status}`);
  }

  const json = (await response.json()) as {
    id?: string;
    htmlLink?: string;
  };

  return {
    id: json.id ?? crypto.randomUUID(),
    htmlLink: json.htmlLink ?? null
  };
}

export function getDemoSlots(deadline: string) {
  return buildSuggestedSlots({
    busy: [],
    deadline
  });
}

export function getCalendarDescription(action: string, output: string) {
  return `${action}\n\nAI-generated draft:\n${output}\n\nCreated by Place Labs`;
}

export function canUseRealCalendar() {
  return isGoogleConfigured();
}

export function getGoogleScopes() {
  return [
    "openid",
    "email",
    "profile",
    "https://www.googleapis.com/auth/calendar",
    "https://www.googleapis.com/auth/calendar.readonly"
  ].join(" ");
}
