"""Run with python3 -m unittest twojob.test_guides from the repository root."""
from collections import Counter
import csv
import re
from xml.etree import ElementTree
from zipfile import ZipFile
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from urllib.parse import urlsplit

from build import _hashed
from . import clean_generated, generate, load_articles, features


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids = Counter()
        self.links = []
        self.assets = []
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids[attrs['id']] += 1
        if tag in ('a', 'use') and 'href' in attrs:
            self.links.append(urlsplit(attrs['href']))
        if tag in ('img','video'):
            for name in ('src','poster'):
                if name in attrs and '/media/' in attrs[name]:
                    self.assets.append(attrs[name])
        if tag in ('link', 'script'):
            src = attrs.get('src') or attrs.get('href')
            if src:
                self.assets.append(src)


class GuideTest(unittest.TestCase):
    def test_ai_examples(self):
        posts = features.read_cases()
        for post in posts.values():
            self.assertTrue(post['lead'])
            self.assertTrue(post['manual'] and post['assisted'])
            buttons = re.findall(r'data-case="([^"]+)"', post['body'])
            panels = re.findall(r'data-case-show="([^"]+)"', post['body'])
            self.assertEqual(set(buttons), set(panels))
            self.assertEqual(post['body'].count('aria-pressed="true"'), 1)

        def rows(section, filename):
            with (features.SOURCE / section / 'media' / filename).open(encoding='utf-8-sig') as f:
                return list(csv.reader(f))[1:]

        def seconds(clock):
            h, m, s = map(int, clock.split(':'))
            return 3600*h + 60*m + s

        clips = rows('shorts', 'cuts.csv')
        self.assertEqual(len(clips), 3)
        self.assertEqual(sum(int(r[3]) for r in clips), 123)
        for _, start, end, length, _, link, _ in clips:
            self.assertEqual(seconds(end) - seconds(start), int(length))
            self.assertTrue(link.endswith('&t=' + str(seconds(start)) + 's'))
            self.assertIn(link.replace('&', '&amp;'), posts['shorts']['body'])
            self.assertIn(start + ' – ' + end, posts['shorts']['body'])

        photos = rows('stock', 'keywords.csv')
        self.assertEqual(len(photos), 6)
        for name, title, tags, revised, edited, _, source, author, _ in photos:
            self.assertIn(f'ai/stock/media/{name}', posts['stock']['media'])
            self.assertEqual(len(tags.split(', ')), 6)
            for item in [title, revised, edited, source, author, *tags.split(', ')]:
                self.assertIn(item, posts['stock']['body'])

        with ZipFile(features.SOURCE.parent / 'articles/excel/orders.xlsx') as workbook:
            doc = ElementTree.fromstring(workbook.read('xl/worksheets/sheet1.xml'))
            cells = {c.get('r'): c.findtext('{*}v') for c in doc.iter() if c.tag.endswith('}c')}
        self.assertEqual(cells['B317'], 'ORD-300')
        self.assertEqual(cells['C12'], '117')
        self.assertEqual(cells['D12'], '3482000')
        self.assertIn('3,482,000원', posts['excel']['body'])

    def test_preview(self):
        with TemporaryDirectory() as tmp:
            out = Path(tmp)
            entries = []
            search = generate(out, lambda path, title, desc, body, includes: includes + body, _hashed, entries)
            guides = load_articles()
            self.assertEqual({r['slug'] for r in search}, guides.keys())
            paths = {'/twojob/'} | {f'/twojob/{slug}/' for slug in guides}
            posts = features.read_cases()
            reports = {p['url']:p for p in posts.values()}
            paths.update(reports)
            paths.add(features.INDEX)
            self.assertEqual(paths, {'/' + e[0] for e in entries})
            pages = {}
            for path in paths:
                text = (out / path[1:] / 'index.html').read_text(encoding='utf-8')
                self.assertNotIn('<!--CALCULATOR-->', text)
                page = pages[path] = Page(text)
                self.assertNotIn('<!--AI-CASE:', text)
                self.assertNotIn('<!--DEMO-->', text)
                if path in reports:
                    self.assertIn('data-case-demo', text)
                    self.assertIn('class="comparison"', text)
                    for media in reports[path]['media']:
                        self.assertIn('/twojob/' + media, text)
                        self.assertEqual((out / 'twojob' / media).read_bytes(),
                                         (features.SOURCE / media[3:]).read_bytes())
                    self.assertIn('data-copy', text)
                    self.assertTrue(any('tjguide-cases.' in u and u.endswith('.js') for u in page.assets))
                    self.assertIn(f'/twojob/{reports[path]["guide"]}/#ai-case', text)
                    self.assertEqual(page.ids['calculator'], 0)
                elif path == features.INDEX:
                    for route in reports:
                        self.assertIn(route, text)
                elif path != '/twojob/':
                    self.assertEqual(page.ids['calculator'], 1)
                    self.assertEqual(page.ids['tj-data'], 1)
                    with_ai = path in ('/twojob/shorts/', '/twojob/excel/', '/twojob/stock/')
                    self.assertEqual(page.ids['ai-case'], int(with_ai))
                    self.assertNotIn('data-case-demo', text)
                    self.assertFalse(any('tjguide-cases.' in url for url in page.assets))
                    if with_ai:
                        self.assertIn('value="ai-case"', text)
                        self.assertIn(f'href="/twojob/ai/{path.split("/")[2]}/"', text)
                self.assertFalse([i for i, count in page.ids.items() if count > 1], path)
                for src in page.assets:
                    self.assertTrue((out / src.lstrip('/')).is_file(), src)
            for path, page in pages.items():
                for link in page.links:
                    if link.netloc:
                        self.assertEqual(link.scheme, 'https')
                        continue
                    target = link.path or path
                    if target == '/twojob/excel/orders.xlsx':
                        self.assertEqual(path, '/twojob/ai/excel/')
                        self.assertTrue((out / target[1:]).read_bytes().startswith(b'PK'))
                        continue
                    if '/media/' in target:
                        self.assertTrue(target.startswith(path + 'media/'))
                        self.assertTrue((out / target[1:]).is_file())
                        continue
                    self.assertIn(target, pages, (path, link))
                    if link.fragment:
                        self.assertIn(link.fragment, pages[target].ids, (path, link))
            other = out / 'twojob' / 'other.html'
            other.write_text('preserve')
            clean_generated(out)
            self.assertTrue(other.exists())
            self.assertFalse(list((out / 'twojob').glob('ai/*/media/*')))
            self.assertFalse((out / 'twojob/excel/orders.xlsx').exists())
            self.assertFalse(list((out / 'twojob').glob('*/**/index.html')))
            self.assertFalse(list((out / 'assets').glob('tjguide-*')))
