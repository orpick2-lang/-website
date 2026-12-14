"""Copy the live site's project breadcrumbs (Yoast) into crumbs.json.

Runs in the deploy workflow before build.py. For every project URL in the live
sitemaps it reads the BreadcrumbList from the page's JSON-LD and stores the
middle items (the categories) and the last item's label. On failure the build
keeps its own fallback breadcrumbs.
"""
import json
import re
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import unquote, urlsplit

BASE = 'https://www.by-p.com'
OUT = Path('crumbs.json')
HEADERS = {'User-Agent': 'Mozilla/5.0 (B.Y site build)'}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=30) as response:
        return response.read().decode('utf-8', 'replace')


def visible_trail(page):
    """The breadcrumb as shown on the page (Yoast markup), which is what visitors see."""
    from lxml import html as lxml_html
    tree = lxml_html.fromstring(page)
    last = tree.xpath('//*[contains(concat(" ", normalize-space(@class), " "), " breadcrumb_last ")]')
    if not last:
        return None
    box = last[0].xpath('ancestor::*[.//a[normalize-space()="עמוד הבית"]][1]')
    if not box:
        return None
    links = [a for a in box[0].iter('a') if a.get('href')]
    middle = [[' '.join(a.text_content().split()), unquote(urlsplit(a.get('href')).path)] for a in links[1:]]
    return {'trail': middle, 'label': ' '.join(last[0].text_content().split())}


def crumb(url):
    try:
        page = get(url)
    except Exception:
        return None
    try:
        shown = visible_trail(page)
    except Exception:
        shown = None
    if shown:
        return unquote(urlsplit(url).path), shown
    for block in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', page, re.S):
        try:
            data = json.loads(block)
        except ValueError:
            continue
        for node in data.get('@graph', [data]):
            if node.get('@type') == 'BreadcrumbList':
                items = node['itemListElement']
                middle = [[i['name'], unquote(urlsplit(i['item']).path)] for i in items[1:-1] if i.get('item')]
                return unquote(urlsplit(url).path), {'trail': middle, 'label': items[-1].get('name', '')}
    return None


def main():
    index = get(BASE + '/sitemap_index.xml')
    maps = [m for m in re.findall(r'<loc>([^<]+)</loc>', index) if 'project' in m and 'project_type' not in m]
    urls = sorted({u for m in maps for u in re.findall(r'<loc>([^<]+/projects/[^<]+)</loc>', get(m))})
    with ThreadPoolExecutor(12) as pool:
        found = dict(r for r in pool.map(crumb, urls) if r)
    if found:
        OUT.write_text(json.dumps(found, ensure_ascii=False, indent=1))
    print(f'{len(found)} of {len(urls)} project breadcrumbs copied')
    sample = found.get('/projects/schneider-electric-exhibition-booth/')
    print('sample:', json.dumps(sample, ensure_ascii=False))


try:
    main()
except Exception as error:
    print('Could not copy breadcrumbs:', error, file=sys.stderr)
