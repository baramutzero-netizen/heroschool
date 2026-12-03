import datetime, re
from split_assets import split_file
src=split_file('game.html')   # 박혀 있는 그림 · 효과음은 assets/ 로 뺀다 (0928)
from build_guard import validate_game_source
validate_game_source(src)
# 1203 — 판 고르기: 클래식판(기본 · game.html 그대로) / 리뉴얼판(--art renewal · 새 원화 16직업 · 측면 전투판 — tools/gen/newart/build_v2.py · 그림은 assets/v2). build_art.py
import build_art
ART = build_art.pick()
src = build_art.source(ART, src)
STAMP=build_art.stamp(ART, datetime.datetime.now().strftime('%m%d-%H%M'))
src=re.sub(r'const BUILD = "[^"]*";', 'const BUILD = "%s";' % STAMP, src, count=1)
NOW=datetime.datetime.now()
TS=int(NOW.timestamp()*1000)
src=re.sub(r'const BUILD_TS = \d+;', 'const BUILD_TS = %d;' % TS, src, count=1)
RULES=int(re.search(r'const RULES_VER = (\d+);', src).group(1))
from build_strip import strip_dev
src = strip_dev(src)   # 배포 빌드에서는 테스트 기능(진행 페이지 테스트 모드 · 애니메이션 테스트)을 뺀다
try:   # 영어판 (1010) — 한국어 글을 번역 함수로 감싼다 (tools/i18n/i18n_build.py). relink 앞 — 영어 표 속 그림 주소도 같이 ../ 가 붙는다
    import sys; sys.path.insert(0, 'tools/i18n'); from i18n_build import apply_i18n
    src = apply_i18n(src)
except ImportError:
    print('i18n: tools/i18n 이 없어 한국어만으로 빌드한다')
# site/index.html 은 한 칸 아래 폴더에 있다 — 그림(assets/) · 배경음(bgm/) 은 저장소 맨 위의 것을 같이 쓴다
from split_assets import relink
src = relink(src, '../')
src = src.replace('var NSF_REL="";', 'var NSF_REL="../";', 1)   # 따로 불러오는 스크립트 안의 그림 경로도 한 칸 위로 (assets/v2/**.js)
src = src.replace('const BGM_DIR = "bgm/";', 'const BGM_DIR = "../bgm/";', 1)
i=src.index('<div id="app">')
head=src[:i]; body=src[i:]
from build_boot import boot_split
head, body, tail = boot_split(head, body)   # 첫 접속 로딩 화면 · 글꼴은 맨 뒤로
favicon=("data:image/svg+xml,"
 "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E"
 "%3Cpath d='M20 2 L35 7 V20 C35 29 28 35 20 38 C12 35 5 29 5 20 V7 Z' fill='%2313141b' stroke='%23c8a24a' stroke-width='2.4'/%3E"
 "%3Cpath d='M20 10 V30 M14 15 L20 12 L26 15 M13 21 H27' fill='none' stroke='%23c8a24a' stroke-width='2.2'/%3E%3C/svg%3E")
desc="용사 학원의 마스터가 되어 학생을 3년간 육성하는 웹 운영 시뮬레이션. 주간 스케줄, 원정, 3인 1팀 ATB 전투와 봄·가을 대회."
# 1021 — 브라우저 다크 모드여도 게임 그대로: color-scheme only light (크롬 계열의 페이지 자동 다크를 끈다) · darkreader-lock (Dark Reader 확장)
out=f'''<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{desc}">
<meta name="theme-color" content="#13141b">
<link rel="icon" href="{favicon}">
<meta property="og:type" content="website">
<meta property="og:title" content="용사 학원 키우기 — 학원이 망했다">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="color-scheme" content="only light"><meta name="darkreader-lock">
<style>:root{{color-scheme:only light}}body{{margin:0}}img{{max-width:100%}}[hidden]{{display:none!important}}</style>
{head}</head>
<body>
{body}
{tail}
</body></html>'''
import os
SITE = 'site' if ART == 'classic' else 'site-%s' % ART   # 리뉴얼판은 site-renewal/ — 같은 깊이라 ../assets · ../bgm 이 그대로 맞는다
os.makedirs(SITE, exist_ok=True)
open(SITE + '/index.html','w',encoding='utf-8').write(out)
# 새 버전 알림 — 게임이 켤 때 · 30분마다 이 파일을 읽어 자기 빌드와 견준다. index.html 과 같이 올려야 한다.
# msg 에 한 줄 적어 두면 알림 띠에 같이 뜬다 (예: "마왕 대항전 보상 조정").
import json
json.dump({"build":STAMP, "ts":TS, "rules":RULES, "art":ART, "msg":""}, open(SITE + '/version.json','w',encoding='utf-8'), ensure_ascii=False)
print(SITE + '/index.html', len(out), 'build', STAMP, 'rules', RULES, '+ ' + SITE + '/version.json')
