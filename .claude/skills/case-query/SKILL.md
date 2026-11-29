---
name: case-query
description: 기획 질문(예 "결제 완료율이 낮을 때 통한 가설은?", "사주 결제 페이지에 옮길 사례")에 사례 DB를 근거로 답하고, 다시 쓸 만한 답은 docs/qa/에 저장한다. 사례·패턴·Why not yet을 묻는 질문에 쓴다.
---

# 사례로 답하기

답은 기억이 아니라 `db/cases.json`의 사례에서 나온다. 모든 주장에 사례 id를 붙인다.

## 1. 먼저 저장된 답 보기
`docs/qa/README.md` 목록에서 같은 질문이 있으면 그 답을 읽고, 그 뒤 추가된 사례만 더 찾는다.

## 2. 질문을 분류 값으로 옮기기
- 지표 → `--metric` (`db/taxonomy.json` metrics), 퍼널 단계 → `--stage`, 장벽 → `--barrier`, 판정 → `--verdict`, 분야 → `--domain`.
- 분류로 안 잡히는 말은 낱말로. 여러 방향으로 두세 번 찾는다.
```bash
python3 tools/find_case.py --stage checkout --deep
python3 tools/find_case.py --metric first_pay_conv --verdict B
python3 tools/find_case.py 환불 보장
python3 tools/find_case.py --show 고른-id-여럿
```
`docs/so-what.md` 등 생성 문서는 통째로 읽지 않는다.

## 3. 답 쓰기
- **패턴으로 묶는다**: 사례를 나열하지 말고, 같은 원리로 풀린 사례끼리 묶어 원리 한 줄 + 사례 id들.
- **Why not yet을 꼭**: 왜 그동안 아무도 안 했는지(장벽)가 이 DB의 핵심이다.
- **반대 사례도**: 같은 처방이 실패한 사례(kind=failure)나 적합성(fit) 판정이 `adapt`·`no`인 경우가 있으면 함께.
- **사주 서비스로 옮기면**: 각 패턴이 단건 구매 사주 서비스의 어느 단계에서 어떻게 쓰일지. 사례의 `saju.fit.key_difference`(다른 점)를 반영한다.
- **근거 수준**: 사례가 미확인(출처 URL 없음)이거나 수치가 없으면 그렇다고 적는다.

## 4. 저장할지
다시 물을 만한 질문(퍼널 단계·지표·장벽 단위의 질문)이면 저장할지 묻고, 좋다면 `docs/qa/YYYY-MM-DD-짧은-제목.md`로 저장한다. 형식은 `docs/qa/README.md`를 따르고 목록에 한 줄 추가한다. 한 번만 쓸 질문은 저장하지 않는다.
