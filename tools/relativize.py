"""Copy a built site and rewrite root-relative links (/x/) to relative ones.

GitHub Pages serves a project site under /<repo>/, so links that start with "/"
would point outside it. Usage: python tools/relativize.py dist _site
"""
import os
import re
import shutil
import sys

src, out = sys.argv[1], sys.argv[2]
shutil.rmtree(out, ignore_errors=True)
shutil.copytree(src, out)


def rel(up, url):
    if url.startswith('//'):
        return url
    return up + url[1:] if url != '/' else (up or './')


for folder, _, names in os.walk(out):
    depth = os.path.relpath(folder, out)
    up = '' if depth == '.' else '../' * (depth.count(os.sep) + 1)
    for name in names:
        if not name.endswith('.html'):
            continue
        path = os.path.join(folder, name)
        text = open(path, encoding='utf-8').read()
        text = re.sub(r'(href|src|data-src|data-image)=(["\'])(/[^"\']*)',
                      lambda m: f'{m.group(1)}={m.group(2)}{rel(up, m.group(3))}', text)
        text = re.sub(r'(srcset|imagesrcset)="([^"]*)"',
                      lambda m: m.group(1) + '="' + ', '.join(
                          rel(up, x.strip()) if x.strip().startswith('/') else x.strip()
                          for x in m.group(2).split(',')) + '"', text)
        text = text.replace('url(/assets/', f'url({up}assets/')
        open(path, 'w', encoding='utf-8').write(text)

css = os.path.join(out, 'assets', 'site.css')
with open(css, encoding='utf-8') as f:
    styles = f.read().replace('url(/assets/', 'url(./')
with open(css, 'w', encoding='utf-8') as f:
    f.write(styles)
open(os.path.join(out, '.nojekyll'), 'w').close()
print('relativized', out)
