"""AI 사례는 도감의 수입 자료와 별도로 발행·검토한다."""
from datetime import date
from html import escape
import json
from pathlib import Path
import re

SOURCE = Path(__file__).parent / 'cases'
INDEX = '/twojob/ai/'
INSERT = re.compile(r'<!--AI-CASE:([a-z0-9-]+)-->')
DEMO = '<!--DEMO-->'
MEDIA = re.compile(r'ai/[a-z][a-z0-9-]*/media/[a-z0-9-]+\.(?:jpg|mp4|csv)')


def read_cases():
    posts = {}
    for row in json.loads((SOURCE / 'index.json').read_text(encoding='utf-8')):
        slug = row['slug']
        if not re.fullmatch('[a-z][a-z0-9-]*', slug) or slug in posts:
            raise ValueError(f'{slug}: 사례 주소를 확인하세요')
        date.fromisoformat(row['date'])
        if not all(row.get(k, '').strip() for k in ('title', 'intro', 'lead', 'summary', 'action')):
            raise ValueError(f'{slug}: 목록 소개와 본문 첫 단락을 확인하세요')
        folder = SOURCE / slug
        body = (folder / 'body.html').read_text(encoding='utf-8')
        demo = (folder / 'demo.html').read_text(encoding='utf-8')
        if demo.count('<!--RESULT-->') != 1:
            raise ValueError(f'{slug}: 실습 결과를 표시할 위치를 한 번 지정하세요')
        demo = demo.replace('<!--RESULT-->', f'<strong class="field-lead">{escape(row["lead"])}</strong>')
        if row.get('image'):
            art = f'<img class="case-art" src="{INDEX}{slug}/media/{row["image"]}" alt="">'
        else:
            art = (folder / 'cover.svg').read_text(encoding='utf-8')
        files = set(re.findall(r'(?:src|poster|href)="/twojob/(ai/[^"]+/media/[^"]+)"', art + demo + body))
        for file in files:
            if not MEDIA.fullmatch(file) or not file.startswith(f'ai/{slug}/') or not (SOURCE / file[3:]).is_file():
                raise ValueError(f'{file}: 사례의 미디어 파일을 확인하세요')
        if (body.count(DEMO) != 1 or '<script' in body + demo + art
                or 'href="https://' not in body or 'data-case-demo' not in demo):
            raise ValueError(f'{slug}: 실습과 원문 링크를 확인하세요')
        if row.get('inline') and not row['guide']:
            raise ValueError(f'{slug}: 본문 실습을 넣을 도감이 없습니다')
        url = f"/twojob/{row['guide']}/#ai-case" if row.get('inline') else INDEX + slug + '/'
        posts[slug] = dict(row, url=url, art=art, media=sorted(files), body=body.replace(DEMO, demo))
    return posts


def teaser(post, guide):
    if post['guide'] != guide:
        raise ValueError(f'{guide}: 연결된 사례를 확인하세요')
    if post.get('inline'):
        return f"""<section id="ai-case" class="inline-report" data-inline-case>
          <h2>{escape(post['title'])}</h2>
          <p>{escape(post['intro'])}</p>
          {post['body']}
          <p class="case-source">Codex 실습 · {post['date'].replace('-', '. ')} · <a href="{INDEX}">다른 AI 활용 사례</a></p>
        </section>"""
    return f"""<section id="ai-case" class="case-teaser">
    <div class="case-intro"><span>AI 활용 사례</span><span>{escape(post['tag'])}</span></div>
    <a href="{post['url']}">
      <div class="case-teaser-row">
        <h2>{escape(post['title'])}</h2>
        {post['art']}
      </div>
      <p>{escape(post['summary'])}</p>
      <span class="case-action">{escape(post['action'])}<span aria-hidden="true">›</span></span>
    </a></section>"""


def job_title(post, guides):
    return escape(guides[post['guide']][0]['title'] if post['guide'] else post['job'])


# 분류는 AI가 도와주는 작업을 기준으로 한다. 투잡 자체의 수입 유형과 구분한다.
TASKS = {
    '글쓰기·교정': ('local', 'proofread', 'serial', 'korean', 'pet'),
    '표·계산': ('consign', 'imports', 'typing', 'products', 'notion', 'excel'),
    '사진·영상': ('shorts', 'stock'),
    '디자인': ('cardnews', 'invite', 'stickers'),
}


def collection(posts, guides):
    tasks = {slug: title for title, slugs in TASKS.items() for slug in slugs}
    filters = ''.join(f'<button type="button" data-task="{task}" aria-pressed="false">{task}</button>'
                      for task in TASKS if any(tasks.get(k) == task for k in posts))
    group = []
    for post in posts.values():
        guide = post['guide']
        title = job_title(post, guides)
        link = ''
        if guide and not post.get('inline'):
            link = f'<a class="field-guide" href="/twojob/{guide}/#ai-case" aria-label="{title} 도감 보기">도감 보기</a>'
        group.append(f"""<article class="field-choice" data-task="{tasks[post['slug']]}">
          <a class="field-preview" href="{post['url']}">
            <div class="field-heading">
              <div><span>{title}</span><h2>{escape(post['title'])}</h2></div>
              {post['art']}
            </div>
            <p>{escape(post['summary'])}</p>
            <b class="field-action">{escape(post['action'])} →</b>
          </a>
          {link}
        </article>""")
    return f"""<main class="tj field field-index">
      <h1>투잡에 <span>AI 활용하기</span></h1>
      <p>AI가 만든 초안과 사람이 확인한 결과를 비교해 보세요.</p>
      <div class="tj-filters" role="group" aria-label="작업별 AI 활용 사례" hidden>
        <button type="button" data-task="" aria-pressed="true">전체 {len(posts)}</button>{filters}
      </div>
      <div class="tj-grid">{''.join(group)}</div>
      <a class="field-back" href="/twojob/#catalog">투잡 도감 전체 보기 →</a>
    </main>"""


def article(post, posts, guides):
    guide = post['guide']
    guide_title = job_title(post, guides)
    back = f'/twojob/{guide}/#ai-case' if guide else '/twojob/#catalog'
    label = guide_title + ' 도감' if guide else '투잡 도감'
    action = (f'<a class="field-calc" href="/twojob/{guide}/#calculator">내 조건으로 월수입 계산하기</a>'
              if guide else f'<a class="field-calc" href="{INDEX}">AI 활용 사례 전체 보기</a>')
    date_iso = post['date']
    tool_label = escape(post.get('tool_label', '실습에 사용한 도구 · Codex'))
    others = ''.join(f"""<a href="{p['url']}"><small>{job_title(p, guides)}</small>
                         <b>{escape(p['title'])}</b></a>""" for p in posts.values() if p != post)
    return f"""<main class="tj field field-report tj-detail">
      <nav class="crumbs" aria-label="경로">
        <a href="/twojob/">투잡 도감</a> › <a href="{INDEX}">AI 활용 사례</a> › <a href="{back}">{guide_title}</a>
      </nav>
      <article id="field-body" data-report="{post['slug']}">
        <h1 class="name">{escape(post['title'])}</h1>
        <p class="case-start">{escape(post['intro'])}</p>
        {post['body']}
        <div class="field-date"><b>{tool_label}</b>
          <time datetime="{date_iso}">{date_iso.replace('-', '. ')} 확인</time></div>
      </article>
      <div class="field-return">
        <a class="field-back" href="{back}">{label}{'으로 돌아가기' if guide else ' 보기'}</a>
        {action}
      </div>
      <nav class="field-more" aria-label="다른 AI 활용 사례">
        <h2>다른 AI 활용 사례</h2>{others}
      </nav>
    </main>"""
