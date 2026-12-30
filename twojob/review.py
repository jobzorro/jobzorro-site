"""도감에서 누락을 찾을 작업표를 출력한다. 편집 평가와 사실 확인은 사람이 기록한다."""
import argparse
import re
from collections import Counter

from . import ROOT, load_content
from .posters import LABELS


def visual_position(article):
    """원고 자체의 자료만 센다. 공통 화면, 월수입 계산기와 AI 실습을 제외한다."""
    work = re.search(r'<section id="work"[^>]*>(.*?)</section>', article, re.S)
    if work and re.search(r'<figure\b', work[1]):
        return '첫 작업 절'
    return '다른 절' if re.search(r'<figure\b', article) else '별도 도표 없음'


def worksheet(slugs):
    guides, cases = load_content()
    ai = {p['guide']: p['url'] for p in cases.values() if p['guide']}
    unknown = set(slugs) - guides.keys()
    if unknown:
        raise ValueError('없는 원고 ' + ', '.join(sorted(unknown)))
    rows = []
    for slug in dict.fromkeys(slugs or guides):
        meta = guides[slug][0]
        article = (ROOT / 'articles' / slug / 'article.html').read_text(encoding='utf-8')
        rows.append((slug, meta, visual_position(article)))

    totals = Counter(position for _, _, position in rows)
    yield f'# 투잡 도감 제작 점검 · {len(rows)}편'
    yield ''
    yield '원고의 `figure` 위치와 등록된 썸네일 문구를 표시한다. 실제 화면과 자료의 정확성은 별도로 확인한다.'
    yield ' · '.join(f'{name} {totals[name]}편' for name in ('첫 작업 절', '다른 절', '별도 도표 없음'))
    yield ''
    yield '| 글 | 목록 썸네일 | 첫 시각 자료 | 자료 확인일 |'
    yield '|---|---|---|---|'
    for slug, meta, position in rows:
        title = meta['title'].replace('|', '\\|')
        yield f"| {title} (`{slug}`) | {LABELS.get(slug) or '표제 누락'} | {position} | {meta['checked']} |"
    if not slugs:
        return

    for slug, meta, _ in rows:
        yield ''
        yield f"## {meta['title']} · 미검수"
        yield ''
        yield f"- 목록 문구　{meta['summary']}"
        yield f"- 첫 질문　{meta['question']}"
        yield f"- 본문　`/twojob/{slug}/` · AI 활용　{ai.get(slug, '없음')}"
        yield f"- 계산 예시　{meta['calc']['note']}"
        yield ''
        yield '- [ ] 누가 무엇에 돈을 내며 어디까지 마쳐야 하는가?'
        yield '- [ ] 독자가 볼 작업물과 바꿀 조건은 무엇인가? 시각 자료를 생략했다면 더 명확한 대목을 적는다.'
        yield '- [ ] 선택이 달라지는 두 결과와 직접 확인한 근거는 무엇인가? 가정과 반복 수요는 구분했는가?'
        yield '- [ ] 본문과 계산기·비교표에서 한도 직전, 한도, 초과 시 숫자와 시간은 맞는가?'
        yield '- [ ] 독자는 직접 무엇을 시험하고 어떤 결과가 나오면 선택을 바꿀까?'
        yield '- [ ] 목록 썸네일, 좁은 화면의 제목과 본문, 공유 이미지, 검색과 저장을 확인했는가?'
        yield '- 검수 기록　근거와 위치 / 수정 전후 / 남은 문제 / 발행 판단'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('slugs', nargs='*', help='예: shorts pet notion. 생략하면 전체 목록만 출력한다.')
    args = parser.parse_args()
    try:
        print('\n'.join(worksheet(args.slugs)))
    except ValueError as exc:
        parser.error(str(exc))
