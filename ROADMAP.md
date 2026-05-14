# Roadmap

This library aims to be the single dependency an Islamic-app developer needs
for everything that comes out of the prayer-times / Qibla / Hijri family of
problems. The goal isn't "more features" — it's **fewer things you have to
re-derive yourself**.

Priorities are based on what real apps actually need vs. what existing
libraries leave on the floor. If you're using `deen-prayer` and hitting a
gap, open an issue — that's how this list gets reordered.

---

## Shipped

- Prayer time calculation, 27 methods, elevation-aware
- Hijri ↔ Gregorian conversion (Umm al-Qura via Intl, arithmetic fallback)
- Islamic events: Eid, Ramadan, Ashura, Laylat al-Qadr, Day of Arafah
- Qibla bearing + distance + cardinal direction + alignment check
- Makruh, Duha, Sunnah, Fasting, Jumu'ah times
- **Compass utilities (new):** magnetic↔true heading conversion, field-
  magnitude interference detection, tilt-compensated heading (AN4248 /
  cross-product rotation-matrix), angular-delta helper

---

## Short-term — high-leverage gaps

### 1. Magnetic declination submodule (`deen-prayer/declination`)

The Qibla bearing returned by `qiblaDirection()` is in **true-north**
degrees, but every mobile magnetometer reports **magnetic-north**. Without
the local declination correction, a compass-driven Qibla feature is off by
2–17° depending on region. We ship the `magneticToTrue()` helper, but the
caller still has to source declination from somewhere.

The plan: bundle the NOAA **World Magnetic Model 2025** as an optional
submodule. Tree-shaken out for callers who only need server-side prayer
times, opt-in for callers building a compass UI.

```ts
import { wmm } from 'deen-prayer/declination';

const decl = wmm.declination({ latitude: 9.93, longitude: 76.27 });
// → ~ -1.5° in Kerala
```

WMM coefficients are ~80 KB; we'll publish them as a separate entry point
so it doesn't bloat the core bundle.

**Status:** designed, not started.

### 2. Quran metadata constants

The 14 universally-agreed Sunni sajdah positions, the 114-surah metadata
table (name, Meccan/Medinan, ayah count, revelation order, juz spans),
and the juz / hizb / rub-al-hizb / manzil boundary tables.

Pure constant data, tiny, used by every Quran-aware app and currently
re-derived by every dev.

```ts
import {
  SAJDAH_POSITIONS,
  SURAH_META,
  JUZ_BOUNDARIES,
} from 'deen-prayer/quran';
```

**Status:** verified data already collated in adjacent projects; lift
pending.

### 3. Method comparison helper

Every prayer-app settings screen needs to answer: "MWL says Fajr at 5:12,
Egyptian says 5:18 — which is right for me?" Currently devs call the
library 27 times in a loop.

```ts
import { compareMethods } from 'deen-prayer';

const rows = compareMethods(date, coords, ['MWL', 'Egyptian', 'UmmAlQura']);
// → [{ method: 'MWL', fajr: ..., dhuhr: ... }, ...]
```

**Status:** trivial — pending.

### 4. Next-prayer helper

```ts
import { nextPrayer } from 'deen-prayer';

const { name, at, msUntil } = nextPrayer(now, coords, options);
```

Used by every home-screen / widget UI. Currently every dev rewrites it.

**Status:** trivial — pending.

---

## Mid-term — quality-of-life

### 5. Multiple Hijri variants

Saudi Umm al-Qura, India / Pakistan moon-sighting, pure-tabular Hijri can
differ by ±1 day. Most libraries ship one and pick a side. Better:

```ts
toHijri(date, { variant: 'umm-al-qura' | 'tabular' | 'india-pakistan' });
```

Each variant ships with its own month-start data so Ramadan-start
arguments stop being arguments.

### 6. Iqama offsets

Configurable per-prayer iqama timing for masjid management apps:

```ts
calculatePrayerTimes(coords, date, {
  method: 'MWL',
  iqamaOffsets: { fajr: 20, dhuhr: 10, asr: 10, maghrib: 5, isha: 15 }
});
```

### 7. i18n helpers

Prayer names / surah names / Hijri month names in `ar`, `ur`, `id`, `tr`,
`ml`, `fr`, `bn`. Useful both for display and for parsing user input.

### 8. Astronomy primitives exposed

We already calculate solar noon, sun altitude, sun azimuth internally.
Expose them publicly so devs can build shadow-prayer-time UIs and
sun-position widgets without pulling a 300 KB astronomy library.

---

## Long-term — distinguishing features

### 9. Verified test-fixture package

20+ cities with prayer times + Qibla bearings cross-checked against
Aladhan, IslamicFinder, and adhan-js. Shipped as `deen-prayer/test-fixtures`.
Other libraries don't compete on features any more — they compete on
"whose numbers do you trust." A verified fixture set with provenance makes
this library the reference.

### 10. Moon phase + illumination

Three lines of astronomy maths, but lets devs build moon-sighting and
Ramadan-anticipation features without pulling `astronomia`.

### 11. Compass calibration state machine

Stateful helper that tracks magnetometer-field stability over a rolling
window. Tells the consuming UI when a heading is steady enough to trust
and when to surface a "wave your phone in a figure-eight" hint.

---

## Explicitly out of scope

- Adhan audio files / reciter URLs (app concern, not library concern)
- Masjid registries / location databases (geographic data ages badly)
- Push-notification scheduling (platform-specific, belongs in apps)
- A 28th prayer-time calculation method. The 27 already cover 99.9% of
  users; the long tail is region-political, not technical.

---

## Contributing

Open an issue first if you want to tackle one of these — for the bigger
items (declination submodule, Quran metadata) it's worth scoping the data
sources together before code lands. Smaller items (next-prayer helper,
method-compare) are good first PRs.

When adding code, keep these rules:

- **Zero runtime dependencies.** That's a feature of this library, not an
  accident.
- **Pure functions over classes.** Easier to tree-shake, easier to test.
- **Document with examples.** Every public function in this library
  shows a working example in its JSDoc; the README only links to the
  source rather than duplicating.
- **Test with verified fixtures, not "looks right".** Cross-check
  against Aladhan / adhan-js / NOAA where applicable.
