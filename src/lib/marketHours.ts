/** Exchange session helpers. Holidays are not modeled yet. */

function localParts(now: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const hour = Number(get("hour")) % 24;
  return { weekday: get("weekday"), minutes: hour * 60 + Number(get("minute")), seconds: Number(get("second")), time: `${String(hour).padStart(2, "0")}:${get("minute")}:${get("second")}` };
}

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

export type SessionState = { open: boolean; localTime: string; label: string; countdown: string };

export function sessionState(now: Date, timeZone: string, open: string, close: string): SessionState {
  const { weekday, minutes, seconds, time } = localParts(now, timeZone);
  const weekend = weekday === "Sat" || weekday === "Sun";
  const o = toMin(open);
  const c = toMin(close);
  const isOpen = !weekend && minutes >= o && minutes < c;
  let until: number;
  let label: string;
  if (isOpen) {
    until = c - minutes;
    label = "Closes in";
  } else {
    // Next open: later today, or next weekday.
    let days = 0;
    if (weekend || minutes >= c) {
      const order = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      let idx = order.indexOf(weekday);
      do {
        idx = (idx + 1) % 7;
        days++;
      } while (idx === 0 || idx === 6);
    }
    until = days * 1440 + o - minutes;
    label = "Opens in";
  }
  const totalSec = Math.max(0, until * 60 - seconds);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return { open: isOpen, localTime: time, label, countdown: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` };
}

export function nyseState(now: Date) {
  return sessionState(now, "America/New_York", "09:30", "16:00");
}
