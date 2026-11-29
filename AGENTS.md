# planning — 에이전트 안내

이 파일은 Claude Code(`CLAUDE.md`가 이 파일을 불러옴)와 Codex 등 다른 에이전트가 세션을 시작할 때 읽는 지도입니다. 사람용 설명은 `README.md`(생성 파일)에 있습니다.

## 이 저장소가 하는 일
기획 공부를 위한 **사례 DB**. 목표는 **본질 파악**: 겉 현상 아래의 진짜 문제와 그것이 풀린 이유를 본다. 사례만 모으고 제품 기획은 여기서 하지 않는다. 기준 서비스는 AI 사주 웹사이트(커머스형, 1회 구매로 전체 결과 공개, 최종 지표 = 결제). 스키마는 [`docs/schema.md`](docs/schema.md), 방법론은 [`docs/method-guide.md`](docs/method-guide.md).

## 사례 찾기: 생성 문서를 통째로 읽지 않기
`docs/so-what.md`(1MB 넘음)·`docs/saju-playbook.md`·`README.md`는 `db/cases.json`에서 만든 문서입니다. 사례를 찾을 때는 도구를 씁니다.
```bash
python3 tools/find_case.py 배송비                      # 낱말
python3 tools/find_case.py --stage checkout --deep    # 사주 퍼널 단계(보조 단계 포함), deep만
python3 tools/find_case.py --metric first_pay_conv --verdict B   # 문제 지표 × 판정
python3 tools/find_case.py --barrier belief           # 장벽 유형
python3 tools/find_case.py --show amazon-prime zappos # 사례를 읽기 쉬운 글로
```
id 목록은 `db/taxonomy.json`(지표 `metrics` · 퍼널 `funnel_stages` · 장벽 `barriers` · 모델 `business_models`).
이미 답해 둔 질문은 [`docs/qa/`](docs/qa/README.md)에 있으니 먼저 봅니다.

## 원본과 생성 파일 (생성 파일은 직접 고치지 않음)
| 고칠 곳 (원본) | 만들어지는 곳 | 만드는 도구 |
|---|---|---|
| `db/base.json` · `db/src/*.txt` · `db/meta/*.txt` · `db/meta/packs/*.txt` · `db/taxonomy.json` | `db/cases.json` | `tools/build_db.py` (작성 형식은 이 파일 맨 위 설명) |
| `db/cases.json` + 위 원본 | `docs/saju-playbook.md` | `tools/report.py` |
| 〃 | `docs/tracking-plan.md` · `competitors.md` · `compliance.md` · `idea-validation.md` · `so-what.md` · `3c-section-a.md` | `tools/docs.py` |
| 〃 | `README.md` (문서 표도 여기서) | `tools/readme.py` |
| `db/service/*.json` | `docs/diagnosis-example.md` · `docs/diagnosis.md` | `tools/diagnose.py [--example]` |
| `db/cases.json` 등 | `site/data/*.min.json` (커밋 안 함) | `tools/site.py` |

손으로 쓰는 문서: `docs/schema.md` · `method-guide.md` · `crack-deep-dive.md` · `saju-rivals-deep.md` · `tightsaju-deep-dive.md` · `design-ux-cases.md` · `experiment-rules.md` · `docs/qa/*`. `docs/method-guide.md`를 고치면 `site/theory.js`도 함께 고칩니다.

## 고친 뒤 돌릴 것 (CI `check`와 같음)
```bash
python3 tools/build_db.py && node tools/check_db.mjs && python3 -m unittest discover -s tests && node tools/test_lab.mjs \
 && python3 tools/report.py && python3 tools/docs.py && python3 tools/readme.py \
 && python3 tools/diagnose.py --example && python3 tools/diagnose.py && python3 tools/unit_econ.py
git status --short   # 생성 파일(db/cases.json · README.md · docs/)이 바뀌었으면 함께 커밋 (CI가 git diff로 검사)
```
`tests/__pycache__/`·`tools/__pycache__/`는 테스트를 돌리면 바뀝니다. 커밋에 넣지 않습니다(`git checkout -- tests/__pycache__ tools/__pycache__`).

## 지킬 것
- 사례는 구조가 핵심: 현상(X) → 다시 정의한 문제(P) → 가설마다 판정(O 뻔함 · I 불가능 · B 통념의 맹점 · T 타이밍)과 **Why not yet** → 해결(=) → 배울 점(L). 지금 모든 사례의 가설은 3개 이상입니다. 새 사례도 뻔한 답(O)·불가능(I)과 맹점(B)·타이밍(T)을 나란히 둡니다(그래야 본질이 보임).
- 출처: 실제 사례(real·failure)는 `R:` 줄에 URL을 답니다. URL이 없으면 출처 칸에 책·강의 이름을 적고 미확인으로 둡니다. 수치(`O:` 줄)는 근거 URL이 있을 때만. 지어낸 수치·인용은 쓰지 않습니다.
- 오피니언(긍정·안티) 중 출처가 없는 것은 '추정'으로 표시됩니다(`inferred`). 실제 발언처럼 쓰지 않습니다.
- 사주 적용(`T:` 줄)은 단건 구매 기준. 구독형 사례도 단건 구매로 옮겨 씁니다.
- 분류 값은 `db/taxonomy.json`에 있는 id만. 새 값이 필요하면 taxonomy에 먼저 추가합니다.
- 글은 쉬운 한국어, 짧은 문장. 기존 사례 말투를 따릅니다.
- API 키·비번 값은 코드·문서·커밋 어디에도 넣지 않습니다. 사이트 비번 중계는 `site/pass.js`(webtoon `rough/pass.js`와 같은 파일, 둘을 같이 고침)와 webtoon 저장소의 `worker/`(Cloudflare Worker, 배포 안내 `worker/README.md`). 키는 Cloudflare 비밀값에만 있습니다.

## 스킬 (`.claude/skills/`)
- `/case-ingest` — 기사·책 메모·URL을 사례로 넣거나 기존 사례에 덧붙임 → 빌드·검사까지
- `/case-query` — 질문에 사례 id를 근거로 답하고, 다시 쓸 만한 답은 `docs/qa/`에 저장
- `/case-lint` — 형식 검사(`check_db.mjs`)가 못 보는 내용 점검: 모순, Why not yet 빈약, 근거 없는 수치, 같은 패턴인데 연결 안 된 사례

## 배운 규칙
사용자가 반복해서 고쳐 준 것을 한 줄씩 쌓습니다. 사용자가 승인한 것만 적고, 낡으면 지웁니다. 형식: `- 규칙 — 까닭 (YYYY-MM-DD)`

- 생성 파일(`README.md`, `docs/so-what.md` 등)을 직접 고치지 않고 원본과 생성 도구를 고친다 — CI가 다시 만들어 비교함 (2026-11-29)
