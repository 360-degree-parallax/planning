# 경쟁사 상품·가격 추적

청월당·타이트사주의 공개 상품 API를 주 1회 저장해, 새 상품·단종·가격 변경을 쌓는다. 손으로 쓰는 자료이며 생성 도구가 덮어쓰지 않는다.

- 실행: `python3 research/price/snapshot.py` → `data/YYYY-MM-DD.json` 저장 + 직전 스냅숏과의 변화 출력
- 필요한 네트워크: `api.cheongwoldang.com`, `www.sajutight.me`
- 기준 스냅숏: 2026-11-29 (청월당 상품 100개, 타이트사주 7개국 87개)
- 주의: 화면에 보이는 할인가는 쿠폰·이벤트로 바뀔 수 있다. 여기 값은 API의 판매가(`price`/`fixed_price`)와 정가다.
