# 사례 Q&A

사례 DB로 답한 질문 중 다시 볼 만한 것을 모읍니다(`/case-query`가 저장). 답이 쌓일수록 같은 질문을 처음부터 다시 찾지 않아도 됩니다. 손으로 쓰는 문서라 생성 도구가 덮어쓰지 않습니다.

## 파일 형식
파일 이름: `YYYY-MM-DD-짧은-제목.md`

```markdown
# 질문 한 문장

- 물은 날: YYYY-MM-DD · 사례 수: n (그때 DB 기준)
- 찾은 조건: `--stage checkout --deep`, 낱말 「환불」 …

## 답
패턴마다: 원리 한 줄 → 사례 id들 → Why not yet(장벽) → 사주 서비스로 옮기면

## 반대 사례 · 한계
같은 처방이 안 통한 사례, 근거가 약한 부분(미확인 사례·수치 없음)

## 근거 사례
`id1` · `id2` · … (`python3 tools/find_case.py --show id`로 확인)
```

## 목록
| 날짜 | 질문 | 파일 |
|---|---|---|
| 2026-12-07 | 사주 광고 소재는 첫 1초에 무엇으로 멈추게 하나 (후킹 패턴 8가지·화면 규칙·레퍼런스) | [2026-12-07-ad-hook-copy.md](2026-12-07-ad-hook-copy.md) |
| 2026-12-07 | 상세 페이지는 어떻게 짜나 — 고객 유형 A·B·C, 무료 결과지 6단계, 결제 페이지 9블록(강의 정리·이해 점검) | [2026-12-07-detail-page-lecture.md](2026-12-07-detail-page-lecture.md) · 프롬프트 [`research/marketing-copy/`](../../research/marketing-copy/README.md) |
| 2026-11-30 | 청월당 '운세 상담'(캐릭터 채팅)은 어떻게 고도화할까 — 이슈트리·5 Why·So what·Why not yet·꼬리 아이디어 | [2026-11-30-cheongwoldang-chat-ideas.md](2026-11-30-cheongwoldang-chat-ideas.md) |
| 2026-11-29 | 무엇이 얼마나·언제 팔리고 어떻게 결제까지 가나 (리뷰 판매 추정·재구매·퍼널·약관·수요 달력·유튜브) | [2026-11-29-sales-funnel-calendar.md](2026-11-29-sales-funnel-calendar.md) |
| 2026-11-29 | 시장조사 보강: 공식 통계·광고 소재·상담 플랫폼·불만·가격 추적·해외판·사주나루 장기 추이 | [종합](2026-11-29-market-research-plus.md) · [불만·환불](2026-11-29-complaints.md) · [해외판](2026-11-29-overseas.md) |
| 2026-11-29 | 점술별 점유율은 어떻게 나뉘나 (사주·타로·신점·자미두수·점성술) | [2026-11-29-divination-share.md](2026-11-29-divination-share.md) |
| 2026-11-29 | 사주 업계는 지금 어디로 가고 있나 (기사 100건 · 검색어 · 검색 추이) | [2026-11-29-saju-trends.md](2026-11-29-saju-trends.md) · [기사 목록](2026-11-29-saju-articles-100.md) |
| 2026-11-29 | 사주·운세 시장은 얼마나 크고, 경쟁사는 얼마를 버나 (매출·재무제표) | [2026-11-29-saju-market-financials.md](2026-11-29-saju-market-financials.md) |
