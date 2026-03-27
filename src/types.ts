// ---------------------------------------------------------------------------
// deen-prayer — Core Types
// ---------------------------------------------------------------------------

/** Geographic coordinates with optional elevation */
export interface Coordinates {
  latitude: number;
  longitude: number;
  /** Elevation above sea level in meters. Affects sunrise/sunset accuracy. */
  elevation?: number;
}

/** Prayer name identifiers */
export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'sunset' | 'maghrib' | 'isha';

/** Individual prayer time result */
export interface PrayerTime {
  name: PrayerName;
  time: Date;
}

/** All prayer times for a single day */
export interface PrayerTimesResult {
  date: Date;
  coordinates: Coordinates;
  method: CalculationMethodName;

  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  sunset: Date;
  maghrib: Date;
  isha: Date;

  /** Get the current prayer based on a given time (defaults to now) */
  currentPrayer(date?: Date): PrayerName | 'none';

  /** Get the next prayer based on a given time (defaults to now) */
  nextPrayer(date?: Date): PrayerName | 'none';

  /** Get the time for a specific prayer */
  timeForPrayer(prayer: PrayerName): Date;
}

/** Madhab for Asr calculation */
export type Madhab = 'shafi' | 'hanafi';

/** High latitude rule for Fajr/Isha at extreme latitudes */
export type HighLatitudeRule = 'middle-of-the-night' | 'seventh-of-the-night' | 'twilight-angle';

/** Polar circle resolution strategy */
export type PolarCircleResolution = 'unresolved' | 'closest-day' | 'closest-city';

/** How to round calculated minutes */
export type Rounding = 'nearest' | 'up' | 'none';

/** Shafaq type for MoonsightingCommittee Isha */
export type Shafaq = 'general' | 'ahmer' | 'abyad';

/**
 * All supported calculation methods.
 * Covers 22+ international authorities — the most comprehensive set available.
 */
export type CalculationMethodName =
  // Original adhan-js methods (12)
  | 'MuslimWorldLeague'
  | 'Egyptian'
  | 'Karachi'
  | 'UmmAlQura'
  | 'Dubai'
  | 'MoonsightingCommittee'
  | 'NorthAmerica'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Tehran'
  | 'Turkey'
  // Additional methods (12+)
  | 'JAKIM'            // Malaysia (Jabatan Kemajuan Islam Malaysia)
  | 'Kementerian'      // Indonesia (Kementerian Agama)
  | 'UOIF'             // France (Union des Organisations Islamiques de France)
  | 'France15'         // France — 15 degree angle
  | 'France18'         // France — 18 degree angle
  | 'Algeria'          // Algerian Ministry of Religious Affairs
  | 'Tunisia'          // Tunisian Ministry of Religious Affairs
  | 'Morocco'          // Moroccan Ministry of Habous and Islamic Affairs
  | 'Russia'           // Spiritual Administration of Muslims of Russia
  | 'Gulf'             // Gulf region (19.5° Fajr, 90min Isha)
  | 'Jordan'           // Jordan Ministry of Awqaf
  | 'Oman'             // Oman Ministry of Awqaf
  | 'UAE'              // UAE General Authority of Islamic Affairs
  | 'UmmAlQuraRamadan'  // Umm Al-Qura with Ramadan Isha (120min)
  | 'ShiaIthnaAshari'  // Shia Ithna-Ashari (Leva Institute, Qum)
  | 'Custom';          // User-defined angles

/** Minute adjustments per prayer */
export interface PrayerAdjustments {
  fajr?: number;
  sunrise?: number;
  dhuhr?: number;
  asr?: number;
  sunset?: number;
  maghrib?: number;
  isha?: number;
}

/** Full calculation parameters */
export interface CalculationParameters {
  method: CalculationMethodName;
  fajrAngle: number;
  ishaAngle: number;
  ishaInterval: number;      // minutes after maghrib (0 = use angle)
  maghribAngle: number;      // 0 = sunset

  madhab: Madhab;
  highLatitudeRule: HighLatitudeRule;
  polarCircleResolution: PolarCircleResolution;
  rounding: Rounding;
  shafaq: Shafaq;

  /** User minute adjustments added on top of method defaults */
  adjustments: Required<PrayerAdjustments>;
  /** Method-specific minute adjustments (set automatically) */
  methodAdjustments: Required<PrayerAdjustments>;
}

// ---------------------------------------------------------------------------
// Hijri Types
// ---------------------------------------------------------------------------

export interface HijriDate {
  year: number;
  month: number;
  day: number;
  monthName: string;
  monthNameArabic: string;
}

export interface IslamicEvent {
  name: string;
  nameArabic: string;
  hijriMonth: number;
  hijriDay: number;
  description: string;
}

// ---------------------------------------------------------------------------
// Extended time types
// ---------------------------------------------------------------------------

/** Sunnah times (night portions) */
export interface SunnahTimes {
  middleOfTheNight: Date;
  lastThirdOfTheNight: Date;
  tahajjudStart: Date;
}

/** Makruh (forbidden/disliked) prayer periods */
export interface MakruhTimes {
  afterFajr: { start: Date; end: Date };
  sunrise: { start: Date; end: Date };
  zenith: { start: Date; end: Date };
  afterAsr: { start: Date; end: Date };
  sunset: { start: Date; end: Date };
}

/** Duha/Ishraq prayer window */
export interface DuhaTimes {
  ishraqStart: Date;   // ~15-20 min after sunrise
  duhaEnd: Date;       // ~10-15 min before Dhuhr
}

/** Fasting times */
export interface FastingTimes {
  imsak: Date;   // Fajr minus 10 minutes (precautionary stop eating)
  iftar: Date;   // Maghrib time
}

/** Jumu'ah information */
export interface JumuahInfo {
  isFriday: boolean;
  label: string;
  labelArabic: string;
}
