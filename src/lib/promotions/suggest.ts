import type { ThemeId } from "./themes";

// Suggested campaign dates for each theme, so a new campaign starts pre-filled.
// Easter and Eid move every year: they default to the next 7 days and the admin sets the dates.

function lastFridayOfNovember(year: number) {
  const d = new Date(year, 10, 30, 0, 0, 0);
  while (d.getDay() !== 5) d.setDate(d.getDate() - 1);
  return d;
}

function at(year: number, month: number, day: number, hour = 0) {
  return new Date(year, month, day, hour, 0, 0);
}

/** Next occurrence (this year if it hasn't ended yet, otherwise next year). */
export function suggestedDates(theme: ThemeId, now = new Date()): { start: Date; end: Date } {
  const y = now.getFullYear();
  const pick = (make: (year: number) => { start: Date; end: Date }) => {
    const thisYear = make(y);
    return thisYear.end > now ? thisYear : make(y + 1);
  };
  switch (theme) {
    case "black-friday":
      return pick((yr) => {
        const fri = lastFridayOfNovember(yr);
        const end = new Date(fri);
        end.setDate(fri.getDate() + 4); // through Cyber Monday, ending Tuesday 00:00
        return { start: fri, end };
      });
    case "christmas":
      return pick((yr) => ({ start: at(yr, 11, 1), end: at(yr, 11, 27) }));
    case "new-year":
      return pick((yr) => ({ start: at(yr, 11, 31), end: at(yr + 1, 0, 3) }));
    case "valentines":
      return pick((yr) => ({ start: at(yr, 1, 7), end: at(yr, 1, 15) }));
    case "independence":
      return pick((yr) => ({ start: at(yr, 2, 1), end: at(yr, 2, 7) }));
    default: {
      const start = new Date(now);
      start.setMinutes(0, 0, 0);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      return { start, end };
    }
  }
}
