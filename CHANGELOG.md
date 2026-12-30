# Changelog

## 1.1.0

### Added
- `compareCalculationMethods` calculates one place and day with several methods and returns the results
  side by side, with the estimate marks and null times of each method kept. The type
  `CompareCalculationMethodsOptions` is exported too. Contributed by arry043 (#12).

Existing functions and their results have not changed.

## 1.0.0

**Calculated times and types have changed.**

### Changed
- The package and the repository are now called `prayer-times-kit` (before: `deen-prayer`).
- `fajr`, `asr` and `isha` are `Date | null`, and so is `timeForPrayer`. null means the time cannot be
  worked out here, or would be out of order. When Isha would reach the next Fajr, that Isha is null.
- Latitude 45 is used only where the sun does not rise or set. Real sunrise, Dhuhr and sunset are no
  longer replaced because another time was missing.
- `nextPrayer` never returns sunrise. Night portions end at the next Fajr, not sunrise.
- `calculateFastingTimes` gives `fajr`, `iftar` and the estimate marks. `imsak` is null unless an
  offset is passed. `fastingDuration` counts from Fajr and can be null.
- `hijriMonthDays` follows the calendar `toGregorian` uses, and throws a `RangeError` for a month
  that does not exist.
- `getRecommendedFastingDays` gives nothing in Ramadan, no 11 Muharram, and one note for Sha'ban
  with `day: null` in place of days 1 to 15.
- Event names and descriptions are calendar labels, without promises or recommendations. "Ashura Eve",
  "First night of Rajab", "Laylat al-Bara'ah" and "Laylat al-Qadr (likely)" are renamed.
- `isMakruhTime` also returns `'afterFajr'` and `'afterAsr'`; those two periods can be null.
- Elevation is documented as height above the surrounding horizon, not above sea level.
- More than 48 degrees from the equator the default night rule is now one seventh of the night,
  north and south (before: middle of the night everywhere).
- Where the sun does not rise or set, the whole day is taken from latitude 45 on the same longitude.
  No invalid `Date` is returned.
- The result has a new field, `estimated`, naming each estimated time and the rule used.
- `JAKIM` Fajr angle is 18° (was 20°), per the Mufti of Selangor.
- `toGregorian` throws a `RangeError` for a Hijri day that does not exist.
- `PolarCircleResolution` is now `'latitude-45'`; the earlier values were never used by any option.

### Fixed
- Passing local midnight on the night clocks change no longer moves Isha by hours. Times depend on
  the calendar day only. The same for the day of the year, night portions and upcoming events.
- `toGregorian` returned dates around the year 772. It is now the inverse of `toHijri`.
- Fasting suggestions no longer include 13 Dhul Hijjah.
- `package.json` no longer points at a `dist/index.mjs` that the build never produced.
- Repository links point to the right place.

### Documentation
- README: 27 method presets with a source or "unverified" for each, limits, and
  install steps. Unproven comparisons and accuracy figures removed.

### Added
- Credit and licence notice for adhan-js, on which the sun calculations are based.
- Installing from the source now builds the package (`prepare` script).
- CI workflow, contributing guide, issue templates and a security policy.
- `scripts/check-pack.mjs` installs the packed tarball and uses it from ESM, CommonJS and TypeScript.

### Limits
See the README.
