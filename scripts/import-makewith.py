#!/usr/bin/env python3
"""
Imports the "Trusted by" logo list and directory stats from Make with MapLibre.

    python3 -I scripts/import-makewith.py

Output:
  src/content/generated/makewith.json   trusted companies + directory counts
  public/logos/trusted/*                logos (trademarks of their owners)

Directory data: CC-BY-4.0, "Make with MapLibre (makewithmaplibre.com), by Birk Skyum".
Logos and trademarks belong to their owners and are only used to show who builds with MapLibre.
"""
import html
import json
import os
import re
import urllib.request

SITE = 'https://makewithmaplibre.com'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_JSON = os.path.join(ROOT, 'src', 'content', 'generated', 'makewith.json')
OUT_LOGOS = os.path.join(ROOT, 'public', 'logos', 'trusted')
UA = {'User-Agent': 'maplibre-redesign-importer/1.0'}

# Brand-level display names for the best-known products, in display order. slug -> label.
# Products of the same brand are listed once.
TRUSTED = [
    ('facebook', 'Facebook'), ('amazon-location', 'AWS'), ('bing-maps', 'Microsoft Bing'), ('instagram-map', 'Instagram'),
    ('lyft', 'Lyft'), ('flixbus', 'FlixBus'), ('accuweather', 'AccuWeather'), ('dhl', 'DHL'), ('felt', 'Felt'),
    ('mapquest', 'MapQuest'), ('gojek', 'Gojek'), ('grab-maps', 'Grab'), ('meta-ray-ban', 'Meta'), ('plotly-studio', 'Plotly'),
    ('rivian', 'Rivian'), ('sncf-connect', 'SNCF Connect'), ('air-canada', 'Air Canada'), ('azure-maps', 'Microsoft Azure'),
    ('carto', 'CARTO'), ('climweb', 'WMO'), ('elastic-maps', 'Elastic'), ('michelin-bibmaps', 'Michelin'),
    ('national-rail', 'National Rail'), ('nps', 'US National Park Service'), ('windy', 'Windy.com'), ('yr-no', 'Yr'),
    ('foursquare', 'Foursquare'), ('ola-maps', 'Ola'), ('wikipedia-app', 'Wikipedia'), ('openstreetmap', 'OpenStreetMap'),
]


def fetch(url, binary=False):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
        data = r.read()
    return data if binary else data.decode('utf-8', 'replace')


def astro(v):
    if isinstance(v, list) and len(v) == 2 and isinstance(v[0], int):
        return [astro(x) for x in v[1]] if v[0] == 1 else astro(v[1])
    if isinstance(v, dict):
        return {k: astro(x) for k, x in v.items()}
    return v


def main():
    page = fetch(f'{SITE}/products/')
    m = re.search(r'component-url="/_astro/ProductGrid[^"]*"[^>]*props="([^"]*)"', page)
    items = astro(json.loads(html.unescape(m.group(1)))['items'])
    by_slug = {i['slug']: i for i in items}
    # Fall back to matching by logo domain when a slug differs from our list.
    by_logo = {os.path.basename(i.get('logo') or '').split('.')[0]: i for i in items}

    os.makedirs(OUT_LOGOS, exist_ok=True)
    trusted = []
    for slug, label in TRUSTED:
        it = by_slug.get(slug) or by_logo.get(slug.split('-')[0])
        src = it and (it.get('optimizedLogo') or it.get('logo'))
        if not it or not src:
            print('skip (not in directory):', slug)
            continue
        name = os.path.basename(src.split('?')[0])
        dest = os.path.join(OUT_LOGOS, name)
        if not os.path.exists(dest):
            with open(dest, 'wb') as f:
                f.write(fetch(src if src.startswith('http') else SITE + src, binary=True))
        trusted.append({'name': label, 'product': it['name'], 'logo': f'/logos/trusted/{name}', 'href': f"{SITE}/products/{it['slug']}/"})

    catalog = json.loads(fetch(f'{SITE}/catalog.json'))
    cats = {c['slug']: c.get('name', c['slug']) for c in catalog.get('productCategories', []) if isinstance(c, dict)}
    counts = {}
    for p in catalog['products']:
        for c in p.get('categories', []):
            counts[c] = counts.get(c, 0) + 1
    out = {
        'attribution': catalog.get('attribution'),
        'license': catalog.get('license'),
        'licenseUrl': catalog.get('licenseUrl'),
        'counts': {k: len(catalog[k]) for k in ('products', 'libraries', 'basemaps', 'services', 'makers')},
        'categories': sorted(({'slug': k, 'name': cats.get(k, k), 'count': v} for k, v in counts.items()), key=lambda c: -c['count']),
        'trusted': trusted,
    }
    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, 'w') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"trusted={len(trusted)} counts={out['counts']}")


if __name__ == '__main__':
    main()
