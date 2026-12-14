"""Copy the live site's Hebrew/English page pairs (hreflang) into alternates.json.

Runs in the deploy workflow before build.py. For every URL in the live sitemaps
it reads <link rel="alternate" hreflang="..."> and stores {"he": path, "en": path}
for each page that has both. Pages with no pair are simply left out.
"""
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote, urlsplit

BASE = 'https://www.by-p.com'
OUT = Path('alternates.json')
HEADERS = {'User-Agent': 'Mozilla/5.0 (B.Y site build)'}
LINK = re.compile(r'<link[^>]+rel=["\']alternate["\'][^>]*>', re.I)


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=30) as response:
        return response.read().decode('utf-8', 'replace')


def pair(url):
    try:
        page = get(url)
    except Exception:
        return None
    langs = {}
    for tag in LINK.findall(page.split('</head>', 1)[0]):
        lang = re.search(r'hreflang=["\']([^"\']+)', tag)
        href = re.search(r'href=["\']([^"\']+)', tag)
        if lang and href and lang.group(1).lower()[:2] in ('he', 'en'):
            langs[lang.group(1).lower()[:2]] = unquote(urlsplit(href.group(1)).path) or '/'
    return langs if 'he' in langs and 'en' in langs else None


def main():
    index = get(BASE + '/sitemap_index.xml')
    maps = re.findall(r'<loc>([^<]+)</loc>', index)
    urls = sorted({u for m in maps for u in re.findall(r'<loc>([^<]+)</loc>', get(m))})
    with ThreadPoolExecutor(12) as pool:
        pairs = [p for p in pool.map(pair, urls) if p]
    found = {}
    for p in pairs:
        found[p['he']] = p
        found[p['en']] = p
    if found:
        OUT.write_text(json.dumps(found, ensure_ascii=False, indent=1))
    print(f'{len(pairs)} language pairs from {len(urls)} URLs')
    print('sample:', json.dumps(found.get('/אודות/'), ensure_ascii=False))


try:
    main()
except Exception as error:
    print('Could not copy language pairs:', error, file=sys.stderr)
