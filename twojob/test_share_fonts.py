"""공유 그림에만 사용하는 글꼴과 직무 사전의 조판을 검증한다."""
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image, ImageChops, ImageFont

import seo


class ShareFontsTest(unittest.TestCase):
    def test_font_faces_and_layout(self):
        for name, expected in {
            "SCDream3.otf": ("S-Core Dream", "3 Light"),
            "SCDream5.otf": ("S-Core Dream", "5 Medium"),
            "SCDream6.otf": ("S-Core Dream", "6 Bold"),
            "NanumBarunGothic.ttf": ("NanumBarunGothic", "Regular"),
            "BlackHanSans-Regular.ttf": ("Black Han Sans", "Regular"),
        }.items():
            with self.subTest(name=name):
                font = seo._font(name, 26)
                self.assertEqual(font.getname(), expected)
                self.assertEqual(font.layout_engine, ImageFont.Layout.BASIC)

    def test_missing_or_changed_file_never_uses_installed_copy(self):
        self.addCleanup(seo._font_data.cache_clear)
        with TemporaryDirectory() as temp, patch.object(seo, "ASSETS", Path(temp)), \
                patch.dict("os.environ", {"LOCALAPPDATA": temp}):
            name = "SCDream6.otf"
            installed = Path(temp) / "Microsoft" / "Windows" / "Fonts" / name
            installed.parent.mkdir(parents=True)
            installed.write_bytes((seo.BASE / "assets/fonts" / name).read_bytes())
            seo._font_data.cache_clear()
            with self.assertRaisesRegex(RuntimeError, "읽을 수 없습니다"):
                seo._font(name, 92)
            (Path(temp) / "fonts").mkdir()
            (Path(temp) / "fonts" / name).write_bytes(b"changed")
            with self.assertRaisesRegex(RuntimeError, "원본과 다릅니다"):
                seo._font(name, 92)

    def test_guide_matches_published_job_with_same_copy(self):
        # PNG 압축 방식이 달라도 실제 화면의 픽셀은 같아야 한다.
        with Image.open(seo.ASSETS / "share/jobs/accounting.png") as reference:
            for detail in (False, True):
                with self.subTest(guide_detail=detail):
                    buf = BytesIO()
                    seo.og_image(buf, "회계·결산", "회사의 숫자를 맞춰 재무제표를 만드는 사람",
                                 "직무 사전 · 경영지원", "채용공고엔 안 나오는 진짜 모습",
                                 accent=(255, 196, 80), bg=(20, 16, 8), guide_detail=detail)
                    with Image.open(buf) as actual:
                        self.assertEqual(reference.size, actual.size)
                        self.assertIsNone(ImageChops.difference(reference, actual).getbbox())
