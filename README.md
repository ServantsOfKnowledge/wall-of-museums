# Wall of Museums

[![Wall of Museums: a world map of the museums in the guide](assets/og.png)](https://servantsofknowledge.github.io/wall-of-museums/)

**The world's museums on one map and one wall, with the museum nights, festivals, free days and volunteer projects where anyone can visit them.**

It is a sister of **[Wall of Archives](https://servantsofknowledge.github.io/wall-of-archives/)**, **[Wall of Galleries](https://servantsofknowledge.github.io/wall-of-galleries/)** and **[Wall of Libraries](https://servantsofknowledge.github.io/wall-of-libraries/)**, and is built the same way: one static site, no account, no ads, works offline after the first visit.

## What you can do with it

| You want to… | Where to go |
|---|---|
| See every museum on a world map, zoom into a city, see what's in view | **Map** |
| Browse hand-picked museums by region, as a wall of boxes | **Wall** |
| Filter by kind: art, history, archaeology, natural history, science, people and cultures, memory and human rights, design | The chips under the tabs |
| Find what's on this month and next: museum nights, festivals, global museum days | **Events** |
| Find free days and ways to take part any time: transcribe specimens, explore collections online | **Events → Any time** |
| Open a museum: what it holds, its treasure, how to visit, its site | Tap a box or a dot |
| Get a surprise, stamp a museum passport, find museums near you | **Surprise me**, **Passport**, **Map → Museums near me** |

Links are shareable: `#map`, `#events`, and `#a-louvre` opens one museum.

## Two layers

- **The world map** (`data/world-museums.json`, built by `tools/world_museums.py`): every item on Wikidata that is a museum (Q33506 or any subclass) and has coordinates, refreshed weekly by `.github/workflows/world-museums.yml`. It ships empty: run the workflow once to fill it.
- **The wall** (`data/museums.json`, built by `tools/museums.py`): a hand-picked list of 79 museums in 45 countries, from the National Museum in New Delhi, the Partition Museum and Salar Jung Museum to the Louvre, the British Museum, the Grand Egyptian Museum, Museo Nacional de Antropología and Te Papa. Each has a short description, one treasure to look for, and its events. Event months are the usual month; a date is shown only where it was checked against the organiser's page.

## Run it

Any static server: `python3 -m http.server` in this folder, then open http://localhost:8000. To publish, turn on GitHub Pages from the root of the main branch.

## Add a museum or an event

Add a row to `A` (or an event to `DAYS`) in `tools/museums.py`, run `python3 tools/museums.py`, and open a pull request. Museums added on Wikidata reach the map at the next weekly refresh.

## Licence

Code: MIT. Data: see [LICENSE-DATA.md](LICENSE-DATA.md).
