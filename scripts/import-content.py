#!/usr/bin/env python3
"""
Imports the public content of https://maplibre.org into structured JSON for the redesign.

    python3 -I scripts/import-content.py

maplibre.org remains the source of truth; re-run this to refresh. Output:
  src/content/generated/{news,people,roadmap,pages}.json
  public/m/...  (images and documents referenced by the content)

HTML is reduced to an allowlist of tags/attributes; links to pages that exist in the
redesign are rewritten to internal routes, everything else becomes absolute.
"""
import html
import json
import os
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from html.parser import HTMLParser

ORIGIN = 'https://maplibre.org'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'src', 'content', 'generated')
PUBLIC = os.path.join(ROOT, 'public', 'm')
UA = {'User-Agent': 'maplibre-redesign-importer/1.0'}

# ---------------------------------------------------------------- fetching

def fetch(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=40) as r:
        data = r.read()
    return data if binary else data.decode('utf-8', 'replace')


def slugify(s):
    s = urllib.parse.unquote(s)
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-zA-Z0-9-]+', '-', s).strip('-').lower()

# ---------------------------------------------------------------- tiny DOM

VOID = {'img', 'br', 'hr', 'meta', 'link', 'input', 'source', 'col', 'wbr', 'area', 'base', 'embed', 'track'}


class Node:
    __slots__ = ('tag', 'attrs', 'children', 'parent')

    def __init__(self, tag, attrs=None, parent=None):
        self.tag, self.attrs, self.children, self.parent = tag, {k: (v or '') for k, v in (attrs or [])}, [], parent

    def cls(self):
        return (self.attrs.get('class') or '').split()

    def iter(self):
        for c in self.children:
            if isinstance(c, Node):
                yield c
                yield from c.iter()

    def find_all(self, tag=None, cls=None):
        return [n for n in self.iter() if (tag is None or n.tag == tag) and (cls is None or cls in n.cls())]

    def find(self, tag=None, cls=None):
        r = self.find_all(tag, cls)
        return r[0] if r else None

    def text(self):
        out = []
        for c in self.children:
            out.append(c.text() if isinstance(c, Node) else c)
        return re.sub(r'\s+', ' ', ''.join(out)).strip()


class Builder(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = Node('#root')
        self.cur = self.root

    def handle_starttag(self, tag, attrs):
        n = Node(tag, attrs, self.cur)
        self.cur.children.append(n)
        if tag not in VOID:
            self.cur = n

    def handle_startendtag(self, tag, attrs):
        self.cur.children.append(Node(tag, attrs, self.cur))

    def handle_endtag(self, tag):
        n = self.cur
        while n is not None and n.tag != tag:
            n = n.parent
        if n is not None and n.parent is not None:
            self.cur = n.parent

    def handle_data(self, data):
        self.cur.children.append(data)


def parse(s):
    b = Builder()
    b.feed(s)
    return b.root


def meta(doc, prop):
    for m in doc.find_all('meta'):
        if m.attrs.get('property') == prop or m.attrs.get('name') == prop:
            return m.attrs.get('content', '')
    return ''


def content_region(doc):
    """Everything after the site navbar and before the footer."""
    body = doc.find('body') or doc
    out = Node('#content')
    started = False
    for n in body.iter():
        pass
    # Walk top-level body children; skip navbar(s) and footer.
    def walk(node):
        nonlocal started
        for c in node.children:
            if isinstance(c, Node):
                if c.tag == 'nav' and 'navbar' in c.cls():
                    started = True
                    continue
                if c.tag == 'footer':
                    return True
                if started and c.tag not in ('script', 'style'):
                    out.children.append(c)
                elif not started:
                    if walk(c):
                        return True
            elif started:
                out.children.append(c)
        return False
    walk(body)
    return out

# ---------------------------------------------------------------- sanitising

ALLOWED = {'p', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'a', 'img', 'strong', 'em', 'code', 'pre',
           'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'br', 'hr', 'figure', 'figcaption', 'sup',
           'sub', 'del', 's', 'details', 'summary', 'iframe', 'video', 'source', 'dl', 'dt', 'dd', 'kbd', 'mark'}
RENAME = {'b': 'strong', 'i': 'em', 'h1': 'h2'}
DROP = {'script', 'style', 'svg', 'noscript', 'form', 'button', 'input', 'select', 'textarea', 'nav', 'template',
        'head', 'link', 'meta', 'object'}
EMBED_HOSTS = ('www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com')
ASSET_EXT = re.compile(r'\.(png|jpe?g|gif|webp|svg|avif|pdf|mp4|webm|zip)$', re.I)


class Rewriter:
    def __init__(self, internal_paths):
        self.internal = internal_paths  # canonical path -> new path
        self.assets = set()

    def canonical(self, path):
        path = urllib.parse.unquote(path.split('#')[0].split('?')[0])
        if not path.endswith('/') and not ASSET_EXT.search(path):
            path += '/'
        return path

    def url(self, raw, kind='href'):
        raw = (raw or '').strip()
        if not raw or raw.lower().startswith(('javascript:', 'data:', 'vbscript:')):
            return None
        if raw.startswith(('#', 'mailto:')):
            return raw
        u = urllib.parse.urlparse(raw)
        if u.scheme in ('http', 'https') and u.netloc not in ('maplibre.org', 'www.maplibre.org'):
            return raw
        if u.scheme and u.scheme not in ('http', 'https'):
            return None
        if raw.startswith('//'):
            return 'https:' + raw
        path = u.path or '/'
        frag = ('#' + u.fragment) if u.fragment else ''
        if ASSET_EXT.search(path) and (path.startswith(('/_astro/', '/img/', '/about/reports/', '/news/', '/roadmap/'))
                                       or kind == 'src'):
            self.assets.add(path)
            return '/m' + urllib.parse.quote(urllib.parse.unquote(path))
        c = self.canonical(path)
        if c in self.internal:
            return self.internal[c] + frag
        return ORIGIN + path + (('?' + u.query) if u.query else '') + frag

    def serialize(self, nodes, drop_first_h1=None):
        out = []
        state = {'dropped': drop_first_h1 is None}

        def attr(k, v):
            return f' {k}="{html.escape(v, quote=True)}"'

        def emit(n, in_pre=False):
            if not isinstance(n, Node):
                out.append(html.escape(n, quote=False))
                return
            tag = RENAME.get(n.tag, n.tag)
            if n.tag in DROP:
                return
            if n.tag == 'h1' and not state['dropped']:
                if drop_first_h1 is None or n.text().strip() == drop_first_h1.strip() or True:
                    state['dropped'] = True
                    return
            if tag not in ALLOWED:
                for c in n.children:
                    emit(c, in_pre)
                return
            a = ''
            if tag == 'a':
                href = self.url(n.attrs.get('href'))
                if href is None:
                    for c in n.children:
                        emit(c, in_pre)
                    return
                a += attr('href', href)
                if href.startswith('http'):
                    a += ' target="_blank" rel="noopener"'
            elif tag == 'img':
                src = self.url(n.attrs.get('src'), 'src')
                if not src:
                    return
                a += attr('src', src) + attr('alt', n.attrs.get('alt') or '') + ' loading="lazy"'
                for k in ('width', 'height'):
                    if re.fullmatch(r'\d+', n.attrs.get(k) or ''):
                        a += attr(k, n.attrs[k])
                # Keep only numeric size declarations from inline styles (e.g. logo heights).
                sizes = re.findall(r'(?<![-\w])(height|max-height|width|max-width)\s*:\s*(\d+(?:\.\d+)?)(px|%|rem|em)',
                                   n.attrs.get('style') or '')
                if sizes:
                    css = ';'.join(f'{k}:{v}{u}' for k, v, u in sizes)
                    if any(k == 'height' for k, _, _ in sizes) and not any(k == 'width' for k, _, _ in sizes):
                        css += ';width:auto'
                    a += attr('style', css)
            elif tag == 'iframe':
                src = n.attrs.get('src') or ''
                if urllib.parse.urlparse(src).netloc not in EMBED_HOSTS:
                    return
                a += attr('src', src) + attr('title', n.attrs.get('title') or 'Embedded video') + ' allowfullscreen loading="lazy"'
            elif tag in ('video', 'source'):
                src = self.url(n.attrs.get('src'), 'src')
                if src:
                    a += attr('src', src)
                if tag == 'video':
                    a += ' controls'
                    if n.attrs.get('poster'):
                        a += attr('poster', self.url(n.attrs['poster'], 'src') or '')
                elif n.attrs.get('type'):
                    a += attr('type', n.attrs['type'])
            elif tag in ('th', 'td'):
                for k in ('colspan', 'rowspan'):
                    if re.fullmatch(r'\d+', n.attrs.get(k) or ''):
                        a += attr(k, n.attrs[k])
            elif tag in ('h2', 'h3', 'h4', 'h5', 'h6') and n.attrs.get('id'):
                a += attr('id', n.attrs['id'])
            elif tag == 'ol' and re.fullmatch(r'\d+', n.attrs.get('start') or ''):
                a += attr('start', n.attrs['start'])
            if tag in VOID or tag in ('img', 'br', 'hr', 'source'):
                out.append(f'<{tag}{a}>')
                return
            out.append(f'<{tag}{a}>')
            for c in n.children:
                emit(c, in_pre or tag == 'pre')
            out.append(f'</{tag}>')

        for n in nodes:
            emit(n)
        s = ''.join(out)
        s = re.sub(r'<p>\s*</p>', '', s)
        s = re.sub(r'\n{3,}', '\n\n', s)
        return s.strip()

# ---------------------------------------------------------------- astro island props

def astro_value(v):
    """Decode Astro's serialised island props: [0, value] or [1, [items...]]."""
    if isinstance(v, list) and len(v) == 2 and isinstance(v[0], int):
        kind, val = v
        if kind == 1 and isinstance(val, list):
            return [astro_value(x) for x in val]
        return astro_value(val)
    if isinstance(v, dict):
        return {k: astro_value(x) for k, x in v.items()}
    return v


def island(s, name):
    m = re.search(r'<astro-island[^>]*component-export="%s"[^>]*props="([^"]*)"' % re.escape(name), s)
    if not m:
        return {}
    return {k: astro_value(v) for k, v in json.loads(html.unescape(m.group(1))).items()}

# ---------------------------------------------------------------- main

def main():
    sitemap = fetch(ORIGIN + '/sitemap-0.xml')
    urls = [html.unescape(u) for u in re.findall(r'<loc>([^<]+)</loc>', sitemap)]
    paths = sorted({urllib.parse.urlparse(u).path for u in urls})
    print(f'{len(paths)} pages in sitemap', file=sys.stderr)

    def route(p):
        p = urllib.parse.unquote(p)
        if p.startswith('/about/') and p.count('/') == 3 and p not in ('/about/reports/',):
            return '/about/' + slugify(p.split('/')[2]) + '/'
        return p
    internal = {urllib.parse.unquote(p): route(p) for p in paths}
    internal['/sponsors/'] = '/sponsors/'
    internal['/sponsor/'] = '/sponsors/'
    rw = Rewriter(internal)

    with ThreadPoolExecutor(8) as ex:
        pages = dict(zip(paths, ex.map(lambda p: fetch(ORIGIN + p), paths)))

    docs = {p: parse(s) for p, s in pages.items()}

    # ---- news
    summaries = {}
    for a in docs['/news/'].find_all('a'):
        art = a.find('div', 'newsarticle')
        if art:
            ps = art.find_all('p')
            summaries[a.attrs.get('href')] = ps[0].text() if ps else ''
    news = []
    for p in paths:
        if not re.match(r'^/news/\d{4}-', p):
            continue
        doc = docs[p]
        region = content_region(doc)
        body = region.find('div', 'news-content')
        date_raw = ''
        for para in region.find_all('p'):
            t = para.text()
            if re.fullmatch(r'[A-Z][a-z]{2} \d{1,2}, \d{4}', t):
                date_raw = t
                break
        try:
            date = datetime.strptime(date_raw, '%b %d, %Y').date().isoformat()
        except ValueError:
            date = p.split('/')[2][:10]
        cats, authors = [], []
        for a in region.find_all('a'):
            h = a.attrs.get('href', '')
            if h.startswith('/categories/'):
                cats.append({'slug': h.strip('/').split('/')[-1], 'name': a.text()})
            elif h.startswith('/about/') and a.find('span', 'badge'):
                authors.append({'slug': slugify(h.strip('/').split('/')[-1]), 'name': a.text()})
        slug = p.strip('/').split('/')[-1]
        news.append({
            'slug': slug,
            'title': meta(doc, 'og:title'),
            'date': date,
            'categories': cats,
            'authors': authors,
            'summary': summaries.get(p, ''),
            'image': ORIGIN + urllib.parse.urlparse(meta(doc, 'og:image')).path if meta(doc, 'og:image') else '',
            'html': rw.serialize([body] if body else region.children, drop_first_h1=''),
        })
    news.sort(key=lambda n: n['date'], reverse=True)

    # ---- people
    bt = island(pages['/about/'], 'BoardAndTeam')
    def person_ref(x):
        return {'slug': slugify(x.get('link', '')), 'name': x.get('name', ''),
                'avatar': rw.url(x.get('avatar', ''), 'src') or '', 'position': x.get('position', '')}
    people = {'board': [person_ref(x) for x in bt.get('board', [])],
              'team': [person_ref(x) for x in bt.get('team', [])], 'profiles': {}}
    for p in paths:
        parts = p.strip('/').split('/')
        if len(parts) != 2 or parts[0] != 'about' or parts[1] == 'reports':
            continue
        doc = docs[p]
        region = content_region(doc)
        head = region.find('div', 'text-center')
        name = meta(doc, 'og:title')
        avatar, position, plinks = '', '', []
        if head is not None:
            img = head.find('img')
            avatar = rw.url(img.attrs.get('src'), 'src') if img is not None else ''
            ps = head.find_all('p')
            if ps:
                position = ps[0].text()
            for a in head.find_all('a'):
                u = rw.url(a.attrs.get('href'))
                if u:
                    plinks.append({'label': a.text(), 'href': u})
        # Bio: content after the header, before the "Articles" rule.
        bio_nodes, seen_head, stop = [], False, False
        def collect(node):
            nonlocal seen_head, stop
            for c in node.children:
                if stop:
                    return
                if c is head:
                    seen_head = True
                    continue
                if isinstance(c, Node):
                    if c.tag == 'hr' or (c.tag == 'h2' and c.text() == 'Articles'):
                        stop = True
                        return
                    if seen_head:
                        bio_nodes.append(c)
                    elif head is not None and head in list(c.iter()):
                        collect(c)
                    elif head is None:
                        bio_nodes.append(c)
                elif seen_head:
                    bio_nodes.append(c)
        collect(region)
        people['profiles'][slugify(parts[1])] = {
            'name': name, 'avatar': avatar or '', 'position': position, 'links': plinks,
            'html': rw.serialize(bio_nodes, drop_first_h1=''),
        }

    # ---- roadmap
    idx_region = content_region(docs['/roadmap/'])
    intro = idx_region.find('p', 'roadmap-intro')
    projects = []
    for card in idx_region.find_all('a', 'project-card'):
        slug = card.attrs['href'].strip('/').split('/')[-1]
        counts = {}
        for li in card.find_all('li'):
            strong = li.find('strong')
            if strong is not None:
                counts[li.text().replace(strong.text(), '').strip()] = int(strong.text() or 0)
        projects.append({'slug': slug, 'name': card.find('h2').text(),
                         'summary': (card.find('p').text() if card.find('p') is not None else ''), 'counts': counts})
    items = {}
    for proj in projects:
        doc = docs.get(f'/roadmap/{proj["slug"]}/')
        if doc is None:
            continue
        region = content_region(doc)
        proj['title'] = meta(doc, 'og:title')
        lead = next((c for c in region.find_all('p') if c.parent is not None and 'roadmap' in c.parent.cls()), None)
        proj['intro'] = lead.text() if lead is not None else proj['summary']
        proj['sections'] = []
        for sec in region.find_all('section'):
            h2 = sec.find('h2')
            status = h2.text() if h2 is not None else ''
            entries = []
            for a in sec.find_all('a', 'roadmap-card'):
                islug = a.attrs['href'].strip('/').split('/')[-1]
                img = a.find('img')
                title = a.find('h5').text() if a.find('h5') is not None else islug
                entries.append({'slug': islug, 'title': title,
                                'image': rw.url(img.attrs.get('src'), 'src') if img is not None else ''})
                items[f'{proj["slug"]}/{islug}'] = {'status': status}
            proj['sections'].append({'status': status, 'items': entries})
    for p in paths:
        parts = p.strip('/').split('/')
        if len(parts) != 3 or parts[0] != 'roadmap':
            continue
        doc = docs[p]
        region = content_region(doc)
        col = region.find('div', 'col-md-10') or region
        nodes = []
        released = ''
        for c in col.children:
            if isinstance(c, Node):
                t = c.text()
                if c.tag == 'p' and t.startswith('← Back'):
                    continue
                if c.tag == 'p' and t.startswith('Released:'):
                    released = t.replace('Released:', '').strip()
                    continue
            nodes.append(c)
        key = f'{parts[1]}/{parts[2]}'
        fig = col.find('img')
        items.setdefault(key, {})
        items[key].update({'project': parts[1], 'slug': parts[2], 'title': meta(doc, 'og:title'),
                           'image': rw.url(fig.attrs.get('src'), 'src') if fig is not None else '',
                           'released': released,
                           'html': rw.serialize([n for n in nodes if not (isinstance(n, Node) and n.tag == 'figure')])})
    roadmap = {'intro': intro.text() if intro is not None else '', 'projects': projects, 'items': items}

    # ---- standalone pages
    def page(p):
        doc = docs[p]
        return {'title': meta(doc, 'og:title'), 'html': rw.serialize(content_region(doc).children, drop_first_h1='')}
    sponsors_js = ''
    m = re.search(r'component-url="(/_astro/Sponsors[^"]+)"', pages['/sponsors/'])
    if m:
        sponsors_js = fetch(ORIGIN + m.group(1))
    def sponsor_list(var_block):
        out = []
        for href, logo, name in re.findall(r'\{href:`([^`]+)`,logo:`([^`]+)`,name:`([^`]+)`\}', var_block):
            out.append({'href': href, 'logo': rw.url(logo, 'src'), 'name': name})
        return out
    blocks = re.findall(r'=\[(\{href:.*?)\]', sponsors_js)
    community = island(pages['/community/'], 'CommunityMap')
    members = [{'github': x['github'], 'lat': x['latlon'][0], 'lon': x['latlon'][1]}
               for x in community.get('members', []) if x.get('latlon')]
    pages_out = {
        'jobs': page('/jobs/'),
        'reports': page('/about/reports/'),
        'brand': page('/brand-assets/'),
        'privacy': page('/privacy-policy-ios-testapp/'),
        'sponsorsPage': page('/sponsors/'),
        'communityPage': page('/community/'),
        'sponsors': {'gold': sponsor_list(blocks[0]) if blocks else [],
                     'silver': sponsor_list(blocks[1]) if len(blocks) > 1 else []},
        'communityMembers': members,
    }

    # ---- assets
    os.makedirs(PUBLIC, exist_ok=True)
    def download(path):
        dest = os.path.join(PUBLIC, urllib.parse.unquote(path).lstrip('/'))
        if os.path.exists(dest):
            return 0
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        try:
            data = fetch(ORIGIN + urllib.parse.quote(urllib.parse.unquote(path)), binary=True)
        except Exception as e:  # keep going; the link falls back to a 404 we report
            print('asset failed', path, e, file=sys.stderr)
            return 0
        with open(dest, 'wb') as f:
            f.write(data)
        return len(data)
    with ThreadPoolExecutor(8) as ex:
        total = sum(ex.map(download, sorted(rw.assets)))
    print(f'{len(rw.assets)} assets ({total / 1e6:.1f} MB new)', file=sys.stderr)

    os.makedirs(OUT, exist_ok=True)
    for name, data in [('news', news), ('people', people), ('roadmap', roadmap), ('pages', pages_out)]:
        with open(os.path.join(OUT, f'{name}.json'), 'w') as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
    print(f'news={len(news)} people={len(people["profiles"])} roadmap items={len(items)} '
          f'members={len(members)} sponsors={len(pages_out["sponsors"]["gold"])}+{len(pages_out["sponsors"]["silver"])}',
          file=sys.stderr)


if __name__ == '__main__':
    main()
