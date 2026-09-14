# OmniHoliday

Holiday and observance domain library built on top of a dedicated calendar-conversion engine.

OmniHoliday adds:
- legal classification (e.g. German legal config)
- holiday providers (state/religious/cultural)
- category and scope metadata (regional, legal, silent day, etc.)

## Engine Dependency

OmniHoliday uses **ChronosBridge** as its calendar-conversion engine:
- Repository: [https://github.com/Streetblock/chronos-bridge.git](https://github.com/Streetblock/chronos-bridge.git)

Current local integration mirrors the modular ChronosBridge source in `libs/chronos-bridge/src` and adapts it for browser-global compatibility.

## Scope

This repository is the **domain layer**.
Calendar conversion math should come from ChronosBridge.

## Project Layout

```text
omni-holiday/
├── index.html
├── app.js
├── style.css
├── src/
│   └── omni-holiday.js
└── libs/
    ├── bootstrap.js
    ├── chronos-bridge-adapter.js
    └── chronos-bridge/
        └── src/
```

## Demo (GitHub Pages)

The root `index.html` is the demo entrypoint so GitHub Pages can serve it directly.

## Local Dev

For parallel local development with separate repos:

```bash
# in chronos-bridge
npm link

# in omni-holiday
npm link chronos-bridge
```

## Eigene Feiertage hinzufügen

Du kannst eigene Feiertage als kleinen Provider ergänzen.  
Wichtig: Jeder Eintrag braucht mindestens `name`, `date` und `category`.

Beispiel mit **Unges Pengste** (Samstag vor Pfingstsonntag):

```js
class KorschenbroichProvider {
  constructor(year) {
    this.year = year;
  }

  getHolidays() {
    const easter = UniversalHolidayLib.Utils.getWesternEaster(this.year);
    const ungesPengsteDate = UniversalHolidayLib.Utils.addDays(easter, 48);

    return [{
      name: 'Unges Pengste',
      date: ungesPengsteDate,
      category: 'Lokal (Korschenbroich)',
      isLegal: false,
      isSilent: false,
      description: 'Traditionelles Schützenfest in Korschenbroich'
    }];
  }
}
```

Danach den Provider in deiner UI-Logik zu den angezeigten Feiertagen hinzufügen.

## License

MIT

## Testing and refreshing the embedded engine

Run `npm test`. With the ChronosBridge checkout beside this repository, run `npm run sync:chronos` to copy its modular source into the static Pages bundle. An alternative source directory can be passed with `npm run sync:chronos -- /path/to/chronos-bridge/src`. Commit the refreshed source together with the domain change when preparing a release. `npm link` alone does not change the source served by Pages.

Islamic events use the tabular civil model (`calendarModel: "islamic-civil"`); local announcements may differ. `Islamic.findDatesInGregorianYear(year, month, day)` returns all matching dates, including two occurrences when applicable. The singular method still returns the first date or null. Jewish events contain `startsPreviousEvening`; `date` remains the civil day. Minor Jewish fasts start at dawn. No location-dependent sunrise or sunset times are calculated.
