"""Run with python3 -m unittest twojob.test_guides from the repository root."""
from collections import Counter
import csv
import re
from xml.etree import ElementTree
from zipfile import ZipFile
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from urllib.parse import urlsplit

from build import _hashed
from .calculator import render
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
    def test_review_worksheet(self):
        from .review import visual_position, worksheet
        from .posters import LABELS
        first = ['shorts', 'pet', 'notion']
        rows = list(worksheet(first))
        self.assertEqual(sum(' · 미검수' in r for r in rows), len(first))
        for slug in first:
            self.assertTrue(any(f'(`{slug}`) | {LABELS[slug]} | 첫 작업 절' in r for r in rows))
        for slug in load_articles():
            self.assertTrue(LABELS[slug].strip(), slug)
        self.assertEqual(visual_position('<section id="work">글</section><figure>표</figure>'), '다른 절')
        self.assertEqual(visual_position('<!--CALCULATOR-->'), '별도 도표 없음')
        with self.assertRaisesRegex(ValueError, '없는 원고'):
            list(worksheet(['missing-article']))

    def test_barista_shifts_and_travel(self):
        meta, _ = load_articles()['barista']
        widget = render(meta)
        self.assertEqual(meta['calc']['exampleLimit'], 16)
        for visits in (0, 12, 14, 16):
            self.assertIn(f'data-volume="{visits}">', widget)
        for value in (30, 60):
            self.assertIn(f'data-assumption="prep" data-value="{value}"', widget)

    def test_monimo_and_triplink_independent_hours(self):
        guides = load_articles()
        for slug, amounts, hours in [('monimo', (0, 4622, 4442, 6594), (1, 2, 3)),
                                     ('triplink', (0, 1562, 39964, 1851), (2, 4))]:
            widget = render(guides[slug][0])
            for amount in amounts:
                self.assertIn(f'data-volume="{amount}">', widget)
            for value in hours:
                self.assertIn(f'data-assumption="base" data-value="{value}"', widget)
        self.assertIn('적립금 − 지출', render(guides['monimo'][0]))
        self.assertNotIn('data-volume="118761"', render(guides['triplink'][0]))

    def test_goshi_visit_counts_and_wages(self):
        widget = render(load_articles()['goshi'][0])
        for pay, job, visits in [(26000, 120, 14), (13000, 60, 28), (26000, 120, 12)]:
            self.assertIn(f'data-assumption="pay" data-value="{pay}" data-job="{job}" data-quantity="{visits}"', widget)
        self.assertIn('id="m-prep"', widget)

    def test_printshop_expenses_and_coupon_settlements(self):
        guides = load_articles()
        printshop = render(guides['printshop'][0])
        self.assertIn('장부상 남은 돈', printshop)
        self.assertNotIn('월수입 · 세전', printshop)
        for sales, expenses in [(1347954, 1804748), (3096210, 1491383),
                                (1873844, 1701956), (1943424, 1606842)]:
            self.assertIn(f'data-volume="{sales}" data-fixed="{expenses}"', printshop)
        coupon = render(guides['coupon'][0])
        for paid in (0, 1386, 8920, 17272):
            self.assertIn(f'data-volume="{paid}">', coupon)
        for widget, hours in [(printshop, (12, 18, 48)), (coupon, (15, 1))]:
            for value in hours:
                self.assertIn(f'data-assumption="base" data-value="{value}"', widget)

    def test_bmart_paid_time_and_shifts(self):
        widget = render(load_articles()['bmart'][0])
        for pay, job, shifts in [(41280, 240, 3), (61920, 360, 2), (43860, 240, 3)]:
            self.assertIn(f'data-assumption="pay" data-value="{pay}" data-job="{job}" data-quantity="{shifts}"', widget)
            self.assertEqual(job * shifts, 720)
        self.assertIn('id="m-prep"', widget)

    def test_expert_and_local_time_independent_of_cash(self):
        guides = load_articles()
        for slug, amounts, hours in [('expert', [0, 25413, 237184, 160946], [8, 16]),
                                     ('local', [0, 86000, 135000], [4, 8])]:
            meta, _ = guides[slug]
            self.assertEqual(meta['calc']['unit'], '원')
            widget = render(meta)
            for value in amounts:
                self.assertIn(f'data-volume="{value}">', widget)
            for value in hours:
                self.assertIn(f'data-assumption="base" data-value="{value}"', widget)
        self.assertIn('비용 뺀 판매대금', render(guides['local'][0]))

    def test_local_ai_case_shows_seller_checks(self):
        demo = features.read_cases()['local']
        self.assertTrue(demo['inline'])
        self.assertEqual(demo['url'], '/twojob/local/#ai-case')
        self.assertIn('data-case-show="draft"', demo['body'])
        self.assertIn('data-case-show="checked"', demo['body'])
        self.assertIn('USB 수신기', demo['body'])
        self.assertIn('IT동아', demo['body'])

    def test_cafeteria_shifts_have_travel_and_work(self):
        meta, _ = load_articles()['cafeteria']
        widget = render(meta)
        for volume in [0, 1, 2, 4]:
            self.assertIn(f'data-volume="{volume}"', widget)
        for key in ['prep', 'job', 'cost', 'pay', 'base', 'fixed']:
            self.assertIn(f'id="m-{key}"', widget)

    def test_brunch_and_bungeo_paired_scenarios(self):
        guides = load_articles()
        examples = {
            'brunch': [(9000, 0, 8), (9000, 0, 16), (0, 10000, 8)],
            'bungeo': [(2193700, 1174760, 45), (5058000, 2733870, 120), (0, 182240, 1)],
        }
        for slug, rows in examples.items():
            meta, _ = guides[slug]
            self.assertEqual(meta['calc']['unit'], '원')
            widget = render(meta)
            for income, expense, hours in rows:
                self.assertIn(f'data-volume="{income}" data-fixed="{expense}" data-base="{hours}"', widget)
            self.assertNotIn('id="m-threshold"', widget)
        self.assertIn('data-volume="1230800" data-fixed="" data-base="30"', render(guides['bungeo'][0]))

    def test_checkout_and_live_choices(self):
        guides = load_articles()
        for slug, unit, volumes in [('checkout', '회', [0, 2, 4, 5]), ('live', '원', [0, 12000, 14000])]:
            with self.subTest(slug=slug):
                meta, _ = guides[slug]
                self.assertEqual(meta['calc']['unit'], unit)
                widget = render(meta)
                for volume in volumes:
                    self.assertIn(f'data-volume="{volume}"', widget)
        self.assertIn('id="m-prep"', render(guides['checkout'][0]))
        self.assertNotIn('id="m-threshold"', render(guides['live'][0]))

    def test_laundry_paired_months_and_independent_hours(self):
        meta, _ = load_articles()['laundry']
        widget = render(meta)
        self.assertEqual(widget.count('data-volume='), 3)
        for sales, expenses in [(5152500, 2690071), (7258000, 2513805), (0, 1723000)]:
            self.assertIn(f'data-volume="{sales}" data-fixed="{expenses}"', widget)
        for hours in [13, 25]:
            self.assertIn(f'data-assumption="base" data-value="{hours}"', widget)

    def test_archive_shifts_and_voice_recording_presets(self):
        guides = load_articles()
        for slug, unit, volumes, field, coupled, pairs in [
            ('archive', '일', [0, 1, 2, 3], 'pay', 'job', [(50000, 90), (100000, 540)]),
            ('voice', '회', [0, 8, 16, 24], 'prep', 'quantity', [(5, 24), (15, 16)]),
        ]:
            with self.subTest(slug=slug):
                meta, _ = guides[slug]
                self.assertEqual(meta['calc']['unit'], unit)
                self.assertEqual(meta['calc']['exampleLimit'], max(volumes))
                widget = render(meta)
                for value in volumes:
                    self.assertIn(f'data-volume="{value}"', widget)
                for value, other in pairs:
                    self.assertRegex(widget, f'data-assumption="{field}" data-value="{value}"[^>]*data-{coupled}="{other}"')
        voice = render(guides['voice'][0])
        for value in [0, 39000]:
            self.assertIn(f'data-assumption="fixed" data-value="{value}"', voice)

    def test_bottle_days_and_prior_balance(self):
        meta, _ = load_articles()['bottle']
        self.assertEqual(meta['calc']['unit'], '일')
        self.assertEqual(meta['calc']['exampleLimit'], 4)
        self.assertEqual(meta['calc']['threshold'], 2000)
        widget = render(meta)
        self.assertIn('id="m-prior"', widget)
        for value in [0, 4, 7, 8]:
            self.assertIn(f'data-volume="{value}"', widget)
        for value in [100, 300, 500]:
            self.assertIn(f'data-assumption="pay" data-value="{value}"', widget)

    def test_sunday_attendance_and_clothing_payouts(self):
        guides = load_articles()
        for slug, unit, limit, volumes in [('sunday', '회', 4, [0, 1, 4, 5]),
                                           ('closet', '벌', 6, [0, 1, 3, 6])]:
            with self.subTest(slug=slug):
                meta, _ = guides[slug]
                self.assertEqual(meta['calc']['unit'], unit)
                self.assertEqual(meta['calc']['exampleLimit'], limit)
                widget = render(meta)
                for value in volumes:
                    self.assertIn(f'data-volume="{value}"', widget)
        closet = render(guides['closet'][0])
        for field, options in [('pay', [1800, 10600, 19400]), ('fixed', [0, 9000])]:
            for value in options:
                self.assertIn(f'data-assumption="{field}" data-value="{value}"', closet)

    def test_minigame_ad_revenue_is_a_monthly_amount(self):
        meta, _ = load_articles()['minigame']
        self.assertEqual(meta['calc']['unit'], '원')
        self.assertFalse(meta['calc'].get('threshold'))
        widget = render(meta)
        for amount in [0, 342, 30000]:
            self.assertIn(f'data-volume="{amount}"', widget)
        for field in ['fixed', 'base']:
            self.assertIn(f'id="m-{field}"', widget)
        for field in ['prior', 'job', 'pay']:
            self.assertNotIn(f'id="m-{field}"', widget)

    def test_packaging_shifts_and_excel_lessons(self):
        guides = load_articles()
        for slug, unit, volumes in [('packing', '일', [0, 1, 2, 4]), ('office', '회', [0, 1, 2, 4])]:
            meta, body = guides[slug]
            self.assertEqual(meta['calc']['unit'], unit)
            self.assertNotIn('id="ai-case"', body)
            widget = render(meta)
            for value in volumes:
                self.assertIn(f'data-volume="{value}"', widget)
        packing = render(guides['packing'][0])
        for pay, cost, job in [(95000, 8000, 420), (82500, 3000, 510)]:
            self.assertIn(f'data-assumption="pay" data-value="{pay}" data-cost="{cost}" data-job="{job}"', packing)
        office = render(guides['office'][0])
        for minutes in [225, 195]:
            self.assertIn(f'data-assumption="job" data-value="{minutes}"', office)

    def test_cafe_sales_presets_and_materials_rate(self):
        meta, body = load_articles()['cafe']
        self.assertEqual(meta['calc']['unit'], '원')
        self.assertNotIn('id="ai-case"', body)
        widget = render(meta)
        for sales, fixed in [(2300000, 1150000), (2260000, 1050000), (2180000, 1150000), (2450000, 1050000)]:
            self.assertIn(f'data-volume="{sales}" data-fixed="{fixed}"', widget)
        rates = re.findall(r'<input [^>]*id="m-materials"[^>]*>', widget)
        self.assertEqual(len(rates), 1)
        for attr in ['name="materials"', 'min="0"', 'max="99"', 'step="1"', 'value="29"']:
            self.assertIn(attr, rates[0])

    def test_cleaning_days_presentation_orders_and_book_copies(self):
        guides = load_articles()
        for slug, unit, volumes in [('pcclean', '일', [0, 11, 26, 27]),
                                    ('slides', '건', [0, 1, 2, 3]),
                                    ('paperbook', '권', [0, 1, 8, 17])]:
            with self.subTest(slug=slug):
                meta, body = guides[slug]
                self.assertEqual(meta['calc']['unit'], unit)
                widget = render(meta)
                for value in volumes:
                    self.assertIn(f'data-volume="{value}"', widget)
                self.assertNotIn('id="ai-case"', body)

    def test_cleaning_duration_slide_price_and_book_royalty_buttons(self):
        guides = load_articles()
        cleaning = render(guides['pcclean'][0])
        for minutes in (120, 180):
            self.assertIn(f'data-assumption="job" data-value="{minutes}"', cleaning)
        slides = render(guides['slides'][0])
        for pay, minutes in [(150000, 945), (100000, 1200)]:
            self.assertIn(f'data-assumption="pay" data-value="{pay}" data-job="{minutes}"', slides)
        books = render(guides['paperbook'][0])
        for amount in (1800, 2700):
            self.assertIn(f'data-assumption="pay" data-value="{amount}"', books)

    def test_return_trip_proofreading_scope_and_enrolment(self):
        guides = load_articles()
        for slug, choices, answer in [
                ('haul', ['data-value="90000" data-cost="35000"', 'data-value="180600" data-cost="15000"'], '39,200원'),
                ('proofread', ['data-job="135" data-quantity="8"', 'data-job="315" data-quantity="4"'], '365,984원'),
                ('boardclass', ['data-value="12000"', 'data-value="42000"'], '307,200원')]:
            meta, body = guides[slug]
            widget = render(meta)
            for choice in choices:
                self.assertIn(choice, widget)
            self.assertIn(answer, body)
            self.assertEqual('id="ai-case"' in body, slug == 'proofread')
        widget = render(guides['boardclass'][0])
        self.assertNotIn('name="job"', widget)
        self.assertIn('월·수·금', widget)

    def test_proofread_recipe_keeps_the_two_matching_pages(self):
        case = features.read_cases()['proofread']
        self.assertTrue(case['inline'])
        self.assertEqual(case['url'], '/twojob/proofread/#ai-case')
        for summary in ['110g', '호두 20g', '우유 100mL']:
            self.assertIn(summary, case['body'])
        pages = ['12', '26', '43']
        self.assertEqual(re.findall(r'data-case-show="([0-9]+)"', case['body']), pages)
        self.assertEqual(re.findall(r'data-case="([0-9]+)"', case['body']), pages)

    def test_kitchen_shifts_design_fees_and_rental_expenses(self):
        guides = load_articles()
        for slug, key, amounts, answer in [
                ('dish', 'pay', [31500, 63000], '228,000원'),
                ('cardnews', 'pay', [78330, 117495], '303,320원'),
                ('dance', 'fixed', [1500000, 2500000], '442,535원')]:
            meta, body = guides[slug]
            widget = render(meta)
            for amount in amounts:
                self.assertIn(f'data-assumption="{key}" data-value="{amount}"', widget)
            self.assertIn(answer, body)
            self.assertEqual('id="ai-case"' in body, slug == 'cardnews')
        dish = render(guides['dish'][0])
        self.assertIn('data-value="31500" data-job="180"', dish)
        self.assertIn('data-value="63000" data-job="420"', dish)
        for value in (0, 2057465, 2314732):
            self.assertIn(f'data-volume="{value}"', render(guides['dance'][0]))

    def test_cardnews_shows_five_panels_for_one_order(self):
        demo = features.read_cases()['cardnews']
        self.assertTrue(demo['inline'])
        self.assertEqual(demo['url'], '/twojob/cardnews/#ai-case')
        self.assertIn('9,000원', demo['body'])
        self.assertIn('data-cn-save', demo['body'])
        numbers = list('12345')
        self.assertEqual(re.findall(r'data-case-show="([0-9]+)"', demo['body']), numbers)
        self.assertEqual(re.findall(r'data-case="([0-9]+)"', demo['body']), numbers)

    def test_wedding_shift_invitation_and_emoji_estimates(self):
        guides = load_articles()
        for slug, key, amounts, answer in [
                ('giftdesk', 'cost', [3000, 10000, 20000], '188,000원'),
                ('invite', 'fixed', [0, 62950], '15,020원'),
                ('kakao', 'fixed', [0, 10000, 30000], '2,068,774원')]:
            meta, body = guides[slug]
            widget = render(meta)
            for amount in amounts:
                self.assertIn(f'data-assumption="{key}" data-value="{amount}"', widget)
            self.assertIn(answer, body)
            self.assertEqual('id="ai-case"' in body, slug == 'invite')
        for value in (0, 2139344, 3449627):
            self.assertIn(f'data-volume="{value}"', widget)

    def test_invitation_calendar_starts_with_the_right_day(self):
        demo = features.read_cases()['invite']
        self.assertTrue(demo['inline'])
        self.assertEqual(demo['url'], '/twojob/invite/#ai-case')
        self.assertIn('2027년 5월 15일 토요일', demo['body'])
        self.assertIn('data-month="2027-06-13"', demo['body'])
        self.assertIn('data-download', demo['body'])
        dates = re.findall(r'<text [^>]*>([0-9]+)</text>', demo['body'])
        self.assertEqual(list(map(int, dates)), list(range(1, 32)))

    def test_weekend_travel_and_seller_ads(self):
        guides = load_articles()
        for slug, key, values in [('dress', 'cost', [4000, 10000, 20000]),
                                  ('mingle', 'cost', [3000, 16500]),
                                  ('consign', 'fixed', [0, 484051, 584051])]:
            widget = render(guides[slug][0])
            for value in values:
                self.assertIn(f'data-assumption="{key}" data-value="{value}"', widget)
        self.assertIn('38만 4천 원', guides['dress'][1])
        self.assertIn('156,960원', guides['mingle'][1])
        self.assertIn('482,832원', guides['consign'][1])

    def test_consign_product_losses_include_items_without_sales(self):
        demo = features.read_cases()['consign']
        self.assertTrue(demo['inline'])
        self.assertEqual(demo['url'], '/twojob/consign/#ai-case')
        body = demo['body']
        def rows(key):
            raw = re.search(r'<textarea data-' + key + r'[^>]*>(.*?)</textarea>', body, re.S)[1]
            return [(name, int(value)) for name, value in csv.reader(raw.splitlines(), delimiter='\t')]
        by_product = Counter()
        for name, value in rows('orders'):
            by_product[name] += value
        by_product.subtract(dict(rows('ads')))
        losses = {key: -value for key, value in by_product.items() if value < 0}
        self.assertEqual(losses, {'수세미': 2000, '컵솔': 1000})
        for key, value in losses.items():
            self.assertIn(f'{key} · {value:,}원 손해', body)

    def test_tutor_lesson_costs_study_sales_and_car_statements(self):
        guides = load_articles()
        tutor = render(guides['tutor'][0])
        for pay, cost, job, prep in [(160000, 56000, 480, 360), (80000, 48000, 240, 180), (160000, 16000, 480, 360)]:
            self.assertIn(f'data-assumption="pay" data-value="{pay}" data-cost="{cost}" data-job="{job}" data-prep="{prep}"', tutor)
        study = render(guides['study'][0])
        for sales in (4000000, 6000000, 9000000):
            self.assertIn(f'data-volume="{sales}">', study)
        towncar = render(guides['towncar'][0])
        for earned, spent, hours in [(0, 100000, 1), (918355, 372760, 8), (681861, 304687, 6), (636672, 280832, 9)]:
            self.assertIn(f'data-volume="{earned}" data-fixed="{spent}" data-base="{hours}"', towncar)
        self.assertNotIn('data-volume="818661"', towncar)

    def test_scooter_fuel_scrub_prices_and_contest_balance(self):
        guides = load_articles()
        for key, name, values in [('scooter', 'cost', (500, 1000)), ('scrub', 'pay', (3000, 2500))]:
            widget = render(guides[key][0])
            for amount in values:
                self.assertIn(f'data-assumption="{name}" data-value="{amount}"', widget)
        contest = render(guides['contest'][0])
        for amount, prior in [(33440, 0), (0, 33440), (8932, 33440), (624000, 0)]:
            self.assertIn(f'data-volume="{amount}" data-prior="{prior}"', contest)
        self.assertIn('42,372원', guides['contest'][1])
        self.assertIn('7,060원', guides['scrub'][1])
        self.assertIn('20,000원', guides['scooter'][1])

    def test_carwash_equipment_sponsor_rates_and_premium_hours(self):
        guides = load_articles()
        for key, name, values in [('carwash', 'fixed', (0, 250000)),
                                  ('carwash', 'cost', (2000, 4000)),
                                  ('sponsor', 'pay', (5000, 10000)),
                                  ('premium', 'base', (8, 16))]:
            widget = render(guides[key][0])
            for amount in values:
                self.assertIn(f'data-assumption="{name}" data-value="{amount}"', widget)
        self.assertIn('3만 8천 원', guides['carwash'][1])
        self.assertIn('두 달 모두 한 건씩', guides['sponsor'][1])
        self.assertIn('31,276원', guides['premium'][1])

    def test_futsal_resale_and_document_sales(self):
        guides = load_articles()
        game = render(guides['futsal'][0])
        for cost in (3000, 0):
            self.assertIn(f'data-assumption="cost" data-value="{cost}"', game)
        shoe = render(guides['resale'][0])
        for price in (200000, 195000, 190000):
            pay = price - round((2500 + price * .06) * 1.1)
            self.assertIn(f'data-assumption="pay" data-value="{pay}"', shoe)
            self.assertIn(f'{pay:,}원', guides['resale'][1])
        docs = render(guides['notes'][0])
        prior = 0
        for amount in (1500, 1600, 2000, 4950):
            self.assertIn(f'data-volume="{amount}" data-prior="{prior}"', docs)
            prior += amount
        self.assertIn(f'{prior:,}원', guides['notes'][1])

    def test_shop_hours_app_balance_and_location_fees(self):
        guides = load_articles()
        store = render(guides['store'][0])
        for pay, cost in [(32100, 2000), (37450, 2000), (37450, 10000)]:
            self.assertIn(f'data-value="{pay}" data-cost="{cost}" data-job="180"', store)
        app, ledger = guides['app']
        self.assertIn('id="app-income"', ledger)
        self.assertIn('data-view="net"', ledger)
        for gross, prior in [(70, 0), (12152, 34468), (9492, 132398)]:
            self.assertIn(f'data-volume="{gross}" data-prior="{prior}"', render(app))
        for amount, minutes in [(59400, 180), (178200, 540)]:
            self.assertIn(f'data-value="{amount}" data-job="{minutes}"', render(guides['home'][0]))


    def test_weekends_and_income_presets(self):
        guides = load_articles()
        caddie, calendar = guides['caddie']
        seasons = re.findall(r'data-sat="([0-9,]+)" data-sun="([0-9,]+)"', calendar)
        self.assertEqual(seasons, [
            ('11,14,2350000', '9,13,2700001'),
            ('13,13,3860000', '14,14,3900000'),
            ('13,13,4020000', '12,13,3160000'),
            ('6,13,1020000', '6,12,990000'),
        ])
        self.assertIn('data-value="320000" data-job="660"', render(caddie))
        imports, practice = guides['imports']
        for margin, hours in [(621494, 84), (1019594, 93), (908306, 90)]:
            self.assertIn(f'data-volume="{margin}" data-base="{hours}"', render(imports))
        self.assertEqual(practice.count('id="ai-case"'), 1)
        self.assertIn('data-case="source"', practice)
        zem = render(guides['zepeto'][0])
        for name in ['prior', 'rate', 'fixed', 'base']:
            self.assertIn(f'name="{name}"', zem)
        self.assertNotIn('name="pay"', zem)
        for n in [227, 228]:
            self.assertIn(f'data-volume="{n}"', zem)


    def test_ledger_months_and_course_production(self):
        guides = load_articles()
        ice = render(guides['ice'][0])
        for amount, spend in [(6940600, 7225878), (10770200, 9579700), (10889800, 9871791), (11344600, 9050069)]:
            self.assertIn(f'data-volume="{amount}" data-fixed="{spend}"', ice)
        self.assertIn('상품값·월세 등 총지출', ice)
        ride = render(guides['petride'][0])
        for amount, spend, hours in [(0, 0, 1), (431196, 19857, 20), (516922, 33657, 28)]:
            self.assertIn(f'data-volume="{amount}" data-fixed="{spend}" data-base="{hours}"', ride)
        course = render(guides['course'][0])
        for hours in [20, 2]:
            self.assertIn(f'data-assumption="base" data-value="{hours}"', course)

    def test_milk_art_stay(self):
        guides = load_articles()
        for slug, field in [('milk', 'job'), ('art', 'job'), ('stay', 'pay')]:
            meta, story = guides[slug]
            self.assertEqual(render(meta).count(f'data-assumption="{field}"'), 4 if slug == 'stay' else 2)
            self.assertIn('id="demand"', story)
        self.assertIn('id="milk-by"', guides['milk'][1])
        self.assertIn('배달 전후 이동', render(guides['milk'][0]))
        art = render(guides['art'][0])
        self.assertIn('id="m-prior"', art)
        self.assertIn('data-value="90" data-quantity="2"', art)
        stay = render(guides['stay'][0])
        for pay, cost, teams in [(58065, 8000, 8), (116130, 10000, 4),
                                 (58065, 8000, 7), (116130, 10000, 3)]:
            self.assertIn(f'data-value="{pay}" data-cost="{cost}" data-quantity="{teams}"', stay)

    def test_recurring_work_and_non_cash_rewards(self):
        guides = load_articles()
        for slug in ('warehouse', 'event', 'clip'):
            meta, text = guides[slug]
            self.assertIn('id="demand"', text)
            self.assertNotIn('id="ai-case"', text)
            html = render(meta)
            if slug == 'clip':
                self.assertIn('월 활동비 계산기', html)
                self.assertEqual(html.count('data-period="'), 3)
                self.assertIn('id="monthlyPoints"', html)
                for name in ('monthlyGoal', 'monthlyNet', 'monthlyHourly'):
                    self.assertNotIn(f'id="{name}"', html)
                self.assertIn('2027년', meta['calc']['note'])
            else:
                self.assertEqual(meta['calc']['unit'], '일')
                self.assertIn('공제 전 일급', html)
                self.assertIn('왕복 이동', html)
                self.assertIn('id="monthlyGoal"', html)

    def test_focus_flex_stickers(self):
        guides = load_articles()
        for slug in ('focus', 'flex'):
            meta, story = guides[slug]
            self.assertEqual(meta['calc']['exampleLimit'], 1)
            self.assertIn('data-assumption="prep"', render(meta))
            self.assertNotIn('id="ai-case"', story)
        meta, story = guides['stickers']
        self.assertIn('id="ai-case"', story)
        self.assertIn('class="png-check"', story)
        self.assertIn('type="file"', story)
        self.assertIn('id="m-prior"', render(meta))
        self.assertRegex(render(meta), r'id="m-prior"[^>]*value="1069"')
        self.assertIn('13,954원', story)
        self.assertIn('5,023원', story)

    def test_extra_room_ebook(self):
        guides = load_articles()
        for key, unit, assumption in [('extra', '일', 'job'), ('room', '원', 'fixed'), ('ebook', '권', 'base')]:
            meta, story = guides[key]
            self.assertEqual(meta['calc']['unit'], unit)
            self.assertEqual(render(meta).count(f'data-assumption="{assumption}"'), 2)
            self.assertNotIn('id="ai-case"', story)
        extra = render(guides['extra'][0])
        self.assertIn('공제 전 일급', extra)
        self.assertRegex(extra, r'id="m-job"[^>]*value="540"')
        self.assertRegex(extra, r'id="m-prep"[^>]*value="60"')
        room = render(guides['room'][0])
        for teams in (0, 8, 9, 10):
            self.assertIn(f'data-volume="{teams*100000}" data-base="{teams*1.5:g}"', room)
        self.assertNotIn('id="m-pay"', room)
        ebook = render(guides['ebook'][0])
        self.assertIn('한 권당 작가 몫', ebook)
        self.assertNotIn('threshold', guides['ebook'][0]['calc'])
        self.assertIn('35,000원', guides['ebook'][1])

    def test_handler_market_serial(self):
        guides = load_articles()
        for slug, field in [('handler', 'pay'), ('market', 'fixed'), ('serial', 'pay')]:
            meta, story = guides[slug]
            self.assertEqual(render(meta).count(f'data-assumption="{field}"'), 2)
            self.assertEqual('id="ai-case"' in story, slug == 'serial')
        handler = render(guides['handler'][0])
        for fee, cost, minutes in [(7000, 0, 60), (8000, 2000, 80)]:
            self.assertIn(f'data-value="{fee}" data-cost="{cost}" data-job="{minutes}"', handler)
        self.assertEqual(guides['handler'][0]['calc']['exampleLimit'], 8)
        market = render(guides['market'][0])
        for fixed in [35000, 5000]:
            self.assertIn(f'data-assumption="fixed" data-value="{fixed}"', market)
        self.assertEqual(guides['market'][0]['calc']['exampleLimit'], 12)
        serial = render(guides['serial'][0])
        for pay in (857, 670):
            self.assertIn(f'data-assumption="pay" data-value="{pay}"', serial)

    def test_serial_reference_passages_and_result(self):
        example = features.read_cases()['serial']
        self.assertTrue(example['inline'])
        body = example['body']
        self.assertIn('data-case-show="compare"', body)
        self.assertIn('data-case-show="pages" hidden', body)
        self.assertEqual(body.count('<mark>'), 2)
        self.assertIn('목요일 아침, 손님이 녹색 코트를 찾아갔다.', body)
        self.assertIn('어제 그가 남색 코트를 찾아갈 때', body)

    def test_shopper_snap_used(self):
        guides = load_articles()
        for slug, field in [('shopper', 'prep'), ('snap', 'pay'), ('used', 'pay')]:
            meta, story = guides[slug]
            self.assertEqual(render(meta).count(f'data-assumption="{field}"'), 2)
            self.assertNotIn('id="ai-case"', story)
        shopper = render(guides['shopper'][0])
        self.assertIn('왕복 이동', shopper)
        self.assertRegex(shopper, r'id="m-job"[^>]*value="50"')
        snap = render(guides['snap'][0])
        for fee, minutes in [(70000, 90), (80000, 120)]:
            self.assertIn(f'data-value="{fee}" data-job="{minutes}"', snap)
        self.assertIn('왕복 이동·파일 전달', snap)
        used = render(guides['used'][0])
        self.assertIn('매입비와 포장비', used)
        for pay in (4500, 1200):
            self.assertIn(f'data-assumption="pay" data-value="{pay}"', used)

    def test_label_vend_video(self):
        guides = load_articles()
        for slug, field in [('label', 'base'), ('vend', 'fixed'), ('video', 'fixed')]:
            meta, story = guides[slug]
            calc = render(meta)
            self.assertEqual(meta['calc']['unit'], '원')
            self.assertNotIn('id="m-pay"', calc)
            self.assertEqual(calc.count(f'data-assumption="{field}"'), 2)
            self.assertNotIn('id="ai-case"', story)
        self.assertIn('작업 보수로 계산', render(guides['label'][0]))
        vend = render(guides['vend'][0])
        for pct in (40, 45):
            self.assertIn(f'data-volume="{4116300 * pct // 100}">매출의 {pct}%', vend)
        video = guides['video'][1]
        self.assertIn('2027년 2월 1일', video)
        self.assertIn('id="watch-minutes"', video)
        self.assertIn('806.82달러', video)
        self.assertIn('813.08달러', video)

    def test_products_and_cleaning(self):
        guides = load_articles()
        cleaning = guides['cleaning'][0]
        self.assertEqual(cleaning['title'], '가정집 청소 알바')
        self.assertIn('가사 청소', cleaning['tags'])
        product, article = guides['products']
        self.assertEqual(product['title'], '쇼핑몰 상품 등록 외주')
        self.assertIn('href="/twojob/ai/products/"', article)
        for item in ('14306', '14666', '14944', '193,400원', '23,499원', 'id="outfit-time"'):
            self.assertIn(item, article)

    def test_new_guides(self):
        guides = load_articles()
        for slug in ('exam', 'typing', 'shirts'):
            self.assertIn('id="demand"', guides[slug][1])
        self.assertIn('82,195원', guides['exam'][1])
        self.assertIn('23,499원', guides['typing'][1])
        self.assertIn('4,296원', guides['shirts'][1])
        self.assertIn('id="exam-minutes"', guides['exam'][1])
        self.assertIn('id="shirt-sales"', guides['shirts'][1])
        post = features.read_cases()['typing']
        self.assertEqual(post['url'], '/twojob/typing/#ai-case')
        self.assertEqual(len(post['media']), 3)
        with (features.SOURCE / 'typing/media/orders.csv').open(encoding='utf-8-sig') as f:
            rows = list(csv.reader(f))
        displayed = re.findall(r'<tr[^>]*>(.*?)</tr>', post['body'])
        self.assertEqual([re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', row) for row in displayed], rows)
        self.assertEqual(len(rows), 9)
        self.assertEqual([(r[0], r[2], r[3]) for r in rows if r[1] == '소금빵'],
                         [('연못점', '12', '1800'), ('숲길점', '21', '1800')])

    def test_schedules(self):
        guides = load_articles()
        for slug, limit, income in [('korean', 4, '28,140원'), ('wedding', 2, '97,000원'),
                                    ('parking', 20, '28,000원')]:
            meta, article = guides[slug]
            self.assertEqual(meta['calc']['exampleLimit'], limit)
            self.assertIn(income, article)
            self.assertEqual('id="ai-case"' in article, slug == 'korean')
        lesson_buttons = re.findall(r'data-volume="(\d+)" data-base="(\d+)"', render(guides['korean'][0]))
        self.assertEqual(lesson_buttons, [('0', '2'), ('0', '6'), ('2', '4'), ('3', '3'), ('4', '0')])

    def test_variable_earnings(self):
        guides = load_articles()
        for slug, threshold in [('blog', 50000), ('elements', 100000), ('survey', 2000)]:
            meta, article = guides[slug]
            settings = render(meta)
            self.assertEqual(meta['calc']['threshold'], threshold)
            self.assertNotIn('1건', settings)
            self.assertIn('id="m-prior"', settings)
            self.assertEqual('id="m-threshold"' in settings, slug == 'blog')
            self.assertIn('data-volume="0"', settings)
            self.assertNotIn('id="ai-case"', article)
        rows = [int(v) for v in re.findall(r'<meter [^>]*value="(\d+)"', guides['blog'][1])]
        self.assertEqual(rows, [sum([3032, 1044, 2500, 173, 1669, 319, 318, 2047, 599]), 50000])
        self.assertEqual(rows[1], guides['blog'][0]['calc']['threshold'])
        self.assertIn(f'{rows[1] - rows[0]:,}원', guides['blog'][1])
        self.assertEqual(guides['delivery'][0]['calc']['exampleLimit'], 8)

    def test_monthly_totals_without_balance(self):
        guides = load_articles()
        for slug in ('affiliate', 'driver'):
            meta, story = guides[slug]
            page = render(meta)
            self.assertNotIn('threshold', meta['calc'])
            self.assertNotIn('id="m-prior"', page)
            self.assertNotIn('잔액', page)
            self.assertIn('id="m-fixed"', page)
            self.assertIn('id="m-base"', page)
            self.assertNotIn('id="m-job"', page)
            self.assertIn(f'data-volume="{meta["calc"]["quantity"]}"', page)
            self.assertNotIn('id="ai-case"', story)

    def test_story_comparisons(self):
        guides = load_articles()
        for slug, key, choices in [('survey', 'base', ['2', '3']),
                                   ('affiliate', 'fixed', ['0', '20000']),
                                   ('driver', 'fixed', ['16000', '32000'])]:
            meta, article = guides[slug]
            page = render(meta)
            self.assertEqual(re.findall(f'data-assumption="{key}" data-value="([0-9]+)"', page), choices)
            self.assertEqual(int(choices[0]), meta['calc'][key])
            self.assertIn('id="m-' + key + '"', page)
            self.assertIn(f'data-volume="{meta["calc"]["quantity"]}"', page)
        self.assertIn('data-volume="63248">4건', render(guides['driver'][0]))

    def test_lesson(self):
        post = features.read_cases()['korean']
        self.assertEqual(post['url'], '/twojob/korean/#ai-case')
        with (features.SOURCE / 'korean/media/lesson.csv').open(encoding='utf-8-sig') as f:
            lessons = list(csv.reader(f))[1:]
        self.assertEqual(len(lessons), 6)
        panels = re.findall(r'<div data-case-show="call-(\d+)"[^>]*>(.*?)</div>', post['body'], re.S)
        self.assertEqual(len(panels), len(lessons))
        for i, ((number, panel), (title, note, staff, reply)) in enumerate(zip(panels, lessons), 1):
            self.assertEqual(number, str(i))
            self.assertIn(f'>{i}. {title}</button>', post['body'])
            self.assertIn(f'<strong>{note}</strong>', panel)
            self.assertIn(f'“{staff}”', panel)
            self.assertIn(f'“{reply}”', panel.split('<details>')[1])

    def test_ai_examples(self):
        posts = features.read_cases()
        for post in posts.values():
            self.assertTrue(post['lead'])
            self.assertTrue(post['intro'])
            self.assertIn(post['lead'], post['body'])
            self.assertNotIn('<!--RESULT-->', post['body'])
            demos = re.findall(r'<figure [^>]*data-case-demo[^>]*>(.*?)</figure>', post['body'], re.S)
            self.assertTrue(demos)
            for demo in demos:
                buttons = re.findall(r'data-case="([^"]+)"', demo)
                panels = re.findall(r'data-case-show="([^"]+)"', demo)
                self.assertEqual(set(buttons), set(panels))
                self.assertEqual(demo.count('aria-pressed="true"'), 1)

        def rows(section, filename):
            with (features.SOURCE / section / 'media' / filename).open(encoding='utf-8-sig') as f:
                return list(csv.reader(f))[1:]

        def seconds(clock):
            h, m, s = map(int, clock.split(':'))
            return 3600*h + 60*m + s

        # 카드에서 예고한 사진과 실제로 열리는 사진의 검색어가 맞는지 대조한다.
        photo = posts['stock']
        key = Path(photo['image']).stem
        self.assertIn(f'data-case="{key}" aria-pressed="true"', photo['body'])
        self.assertIn(f'data-case-show="{key}">', photo['body'])
        active_row = next(r for r in rows('stock', 'keywords.csv') if r[0] == photo['image'])
        named_terms = re.findall(r'‘([^’]+)’', photo['summary'])
        self.assertTrue(named_terms)
        self.assertTrue(set(named_terms).issubset(active_row[4].split(', ')))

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
        reused = renamed = changed = 0
        stock = posts['stock']['body']
        for name, title, tags, revised, edited, _, source, author, _ in photos:
            self.assertIn(f'ai/stock/media/{name}', posts['stock']['media'])
            original, final = tags.split(', '), edited.split(', ')
            self.assertEqual((len(original), len(final)), (6, 6))
            reused += sum((Counter(original) & Counter(final)).values())
            renamed += title != revised
            changed += title != revised or tags != edited
            panel = stock.split(f'data-case-show="{Path(name).stem}"', 1)[1].split('data-case-show=',1)[0]
            for item in [title, revised, *original, *final]:
                self.assertIn(item, panel)
            for item in [source, author]:
                self.assertIn(item, stock)
            for deleted in Counter(original) - Counter(final):
                self.assertIn(f'<del>{deleted}</del>', panel)
            for added in Counter(final) - Counter(original):
                self.assertIn(f'<ins>{added}</ins>', panel)
        self.assertEqual((reused, renamed, changed), (33, 4, 5))
        self.assertIn(f'36개 중 {reused}개 유지', posts['stock']['lead'])
        self.assertEqual(stock.count('class="was-changed"'), 36-reused)
        self.assertIn('자막 추가', posts['shorts']['body'])
        self.assertIn('질문 생략', posts['shorts']['body'])
        self.assertIn('길이 조정', posts['shorts']['body'])

        with ZipFile(features.SOURCE.parent / 'articles/excel/orders.xlsx') as workbook:
            doc = ElementTree.fromstring(workbook.read('xl/worksheets/sheet1.xml'))
            cells = {c.get('r'): c.findtext('{*}v') for c in doc.iter() if c.tag.endswith('}c')}
        formulas = {c.get('r'): c.findtext('{*}f') for c in doc.iter() if c.tag.endswith('}c')}
        displayed = re.findall(r'<code data-copy>(.*?)</code>', posts['excel']['body'])
        self.assertEqual([unescape(f.replace('<wbr>', '')) for f in displayed],
                         ['=' + formulas[c] for c in ('C9', 'D9')])
        for col in ('C','D'):
            for row in (10, 11):
                self.assertEqual(formulas[col+str(row)], formulas[col+'9'].replace('$B9', '$B'+str(row)))
        self.assertEqual(cells['B317'], 'ORD-300')
        self.assertEqual(cells['C12'], '117')
        self.assertEqual(cells['D12'], '3482000')
        self.assertIn('3,482,000원', posts['excel']['body'])
        excel = posts['excel']['body']
        positions = [excel.index(item) for item in ('요청한 계산 조건', posts['excel']['lead'],
                     'data-case="cancel"', '<details class="formula-fold">', '=COUNTIFS(', '=SUMIFS(')]
        self.assertEqual(positions, sorted(positions))
        self.assertFalse(re.search(r'<code data-copy>', excel.split('<details', 1)[0]))

        notion = posts['notion']['body']
        trip, picker, _ = notion.split('</figure>', 2)
        self.assertEqual(re.findall(r'data-case="([^"]+)"', trip), ['day3','day4'])
        self.assertIn('4월 10일', trip)
        self.assertEqual(trip.count('class="fish-event"'), 2)
        self.assertEqual(re.findall(r'data-case="([^"]+)"', picker), ['budget', 'books', 'fees'])
        self.assertEqual(picker.count('data-kit-change'), 3)
        for panel in picker.split('data-case-show=')[1:]:
            self.assertIn('data-base', panel)
            self.assertIn('data-alt hidden', panel)
            self.assertEqual(panel.count('data-kit-change'), 1)
        self.assertIn('이직 준비표에서 직접 체크해 보기', notion)
        self.assertLess(notion.index('class="more-example"'), notion.index('id="applications"'))
        self.assertIn('id="applications"', notion)
        self.assertEqual(notion.count('data-application'), 3)
        self.assertEqual(notion.count('data-done'), 3)
        self.assertEqual(notion.count(' checked>'), 1)
        self.assertLess(notion.index('노션 에이전트'), notion.index('data-application'))
        self.assertLess(notion.index('data-application'), notion.index('id="buyer"'))
        self.assertLess(notion.index('id="buyer"'), notion.index('<details class="plan-request">'))
        self.assertIn('data-copy=', notion.split('<details class="plan-request">')[1].split('</details>')[0])
        self.assertIn('data-copy=', notion.split('<details class="trip-request">')[1].split('</details>')[0])
        self.assertNotIn('data-copy', trip)
        for request in re.finditer('<blockquote', notion):
            before = notion[:request.start()]
            self.assertGreater(before.rfind('<details'), before.rfind('</details>'))
        self.assertIn('data-case="todo"', notion)
        self.assertIn('data-plan-reset', notion)
        self.assertIn('잡조로에서 재현', notion)
        self.assertIn('notion.com/ko/help/guides/', notion)
        self.assertNotIn('applications.csv', notion)
        self.assertIn('data-case="board"', notion)
        self.assertIn('data-switch-days', notion)
        self.assertEqual(re.findall(r'data-january-day="([0-9]+)"', notion), ['8', '9', '10'])
        self.assertIn('notion.com/ko/help/formulas', notion)
        pet = posts['pet']['body']
        message = pet.split('data-case-show="message">')[1].split('</p>')[0]
        log = pet.split('data-case-show="log"')[1].split('</div>')[0]
        self.assertEqual(message.count('.'), 3)
        self.assertEqual(log.count('<p>'), 3)
        for fact in ('새 사료', '물', '화장실', '놀이', '소파', '장난감', '퇴실'):
            self.assertIn(fact, message)
            self.assertIn(fact, log)
        for slug in ('stock','products','excel','shorts','pet','typing','korean'):
            source = posts[slug]['body']
            self.assertLess(source.index('data-case-demo'),source.index('<blockquote'))
            for match in re.finditer('<blockquote', source):
                before = source[:match.start()]
                self.assertGreater(before.rfind('<details'), before.rfind('</details>'))
                self.assertIn('</details>', source[match.end():])

        options = rows('products', 'options.csv')
        reviewed = rows('products', 'review.csv')
        mug = posts['products']['body'].split('</figure>', 1)[0]
        for option, key in zip(options[:3], ('ivory', 'olive', 'cobalt')):
            _, _, color, price, amount, _ = option
            button = mug.split(f'data-case="{key}"')[1].split('</button>')[0]
            self.assertIn(color, button)
            self.assertIn(f'{int(price):,}원', button)
            self.assertIn(amount+'개', button)
            preview = mug.split(f'data-case-show="{key}"')[1].split('</strong>')[0]
            self.assertIn('재고 '+amount+'개' if int(amount) else '품절', preview)
        self.assertEqual(len(options), 12)
        self.assertEqual(sum(bool(v) for r in options for v in r[3:5]), 22)
        available = sum(bool(r[3] and r[4]) and int(r[4]) > 0 for r in options)
        stockout = sum(r[4] == '0' for r in options)
        missing = len(options) - available - stockout
        breakdown = posts['products']['body'].split('data-case-show="all"', 1)[1].split('</table>')[1].split('</p>')[0]
        self.assertEqual(re.findall(r'(\d+)줄', breakdown),
                         list(map(str, (len(options), available, stockout, missing))))
        pouch = posts['products']['body'].split('data-case-show="pouch">')[1].split('</table>')[0]
        self.assertEqual(pouch.count('<th scope="row">'), 4)
        self.assertEqual(pouch.count('11,500원'), 2)
        self.assertEqual([r[:6] for r in reviewed], options)
        self.assertEqual(len({r[0] for r in options}), 12)
        self.assertEqual([r[0] for r in reviewed if r[7]], ['P04', 'T02'])
        self.assertEqual([r[0] for r in options if r[4] == '0'], ['M02', 'C03'])
        self.assertEqual([(r[0],r[3],r[4]) for r in options if not r[3] or not r[4]],
                         [('P04','11500',''), ('T02','','2')])
        self.assertEqual(next(r[4] for r in options if r[0]=='C01'), '12')
        panel = posts['products']['body'].split('data-case-show="all"', 1)[1].split('</table>')[0]
        for code, name, option, price, stock, _ in options:
            qty = stock + ('세트' if code.startswith('C') else '개') if stock else '확인 중'
            amount = f'{int(price):,}원' if price else '미정'
            row = panel.split(f'{code} · ', 1)[1].split('</tr>', 1)[0]
            self.assertEqual(re.sub('<[^>]+>', '', row), name + option + amount + qty)

    def test_work_scenes(self):
        guides = load_articles()
        expected = {
            'typing', 'bungeo', 'checkout', 'triplink', 'stock', 'exam', 'extra',
            'course', 'monimo', 'brunch', 'notes', 'coupon', 'survey', 'elements',
            'stickers', 'laundry', 'driver', 'local', 'sunday', 'dance',
        }
        scenes = {slug for slug, (_, html) in guides.items() if 'data-scene=' in html}
        self.assertFalse(expected - scenes)
        for slug in sorted(scenes):
            with self.subTest(slug=slug):
                work = guides[slug][1].split('</section>', 1)[0]
                self.assertEqual(work.count('data-scene='), 1)
                figure = re.search(rf'<figure [^>]*data-scene="{slug}".*?</figure>', work, re.S)
                self.assertIsNotNone(figure)
                scene = figure[0]
                self.assertIn('tj-scene', scene)
                self.assertIn('<figcaption', scene)
                self.assertRegex(scene, r'data-format="(interactive|chart|illustration)"')
                controls = '<button' in scene or '<input' in scene
                if 'data-format="interactive"' in scene:
                    self.assertTrue(controls)
                if controls:
                    self.assertIn('aria-live="polite"', scene)
                    self.assertTrue((Path(__file__).parent / 'articles' / slug / 'tools.js').is_file())
                if slug == 'stock':
                    self.assertIn('__SCENE_PHOTO__', scene)
                drawings = re.findall(r'<svg .*?</svg>', scene, re.S)
                if slug in expected and slug != 'stock':
                    self.assertTrue(drawings)
                self.assertEqual(len(drawings), scene.count('<svg'))
                ids = set(re.findall(r' id="([^"]+)"', scene))
                references = set(re.findall(r'(?:href="|url\()#([a-zA-Z0-9_-]+)', ''.join(drawings)))
                self.assertFalse(references - ids)
                for svg in drawings:
                    ElementTree.fromstring(svg)

    def test_preview(self):
        with TemporaryDirectory() as tmp:
            out = Path(tmp)
            entries = []
            search = generate(out, lambda path, title, desc, body, includes: includes + body, _hashed, entries)
            guides = load_articles()
            self.assertEqual({r['slug'] for r in search['jobs']}, guides.keys())
            paths = {'/twojob/'} | {f'/twojob/{slug}/' for slug in guides}
            posts = features.read_cases()
            reports = {p['url']:p for p in posts.values() if not p.get('inline')}
            inline_media = {post['url'].split('#')[0]: f'/twojob/ai/{slug}/'
                            for slug, post in posts.items() if post.get('inline')}
            self.assertEqual({r['url'] for r in search['jobs']}, paths - {'/twojob/'})
            self.assertEqual({r['url'] for r in search['cases']}, {p['url'] for p in posts.values()})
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
                    self.assertIn('class="case-start"', text)
                    self.assertIn(reports[path]['intro'], text)
                    self.assertIn(reports[path].get('tool_label', '실습에 사용한 도구 · Codex'), text)
                    if 'tool_label' in reports[path]:
                        self.assertNotIn('실습에 사용한 도구 · Codex', text)
                    for media in reports[path]['media']:
                        self.assertIn('/twojob/' + media, text)
                        self.assertEqual((out / 'twojob' / media).read_bytes(),
                                         (features.SOURCE / media[3:]).read_bytes())
                    self.assertIn('data-copy', text)
                    self.assertTrue(any('tjguide-cases.' in u and u.endswith('.js') for u in page.assets))
                    guide = reports[path]['guide']
                    if guide:
                        self.assertIn(f'/twojob/{guide}/#ai-case', text)
                    else:
                        self.assertIn('/twojob/#catalog', text)
                        self.assertNotIn('/#calculator', text)
                    self.assertEqual(page.ids['calculator'], 0)
                elif path == features.INDEX:
                    endings = {p['title'].endswith('?') for p in posts.values()}
                    self.assertEqual(endings, {True, False})
                    self.assertEqual(text.count('class="field-action"'), len(posts))
                    for post in posts.values():
                        self.assertIn(post['url'], text)
                        self.assertIn(post['title'], text)
                        self.assertIn(post['summary'], text)
                        self.assertIn(post['action'], text)
                        self.assertNotIn(post['lead'], text)
                elif path != '/twojob/':
                    self.assertEqual(page.ids['calculator'], 1)
                    self.assertEqual(page.ids['tj-data'], 1)
                    slug = path.split('/')[2]
                    has_scene = 'data-scene=' in guides[slug][1]
                    self.assertEqual(any('tjguide-scene.' in url for url in page.assets), has_scene)
                    self.assertNotIn('__SCENE_PHOTO__', text)
                    if has_scene:
                        folder = Path(__file__).parent / 'articles' / slug
                        for suffix, file in (('-scene', 'scene.css'), ('-tools', 'tools.js')):
                            urls = [src for src in page.assets if f'tjguide-{slug}{suffix}.' in src
                                    and src.endswith(Path(file).suffix)]
                            self.assertEqual(len(urls), int((folder / file).is_file()), slug)
                    if slug == 'stock':
                        photo = re.search(r'src="/assets/(tjguide-stock-scene\.[a-f0-9]{8}\.jpg)"', text)
                        self.assertIsNotNone(photo)
                        self.assertTrue((out / 'assets' / photo[1]).read_bytes().startswith(b'\xff\xd8'))
                    with_ai = slug in posts
                    inline = bool(posts.get(slug, {}).get('inline'))
                    self.assertEqual(page.ids['ai-case'], int(with_ai))
                    self.assertEqual('data-case-demo' in text, inline)
                    self.assertEqual(any('tjguide-cases.' in url for url in page.assets), inline)
                    if with_ai:
                        self.assertIn('value="ai-case"', text)
                    if inline:
                        self.assertIn('data-inline-case', text)
                        self.assertNotIn(f'href="/twojob/ai/{slug}/"', text)
                        for item in posts[slug]['media']:
                            self.assertIn('/twojob/' + item, text)
                            self.assertEqual((out / 'twojob' / item).read_bytes(),
                                             (features.SOURCE / item[3:]).read_bytes())
                    elif with_ai:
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
                        media_path = inline_media.get(path, path)
                        self.assertTrue(target.startswith(media_path + 'media/'))
                        self.assertTrue((out / target[1:]).is_file())
                        continue
                    self.assertIn(target, pages, (path, link))
                    if link.fragment:
                        self.assertIn(link.fragment, pages[target].ids, (path, link))
            other = out / 'twojob' / 'other.html'
            other.write_text('preserve')
            clean_generated(out)
            self.assertTrue(other.exists())
            self.assertFalse((out / 'twojob/index.html').exists())
            self.assertFalse(list((out / 'twojob').glob('ai/*/media/*')))
            self.assertFalse((out / 'twojob/excel/orders.xlsx').exists())
            self.assertFalse(list((out / 'twojob').glob('*/**/index.html')))
            self.assertFalse(list((out / 'assets').glob('tjguide-*')))
