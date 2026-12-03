"""빌드할 판 고르기 (1203) — wrap.py · wrap_site.py 가 같이 쓴다.

    python wrap.py                    # 클래식판 (기본) → heroschool.html
    python wrap.py --art renewal      # 리뉴얼판          → heroschool-renewal.html
    python wrap_site.py               # 클래식판 (기본) → site/index.html
    python wrap_site.py --art renewal # 리뉴얼판          → site-renewal/index.html

· 클래식판(classic): 쿼터뷰 전투 + 예전 학생 그림. 원본 game.html 그대로. 이름 · 파일 · 빌드 표시는 예전 그대로다.
· 리뉴얼판(renewal): 측면 전투 + 새 원화 16직업. game.html 위에 시험판 패치 사슬을 얹은 것 (tools/gen/newart/build_v2.py · 그림은 assets/v2).
  빌드 표시 끝에 -R 이 붙는다 (설정 맨 아래 · 오류 보고 · 서버로 가는 빌드 값) — 화면이나 제보만 보고도 어느 판인지 안다.
기본 판을 바꾸려면 아래 DEFAULT 한 줄만 고친다 (PC 판은 heroschool.html 을 가져가므로 기본 판을 따른다)."""
import sys

DEFAULT = "classic"
ARTS = ("classic", "renewal")
LABEL = {"classic": "클래식판", "renewal": "리뉴얼판"}


def pick(argv=None):
    argv = sys.argv if argv is None else argv
    art = DEFAULT
    if "--art" in argv:
        i = argv.index("--art")
        art = argv[i + 1] if i + 1 < len(argv) else ""
    if art not in ARTS:
        raise SystemExit("--art 는 %s 중 하나: %r" % (" · ".join(ARTS), art))
    print("=" * 46)
    print("  [%s] %s" % (LABEL[art], art))
    print("=" * 46)
    return art


def source(art, src):
    """클래식판은 받은 원본 그대로 · 리뉴얼판은 패치 사슬을 얹은 원본"""
    if art != "renewal":
        return src
    sys.path.insert(0, "tools/gen/newart")
    import build_v2
    return build_v2.source()


def stamp(art, s):
    return s + "-R" if art == "renewal" else s
