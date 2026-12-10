"""Build data/world-museums.json: every museum on Wikidata that has coordinates.

    python3 tools/world_museums.py [out]

Museums are items that are an instance of "museum" (Q33506) or any of its subclasses. Wikidata is CC0.
Runs weekly in GitHub Actions (.github/workflows/world-museums.yml); the sandbox this was written in
could not reach Wikidata, so the first run there is the first real test.
"""
import json, re, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import date

# Closed, or no longer a place you can visit, though Wikidata does not say so yet (Om, 2026-12-10). Same list in all four walls.
CLOSED = {'Q7433553',    # Science Gallery Dublin, closed 2022
          'Q124618436'}  # Science Gallery Atlanta, now pop-ups only, no gallery

UA = {'User-Agent': 'wall-of-museums-data/1.0 (open data project)', 'Accept': 'application/sparql-results+json'}
ROOT = 'Q33506'
# Order matters: "natural history" before "history", "decorative art" before "art".
KINDS = [('design', r'design|craft|decorative|applied art|textile|fashion|costume|toy|furniture|ceramic|glass'),
         ('nature', r'natural history|zoolog|botan|geolog|pal(a)?eontolog|dinosaur|mineral|aquarium|herbarium'),
         ('archaeology', r'archaeolog|antiquit|egyptolog'),
         ('memory', r'memorial|holocaust|genocide|peace|human rights|resistance|prison'),
         ('people', r'ethnograph|ethnolog|anthropolog|folk|open-air|ecomuseum|indigenous|living history|world culture'),
         ('science', r'scien|technolog|railway|transport|aviation|aerospace|automobile|computer|planetarium|industr|mining|medic|pharmac'),
         ('art', r'\bart\b|arts\b|gallery|painting|sculpture|photograph|kunsthalle'),
         ('history', r'histor|heritage|local|city|regional|biograph|house museum|military|maritime|naval|war\b|national museum|palace|castle')]


def sparql(query, tries=6):
    for attempt in range(tries):
        try:
            body = urllib.request.urlopen(urllib.request.Request('https://query.wikidata.org/sparql', urllib.parse.urlencode({'query': query}).encode(), UA), timeout=120).read()
            return json.loads(body)['results']['bindings']
        except urllib.error.HTTPError as error:
            if error.code in (400, 500):  # 500 is usually a query timeout: the caller splits the batch
                raise
            print('retry', error, file=sys.stderr)
        except Exception as error:  # 429s, resets and client timeouts: back off
            print('retry', error, file=sys.stderr)
        time.sleep(10 * (attempt + 1))
    raise SystemExit('Wikidata did not answer')


def qid(uri):
    return uri.rsplit('/', 1)[1]


def kind_of(label):
    for kind, pattern in KINDS:
        if re.search(pattern, label or '', re.I):
            return kind
    return 'museum'


def fetch(batch, classes, seen):
    """One query for a batch of classes; on a server timeout, split the batch in two and try each half."""
    try:
        rows = sparql(f'''SELECT ?a ?aLabel ?c ?coord ?countryLabel WHERE {{ VALUES ?c {{ {' '.join('wd:' + c for c in batch)} }}
          ?a wdt:P31 ?c ; wdt:P625 ?coord . FILTER NOT EXISTS {{ ?a wdt:P576|wdt:P3999 [] }} OPTIONAL {{ ?a wdt:P17 ?country }}
          SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en,mul,fr,es,de,it,pt,ru,ja,zh,hi". }} }}''')
    except urllib.error.HTTPError:
        if len(batch) == 1:
            print('gave up on', batch[0], file=sys.stderr); return
        half = len(batch) // 2
        fetch(batch[:half], classes, seen); fetch(batch[half:], classes, seen); return
    for b in rows:
        point = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', b['coord']['value'])
        key = qid(b['a']['value'])
        name = b.get('aLabel', {}).get('value', key)
        if not point or key in seen or key in CLOSED or re.fullmatch(r'Q\d+', name):
            continue
        # 3 decimals is about 100 m, plenty for a world map, and keeps the file small.
        seen[key] = [name, round(float(point[2]), 3), round(float(point[1]), 3), b.get('countryLabel', {}).get('value', ''), key, kind_of(classes.get(qid(b['c']['value']), ''))]
    time.sleep(0.5)


def main(out):
    classes = {qid(b['c']['value']): b.get('cLabel', {}).get('value', '') for b in sparql(
        f'SELECT ?c ?cLabel WHERE {{ ?c wdt:P279* wd:{ROOT} . SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en". }} }}')}
    seen = {}
    # Specific classes first, so a museum that is both "art museum" and "museum" gets the more useful kind;
    # "museum" itself holds the most items, so it gets a query of its own at the end.
    rest = [c for c in classes if c != ROOT]
    for i in range(0, len(rest), 40):
        fetch(rest[i:i + 40], classes, seen)
    fetch([ROOT], classes, seen)
    assert len(seen) > 5000, f'only {len(seen)} museums: refusing to overwrite'
    json.dump({'source': 'Wikidata (CC0)', 'retrieved': date.today().isoformat(), 'count': len(seen), 'fields': ['name', 'lat', 'lon', 'country', 'wikidata', 'kind'],
               'museums': sorted(seen.values())}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(seen), 'museums from', len(classes), 'classes')


if __name__ == '__main__':
    assert [kind_of(x) for x in ('natural history museum', 'decorative arts museum', 'art museum', 'history museum', 'museum')] == ['nature', 'design', 'art', 'history', 'museum']
    main(sys.argv[1] if len(sys.argv) > 1 else 'data/world-museums.json')
