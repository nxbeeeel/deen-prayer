# deen-prayer

The most comprehensive open-source Islamic prayer time library. Zero dependencies. TypeScript-first.

## Features

- **22+ calculation methods** — the most of any library (MWL, Egyptian, UmmAlQura, JAKIM, Turkey, Morocco, UOIF, and more)
- **Elevation correction** — accounts for altitude (adhan-js doesn't)
- **Hijri calendar** — Gregorian ↔ Hijri conversion using Umm al-Qura (via Intl API) with arithmetic fallback
- **Islamic events** — Eid, Ramadan, Ashura, Laylat al-Qadr, Day of Arafah, and more
- **Qibla direction** — bearing + distance to Kaaba with compass helpers
- **Compass utilities** — magnetic↔true heading conversion, magnetometer interference detection, tilt-compensated heading (Freescale AN4248 / cross-product rotation-matrix). Wire your magnetometer straight into a Qibla UI.
- **Makruh times** — forbidden prayer periods (sunrise, zenith, sunset)
- **Duha/Ishraq** — forenoon prayer window
- **Sunnah times** — middle of night, last third, tahajjud
- **Fasting times** — Imsak + Iftar with duration
- **Jumu'ah detection** — Friday-aware Dhuhr labeling
- **Formatting utilities** — prayer time, countdown, Hijri date formatting

## Install

```bash
npm install deen-prayer
```

## Quick Start

```ts
import { calculatePrayerTimes, toHijri, qiblaDirection } from 'deen-prayer';

// Prayer times with elevation correction
const times = calculatePrayerTimes(
  { latitude: 21.4225, longitude: 39.8262, elevation: 277 },
  new Date(),
  { method: 'UmmAlQura' }
);

console.log(times.fajr);           // Date
console.log(times.dhuhr);          // Date
console.log(times.nextPrayer());   // 'asr'
console.log(times.currentPrayer()); // 'dhuhr'

// Hijri date
const hijri = toHijri(new Date());
console.log(`${hijri.day} ${hijri.monthName} ${hijri.year}`);

// Qibla from New York
const bearing = qiblaDirection({ latitude: 40.7128, longitude: -74.0060 });
console.log(`Qibla: ${bearing.toFixed(1)}°`); // ~58.5°
```

## Building a Compass UI

The Qibla bearing is in **true-north** degrees, but every mobile
magnetometer reports **magnetic-north**. Without correction your compass
arrow will be off by 2–17° depending on region. Wire it up like this:

```ts
import {
  qiblaDirection,
  tiltCompensatedHeading,
  magneticToTrue,
  classifyFieldMagnitude,
  magneticFieldMagnitude,
  angleDelta,
} from 'deen-prayer';

// Each sensor frame from your runtime (expo-sensors, Web Generic Sensor
// API, Core Motion, Android SensorManager — anything that gives you raw
// x/y/z samples).
function onSensorFrame(accel, mag, declination /* from NOAA / WMM */) {
  // 1. Sanity-check the magnetometer.
  const fieldStatus = classifyFieldMagnitude(magneticFieldMagnitude(mag));
  if (fieldStatus !== 'ok') {
    // Show a "move away from metal / calibrate" hint.
    return;
  }

  // 2. Tilt-compensated heading (degrees from magnetic north).
  const magneticHeading = tiltCompensatedHeading(accel, mag);

  // 3. Convert to true north.
  const trueHeading = magneticToTrue(magneticHeading, declination);

  // 4. Compute the arrow direction.
  const qibla = qiblaDirection(userCoords);
  const arrowOffset = angleDelta(trueHeading, qibla); // signed, shortest

  // Rotate your Qibla arrow by `arrowOffset` degrees.
}
```

See [`ROADMAP.md`](ROADMAP.md#1-magnetic-declination-submodule-deen-prayerdeclination)
for the upcoming `deen-prayer/declination` submodule that will provide the
WMM 2025 declination data so you don't need a separate dependency.

## Calculation Methods

| Method | Region | Fajr | Isha |
|--------|--------|------|------|
| `MuslimWorldLeague` | Global | 18° | 17° |
| `Egyptian` | Egypt, Africa | 19.5° | 17.5° |
| `Karachi` | Pakistan, South Asia | 18° | 18° |
| `UmmAlQura` | Saudi Arabia | 18.5° | 90 min |
| `UmmAlQuraRamadan` | Saudi Arabia (Ramadan) | 18.5° | 120 min |
| `Dubai` | UAE (Dubai) | 18.2° | 18.2° |
| `MoonsightingCommittee` | Global | 18° | 18° (seasonal) |
| `NorthAmerica` | North America (ISNA) | 15° | 15° |
| `Kuwait` | Kuwait | 18° | 17.5° |
| `Qatar` | Qatar | 18° | 90 min |
| `Singapore` | Singapore, SE Asia | 20° | 18° |
| `Tehran` | Iran | 17.7° | 14° |
| `Turkey` | Turkey (Diyanet) | 18° | 17° |
| `JAKIM` | Malaysia | 20° | 18° |
| `Kementerian` | Indonesia | 20° | 18° |
| `UOIF` | France | 12° | 12° |
| `France15` | France | 15° | 15° |
| `France18` | France | 18° | 18° |
| `Algeria` | Algeria | 18° | 17° |
| `Tunisia` | Tunisia | 18° | 18° |
| `Morocco` | Morocco | 19° | 17° |
| `Russia` | Russia | 16° | 15° |
| `Gulf` | GCC | 19.5° | 90 min |
| `Jordan` | Jordan | 18° | 18° |
| `Oman` | Oman | 18° | 90 min |
| `UAE` | UAE | 18.5° | 90 min |
| `ShiaIthnaAshari` | Shia (Qum) | 16° | 14° |
| `Custom` | User-defined | — | — |

## API Reference

### Prayer Times

```ts
calculatePrayerTimes(coords, date, options?)
```

Options:
- `method` — Calculation method (default: `'MuslimWorldLeague'`)
- `madhab` — `'shafi'` or `'hanafi'` (affects Asr)
- `highLatitudeRule` — `'middle-of-the-night'` | `'seventh-of-the-night'` | `'twilight-angle'`
- `adjustments` — `{ fajr?: number, dhuhr?: number, ... }` (minutes)
- `rounding` — `'nearest'` | `'up'` | `'none'`

### Extended Times

```ts
import {
  calculateSunnahTimes,   // middle of night, last third, tahajjud
  calculateMakruhTimes,   // forbidden prayer periods
  calculateDuhaTimes,     // Ishraq/Duha window
  calculateFastingTimes,  // Imsak + Iftar
  getJumuahInfo,          // Friday detection
} from 'deen-prayer';
```

### Hijri Calendar

```ts
import { toHijri, toGregorian, getTodaysEvents, getUpcomingEvents } from 'deen-prayer';

const hijri = toHijri(new Date());          // { year, month, day, monthName, ... }
const greg = toGregorian(1446, 9, 1);       // Date (first of Ramadan 1446)
const events = getTodaysEvents();           // IslamicEvent[]
const upcoming = getUpcomingEvents(30);     // next 30 days of events
```

### Qibla

```ts
import { qiblaDirection, distanceToKaaba, isAlignedWithQibla } from 'deen-prayer';

const bearing = qiblaDirection({ latitude: 40.7, longitude: -74.0 });
const distKm = distanceToKaaba({ latitude: 40.7, longitude: -74.0 });
const aligned = isAlignedWithQibla(compassHeading, bearing, 5); // ±5° tolerance
```

## Elevation Correction

Unlike adhan-js, deen-prayer supports elevation-based sunrise/sunset correction:

```ts
// Sea level — standard calculation
calculatePrayerTimes({ latitude: 21.42, longitude: 39.82 }, date, { method: 'UmmAlQura' });

// Elevated — sunrise earlier, sunset later (more accurate for mountain cities)
calculatePrayerTimes({ latitude: 21.42, longitude: 39.82, elevation: 277 }, date, { method: 'UmmAlQura' });
```

Formula: Solar altitude adjusted by `-2.076 × √(elevation_meters) / 60` degrees.

Critical for cities like Sana'a (2250m), Bogota (2640m), La Paz (3640m), and Makkah (277m).

## Accuracy

- Solar position: Jean Meeus "Astronomical Algorithms" — arc-second accuracy
- Prayer times: within ±1 minute of official timetables for standard latitudes
- Qibla: within 0.01° of great-circle bearing
- Hijri: Umm al-Qura via `Intl.DateTimeFormat` (most accurate available)

## Compared to adhan-js

| Feature | adhan-js | deen-prayer |
|---------|----------|-------------|
| Calculation methods | 12 | **27** |
| Elevation correction | No | **Yes** |
| Hijri calendar | No | **Yes** |
| Islamic events | No | **Yes** |
| Makruh times | No | **Yes** |
| Duha/Ishraq | No | **Yes** |
| Fasting times | No | **Yes** |
| Jumu'ah detection | No | **Yes** |
| Qibla direction | Yes | **Yes** |
| Sunnah times | Yes | **Yes** |
| TypeScript | Partial | **Full** |
| Dependencies | 0 | **0** |

## License

MIT

## Contributing

PRs welcome. Please add tests for new features.

Built with ❤️ by [deen.in](https://deen.in)
