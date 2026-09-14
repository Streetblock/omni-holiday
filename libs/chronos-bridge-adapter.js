import { hebrewToGregorian, isHebrewLeapYear, islamicToGregorian, persianToGregorian, convert } from './chronos-bridge/src/index.js';

function addDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function getNthWeekdayOfMonth(year, month, weekday, n) {
  const firstDayOfMonth = new Date(Date.UTC(year, month, 1));
  const currentWeekday = firstDayOfMonth.getUTCDay();
  let daysToAdd = (weekday - currentWeekday + 7) % 7;
  daysToAdd += (n - 1) * 7;
  return addDays(firstDayOfMonth, daysToAdd);
}

function getWesternEaster(year) {
  const a = year % 19;
  const b = year % 4;
  const c = year % 7;
  const k = Math.floor(year / 100);
  const p = Math.floor((13 + 8 * k) / 25);
  const q = Math.floor(k / 4);
  const M = (15 - p + k - q) % 30;
  const N = (4 + k - q) % 7;
  const d = (19 * a + M) % 30;
  const e = (2 * b + 4 * c + 6 * d + N) % 7;
  let day = 22 + d + e;
  if ((d === 29 && e === 6) || (d === 28 && e === 6 && a > 10)) day -= 7;
  return day > 31 ? new Date(Date.UTC(year, 3, day - 31)) : new Date(Date.UTC(year, 2, day));
}

function getOrthodoxEaster(year) {
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const dayOfMonth = d + e + 114;
  const month = Math.floor(dayOfMonth / 31);
  const day = (dayOfMonth % 31) + 1;
  const parts = convert('julian', 'gregorian', { year, month, day });
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

function findIslamicDatesInGregorianYear(gYear, iMonth, iDay) {
  const first = convert('gregorian', 'islamic', { year: gYear, month: 1, day: 1 }).year;
  const last = convert('gregorian', 'islamic', { year: gYear, month: 12, day: 31 }).year;
  const dates = [];
  for (let year = first; year <= last; year++) {
    const parts = islamicToGregorian({ year, month: iMonth, day: iDay });
    if (parts.year === gYear) dates.push(new Date(Date.UTC(parts.year, parts.month - 1, parts.day)));
  }
  return dates;
}

// Keep the existing singular API for callers that intentionally want the first date.
function findIslamicDateInGregorianYear(...args) {
  return findIslamicDatesInGregorianYear(...args)[0] || null;
}

function findPersianDateInGregorianYear(gYear, pMonth, pDay) {
  const pYearBase = gYear - 621;
  for (let y = pYearBase - 1; y <= pYearBase + 1; y++) {
    const parts = persianToGregorian({ year: y, month: pMonth, day: pDay });
    if (parts.year === gYear) {
      return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
    }
  }
  return null;
}

window.ChronosBridge = {
  Utils: {
    addDays,
    getNthWeekdayOfMonth,
    getWesternEaster,
    getOrthodoxEaster
  },
  Hebrew: {
    isLeapYear: isHebrewLeapYear,
    convertToGregorian(hYear, hMonth, hDay) {
      const parts = hebrewToGregorian({ year: hYear, month: hMonth, day: hDay });
      return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
    }
  },
  Islamic: {
    convertToGregorian(iYear, iMonth, iDay) {
      const parts = islamicToGregorian({ year: iYear, month: iMonth, day: iDay });
      return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
    },
    findDateInGregorianYear: findIslamicDateInGregorianYear,
    findDatesInGregorianYear: findIslamicDatesInGregorianYear
  },
  Persian: {
    convertToGregorian(pYear, pMonth, pDay) {
      const parts = persianToGregorian({ year: pYear, month: pMonth, day: pDay });
      return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
    },
    findDateInGregorianYear: findPersianDateInGregorianYear
  }
};
