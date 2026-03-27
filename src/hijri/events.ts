// ---------------------------------------------------------------------------
// Islamic Events & Holidays
//
// All dates are in Hijri calendar. Use with toHijri() to check
// if today matches any event.
// ---------------------------------------------------------------------------

import type { IslamicEvent, HijriDate } from '../types';
import { toHijri } from './converter';

const ISLAMIC_EVENTS: IslamicEvent[] = [
  // Muharram (Month 1)
  { name: 'Islamic New Year', nameArabic: 'رأس السنة الهجرية', hijriMonth: 1, hijriDay: 1, description: 'First day of the Islamic calendar year' },
  { name: 'Ashura', nameArabic: 'عاشوراء', hijriMonth: 1, hijriDay: 10, description: 'Day of fasting commemorating Moses and the Exodus' },
  { name: 'Ashura Eve', nameArabic: 'تاسوعاء', hijriMonth: 1, hijriDay: 9, description: 'Recommended to fast the day before Ashura' },

  // Safar (Month 2)

  // Rabi al-Awwal (Month 3)
  { name: 'Mawlid al-Nabi', nameArabic: 'المولد النبوي', hijriMonth: 3, hijriDay: 12, description: 'Birth of Prophet Muhammad ﷺ (Sunni date)' },
  { name: 'Mawlid al-Nabi (Shia)', nameArabic: 'المولد النبوي', hijriMonth: 3, hijriDay: 17, description: 'Birth of Prophet Muhammad ﷺ (Shia date)' },

  // Rajab (Month 7)
  { name: "Isra' wal Mi'raj", nameArabic: 'الإسراء والمعراج', hijriMonth: 7, hijriDay: 27, description: "The Night Journey and Ascension of Prophet Muhammad ﷺ" },
  { name: "First night of Rajab", nameArabic: 'ليلة أول رجب', hijriMonth: 7, hijriDay: 1, description: 'Beginning of the sacred month of Rajab' },

  // Sha'ban (Month 8)
  { name: "Laylat al-Bara'ah", nameArabic: 'ليلة البراءة', hijriMonth: 8, hijriDay: 15, description: "Night of Forgiveness — mid-Sha'ban" },

  // Ramadan (Month 9)
  { name: 'First of Ramadan', nameArabic: 'أول رمضان', hijriMonth: 9, hijriDay: 1, description: 'Beginning of the month of fasting' },
  { name: 'Laylat al-Qadr (likely)', nameArabic: 'ليلة القدر', hijriMonth: 9, hijriDay: 27, description: 'Night of Power — Quran was first revealed. Seek it in the last 10 odd nights.' },
  { name: 'Last 10 nights begin', nameArabic: 'العشر الأواخر', hijriMonth: 9, hijriDay: 21, description: 'The blessed last 10 nights of Ramadan begin' },
  { name: "I'tikaf begins", nameArabic: 'الاعتكاف', hijriMonth: 9, hijriDay: 20, description: 'Traditional start of spiritual retreat in the masjid' },

  // Shawwal (Month 10)
  { name: 'Eid al-Fitr', nameArabic: 'عيد الفطر', hijriMonth: 10, hijriDay: 1, description: 'Festival of Breaking the Fast — marks the end of Ramadan' },
  { name: 'Eid al-Fitr (Day 2)', nameArabic: 'عيد الفطر', hijriMonth: 10, hijriDay: 2, description: 'Second day of Eid al-Fitr celebrations' },
  { name: 'Eid al-Fitr (Day 3)', nameArabic: 'عيد الفطر', hijriMonth: 10, hijriDay: 3, description: 'Third day of Eid al-Fitr celebrations' },

  // Dhul Qi'dah (Month 11)

  // Dhul Hijjah (Month 12)
  { name: 'First of Dhul Hijjah', nameArabic: 'أول ذي الحجة', hijriMonth: 12, hijriDay: 1, description: 'Beginning of the blessed first 10 days of Dhul Hijjah' },
  { name: 'Day of Arafah', nameArabic: 'يوم عرفة', hijriMonth: 12, hijriDay: 9, description: 'Standing at Arafah — most virtuous day of the year for fasting' },
  { name: 'Eid al-Adha', nameArabic: 'عيد الأضحى', hijriMonth: 12, hijriDay: 10, description: 'Festival of the Sacrifice — commemorates Ibrahim\'s willingness' },
  { name: 'Eid al-Adha (Day 2)', nameArabic: 'عيد الأضحى', hijriMonth: 12, hijriDay: 11, description: 'Days of Tashreeq — continue celebrations and remembrance' },
  { name: 'Eid al-Adha (Day 3)', nameArabic: 'عيد الأضحى', hijriMonth: 12, hijriDay: 12, description: 'Days of Tashreeq — remembrance of Allah after each prayer' },
  { name: 'Last day of Tashreeq', nameArabic: 'آخر أيام التشريق', hijriMonth: 12, hijriDay: 13, description: 'Last day of the Days of Tashreeq' },
];

/** Get all Islamic events */
export function getAllEvents(): IslamicEvent[] {
  return [...ISLAMIC_EVENTS];
}

/** Get Islamic events for a specific Hijri month */
export function getEventsForMonth(hijriMonth: number): IslamicEvent[] {
  return ISLAMIC_EVENTS.filter(e => e.hijriMonth === hijriMonth);
}

/** Get Islamic event(s) for a specific Hijri date, if any */
export function getEventsForDate(hijriDate: HijriDate): IslamicEvent[] {
  return ISLAMIC_EVENTS.filter(e => e.hijriMonth === hijriDate.month && e.hijriDay === hijriDate.day);
}

/**
 * Check if today (or a given Gregorian date) is an Islamic event.
 * Returns matching events, or empty array if none.
 */
export function getTodaysEvents(date: Date = new Date()): IslamicEvent[] {
  const hijri = toHijri(date);
  return getEventsForDate(hijri);
}

/**
 * Get upcoming Islamic events within the next N days.
 *
 * @param days    - Number of days to look ahead (default 30)
 * @param fromDate - Starting date (default today)
 */
export function getUpcomingEvents(days: number = 30, fromDate: Date = new Date()): Array<{ event: IslamicEvent; gregorianDate: Date; hijriDate: HijriDate }> {
  const results: Array<{ event: IslamicEvent; gregorianDate: Date; hijriDate: HijriDate }> = [];
  const seen = new Set<string>();

  for (let i = 0; i <= days; i++) {
    const checkDate = new Date(fromDate.getTime() + i * 86400000);
    const hijri = toHijri(checkDate);
    const events = getEventsForDate(hijri);

    for (const event of events) {
      const key = `${event.name}-${hijri.year}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({ event, gregorianDate: checkDate, hijriDate: hijri });
      }
    }
  }

  return results;
}

/** Recommended fasting days for a Hijri month */
export function getRecommendedFastingDays(hijriDate: HijriDate): { day: number; reason: string }[] {
  const days: { day: number; reason: string }[] = [];

  // Ayyam al-Beed (White Days): 13th, 14th, 15th of every Hijri month
  days.push({ day: 13, reason: 'Ayyam al-Beed (White Days)' });
  days.push({ day: 14, reason: 'Ayyam al-Beed (White Days)' });
  days.push({ day: 15, reason: 'Ayyam al-Beed (White Days)' });

  // Month-specific
  if (hijriDate.month === 1) {
    days.push({ day: 9, reason: "Tasu'a (day before Ashura)" });
    days.push({ day: 10, reason: 'Ashura' });
    days.push({ day: 11, reason: 'Day after Ashura (recommended to fast with Ashura)' });
  }

  if (hijriDate.month === 12) {
    days.push({ day: 1, reason: 'First 9 days of Dhul Hijjah — highly recommended' });
    days.push({ day: 2, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 3, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 4, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 5, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 6, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 7, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 8, reason: 'First 9 days of Dhul Hijjah' });
    days.push({ day: 9, reason: 'Day of Arafah — fasting expiates sins of two years' });
  }

  // Sha'ban fasting
  if (hijriDate.month === 8) {
    for (let d = 1; d <= 15; d++) {
      days.push({ day: d, reason: "Fasting in first half of Sha'ban (Sunnah)" });
    }
  }

  return days.sort((a, b) => a.day - b.day);
}
