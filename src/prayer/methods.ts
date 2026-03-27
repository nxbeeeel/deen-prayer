// ---------------------------------------------------------------------------
// Calculation Methods — 22+ international Islamic authorities
//
// Each method defines Fajr angle, Isha angle/interval, and per-prayer
// minute adjustments specific to that authority.
//
// Sources:
//   - AlAdhan API calculation methods documentation
//   - Official fatwa bodies and astronomical committees
//   - adhan-js METHODS.md
//   - PrayTimes.org calculation reference
// ---------------------------------------------------------------------------

import type { CalculationParameters, CalculationMethodName, PrayerAdjustments } from '../types';

const ZERO_ADJ: Required<PrayerAdjustments> = { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, sunset: 0, maghrib: 0, isha: 0 };

function createParams(
  method: CalculationMethodName,
  fajrAngle: number,
  ishaAngle: number,
  ishaInterval: number = 0,
  maghribAngle: number = 0,
  methodAdjustments: Partial<PrayerAdjustments> = {},
  rounding: 'nearest' | 'up' | 'none' = 'nearest'
): CalculationParameters {
  return {
    method,
    fajrAngle,
    ishaAngle,
    ishaInterval,
    maghribAngle,
    madhab: 'shafi',
    highLatitudeRule: 'middle-of-the-night',
    polarCircleResolution: 'unresolved',
    rounding,
    shafaq: 'general',
    adjustments: { ...ZERO_ADJ },
    methodAdjustments: { ...ZERO_ADJ, ...methodAdjustments },
  };
}

/**
 * Get default calculation parameters for a given method.
 * Returns a fresh copy each time so callers can safely mutate.
 */
export function getMethodParameters(method: CalculationMethodName): CalculationParameters {
  switch (method) {

    // -----------------------------------------------------------------------
    // Original well-established methods
    // -----------------------------------------------------------------------

    case 'MuslimWorldLeague':
      // Muslim World League — Fajr 18°, Isha 17°
      return createParams('MuslimWorldLeague', 18, 17, 0, 0, { dhuhr: 1 });

    case 'Egyptian':
      // Egyptian General Authority of Survey — Fajr 19.5°, Isha 17.5°
      return createParams('Egyptian', 19.5, 17.5, 0, 0, { dhuhr: 1 });

    case 'Karachi':
      // University of Islamic Sciences, Karachi — Fajr 18°, Isha 18°
      return createParams('Karachi', 18, 18, 0, 0, { dhuhr: 1 });

    case 'UmmAlQura':
      // Umm al-Qura University, Makkah — Fajr 18.5°, Isha 90 min after Maghrib
      return createParams('UmmAlQura', 18.5, 0, 90);

    case 'UmmAlQuraRamadan':
      // Same as UmmAlQura but Isha 120 min after Maghrib during Ramadan
      return createParams('UmmAlQuraRamadan', 18.5, 0, 120);

    case 'Dubai':
      // Dubai — Fajr 18.2°, Isha 18.2° with specific adjustments
      return createParams('Dubai', 18.2, 18.2, 0, 0, { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 });

    case 'MoonsightingCommittee':
      // Moonsighting Committee Worldwide — Fajr 18°, Isha 18° with seasonal adjustments
      return createParams('MoonsightingCommittee', 18, 18, 0, 0, { dhuhr: 5, maghrib: 3 });

    case 'NorthAmerica':
      // ISNA (Islamic Society of North America) — Fajr 15°, Isha 15°
      return createParams('NorthAmerica', 15, 15, 0, 0, { dhuhr: 1 });

    case 'Kuwait':
      // Kuwait — Fajr 18°, Isha 17.5°
      return createParams('Kuwait', 18, 17.5);

    case 'Qatar':
      // Qatar — Fajr 18°, Isha 90 min after Maghrib
      return createParams('Qatar', 18, 0, 90);

    case 'Singapore':
      // MUIS Singapore — Fajr 20°, Isha 18°, round up
      return createParams('Singapore', 20, 18, 0, 0, { dhuhr: 1 }, 'up');

    case 'Tehran':
      // Institute of Geophysics, University of Tehran — Fajr 17.7°, Isha 14°, Maghrib 4.5°
      return createParams('Tehran', 17.7, 14, 0, 4.5);

    case 'Turkey':
      // Diyanet (Turkish Presidency of Religious Affairs) — Fajr 18°, Isha 17°
      return createParams('Turkey', 18, 17, 0, 0, { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 });

    // -----------------------------------------------------------------------
    // Additional regional methods (not in adhan-js)
    // -----------------------------------------------------------------------

    case 'JAKIM':
      // JAKIM Malaysia — Fajr 20°, Isha 18°
      return createParams('JAKIM', 20, 18, 0, 0, { dhuhr: 1 });

    case 'Kementerian':
      // Kementerian Agama Indonesia — Fajr 20°, Isha 18°
      return createParams('Kementerian', 20, 18, 0, 0, { dhuhr: 1 });

    case 'UOIF':
      // Union des Organisations Islamiques de France — Fajr 12°, Isha 12°
      return createParams('UOIF', 12, 12);

    case 'France15':
      // France 15° — commonly used in French mosques
      return createParams('France15', 15, 15);

    case 'France18':
      // France 18° — stricter interpretation
      return createParams('France18', 18, 18);

    case 'Algeria':
      // Algerian Ministry of Religious Affairs — Fajr 18°, Isha 17°
      return createParams('Algeria', 18, 17, 0, 0, { dhuhr: 1 });

    case 'Tunisia':
      // Tunisian Ministry of Religious Affairs — Fajr 18°, Isha 18°
      return createParams('Tunisia', 18, 18, 0, 0, { dhuhr: 1 });

    case 'Morocco':
      // Moroccan Ministry of Habous — Fajr 19°, Isha 17° with specific adjustments
      // Morocco has unique sunrise/sunset adjustments based on their observatory data
      return createParams('Morocco', 19, 17, 0, 0, { sunrise: -3, dhuhr: 5, maghrib: 5 });

    case 'Russia':
      // Spiritual Administration of Muslims of Russia — Fajr 16°, Isha 15°
      return createParams('Russia', 16, 15);

    case 'Gulf':
      // Gulf Region — Fajr 19.5°, Isha 90 min after Maghrib
      return createParams('Gulf', 19.5, 0, 90);

    case 'Jordan':
      // Jordan Ministry of Awqaf — Fajr 18°, Isha 18°
      return createParams('Jordan', 18, 18, 0, 0, { dhuhr: 1 });

    case 'Oman':
      // Oman Ministry of Awqaf — Fajr 18°, Isha 90 min after Maghrib
      return createParams('Oman', 18, 0, 90);

    case 'UAE':
      // UAE General Authority of Islamic Affairs — Fajr 18.5°, Isha 90 min
      return createParams('UAE', 18.5, 0, 90);

    case 'ShiaIthnaAshari':
      // Shia Ithna-Ashari, Leva Institute, Qum — Fajr 16°, Isha 14°, Maghrib 4°
      return createParams('ShiaIthnaAshari', 16, 14, 0, 4);

    case 'Custom':
      // Custom — user must set angles manually
      return createParams('Custom', 0, 0);

    default:
      return createParams('MuslimWorldLeague', 18, 17, 0, 0, { dhuhr: 1 });
  }
}

/** Night portions for high latitude Fajr/Isha bounds */
export function nightPortions(params: CalculationParameters): { fajr: number; isha: number } {
  switch (params.highLatitudeRule) {
    case 'middle-of-the-night':
      return { fajr: 1 / 2, isha: 1 / 2 };
    case 'seventh-of-the-night':
      return { fajr: 1 / 7, isha: 1 / 7 };
    case 'twilight-angle':
      return { fajr: params.fajrAngle / 60, isha: params.ishaAngle / 60 };
    default:
      return { fajr: 1 / 2, isha: 1 / 2 };
  }
}

/** Asr shadow length multiplier: 1 for Shafi/Maliki/Hanbali, 2 for Hanafi */
export function shadowLength(madhab: 'shafi' | 'hanafi'): number {
  return madhab === 'hanafi' ? 2 : 1;
}

/** Human-readable method info */
export interface MethodInfo {
  name: CalculationMethodName;
  label: string;
  region: string;
  fajrAngle: number;
  ishaAngle: number;
  ishaInterval: number;
}

/** Get a list of all supported methods with metadata */
export function listMethods(): MethodInfo[] {
  return [
    { name: 'MuslimWorldLeague', label: 'Muslim World League', region: 'Global', fajrAngle: 18, ishaAngle: 17, ishaInterval: 0 },
    { name: 'Egyptian', label: 'Egyptian General Authority of Survey', region: 'Egypt, Africa', fajrAngle: 19.5, ishaAngle: 17.5, ishaInterval: 0 },
    { name: 'Karachi', label: 'University of Islamic Sciences, Karachi', region: 'Pakistan, South Asia', fajrAngle: 18, ishaAngle: 18, ishaInterval: 0 },
    { name: 'UmmAlQura', label: 'Umm al-Qura University, Makkah', region: 'Saudi Arabia', fajrAngle: 18.5, ishaAngle: 0, ishaInterval: 90 },
    { name: 'UmmAlQuraRamadan', label: 'Umm al-Qura (Ramadan)', region: 'Saudi Arabia', fajrAngle: 18.5, ishaAngle: 0, ishaInterval: 120 },
    { name: 'Dubai', label: 'Dubai', region: 'UAE (Dubai)', fajrAngle: 18.2, ishaAngle: 18.2, ishaInterval: 0 },
    { name: 'MoonsightingCommittee', label: 'Moonsighting Committee Worldwide', region: 'Global', fajrAngle: 18, ishaAngle: 18, ishaInterval: 0 },
    { name: 'NorthAmerica', label: 'ISNA (North America)', region: 'North America', fajrAngle: 15, ishaAngle: 15, ishaInterval: 0 },
    { name: 'Kuwait', label: 'Kuwait', region: 'Kuwait', fajrAngle: 18, ishaAngle: 17.5, ishaInterval: 0 },
    { name: 'Qatar', label: 'Qatar', region: 'Qatar', fajrAngle: 18, ishaAngle: 0, ishaInterval: 90 },
    { name: 'Singapore', label: 'MUIS Singapore', region: 'Singapore, SE Asia', fajrAngle: 20, ishaAngle: 18, ishaInterval: 0 },
    { name: 'Tehran', label: 'University of Tehran', region: 'Iran', fajrAngle: 17.7, ishaAngle: 14, ishaInterval: 0 },
    { name: 'Turkey', label: 'Diyanet (Turkey)', region: 'Turkey', fajrAngle: 18, ishaAngle: 17, ishaInterval: 0 },
    { name: 'JAKIM', label: 'JAKIM Malaysia', region: 'Malaysia', fajrAngle: 20, ishaAngle: 18, ishaInterval: 0 },
    { name: 'Kementerian', label: 'Kementerian Agama', region: 'Indonesia', fajrAngle: 20, ishaAngle: 18, ishaInterval: 0 },
    { name: 'UOIF', label: 'UOIF France', region: 'France', fajrAngle: 12, ishaAngle: 12, ishaInterval: 0 },
    { name: 'France15', label: 'France 15\u00b0', region: 'France', fajrAngle: 15, ishaAngle: 15, ishaInterval: 0 },
    { name: 'France18', label: 'France 18\u00b0', region: 'France', fajrAngle: 18, ishaAngle: 18, ishaInterval: 0 },
    { name: 'Algeria', label: 'Algeria', region: 'Algeria', fajrAngle: 18, ishaAngle: 17, ishaInterval: 0 },
    { name: 'Tunisia', label: 'Tunisia', region: 'Tunisia', fajrAngle: 18, ishaAngle: 18, ishaInterval: 0 },
    { name: 'Morocco', label: 'Morocco', region: 'Morocco', fajrAngle: 19, ishaAngle: 17, ishaInterval: 0 },
    { name: 'Russia', label: 'Russia', region: 'Russia', fajrAngle: 16, ishaAngle: 15, ishaInterval: 0 },
    { name: 'Gulf', label: 'Gulf Region', region: 'GCC', fajrAngle: 19.5, ishaAngle: 0, ishaInterval: 90 },
    { name: 'Jordan', label: 'Jordan', region: 'Jordan', fajrAngle: 18, ishaAngle: 18, ishaInterval: 0 },
    { name: 'Oman', label: 'Oman', region: 'Oman', fajrAngle: 18, ishaAngle: 0, ishaInterval: 90 },
    { name: 'UAE', label: 'UAE', region: 'UAE', fajrAngle: 18.5, ishaAngle: 0, ishaInterval: 90 },
    { name: 'ShiaIthnaAshari', label: 'Shia Ithna-Ashari (Qum)', region: 'Iran, Iraq, Global Shia', fajrAngle: 16, ishaAngle: 14, ishaInterval: 0 },
  ];
}
