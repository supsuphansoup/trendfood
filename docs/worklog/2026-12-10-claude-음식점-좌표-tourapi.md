# 음식점 지도 좌표 72곳 추가 (TourAPI 대조)

- 날짜: 2026-12-10
- 누가: Claude (팀장 지시, 팀장이 `TOUR_API_KEY` Secret 등록)
- 관련: `docs/restaurants.md` 지점 지도

## 한 것
- 기록상 "좌표 없는 15곳"은 12-03 기준(44곳)이었다. 실제로는 123곳 중 94곳에 좌표가 없었다. 관광공사 상세 페이지는 좌표를 HTML이 아니라 내부 요청으로 불러온다.
- `web/scripts/restaurant-locations.ts` 를 추가했다.
  - `fetch` 는 Actions에서 TourAPI `searchKeyword2`(음식점 `contentTypeId=39`)로 이름을 검색해 보고서만 만든다.
  - `apply` 는 로컬에서 보고서의 일치 항목을 `restaurants.json` 에 넣는다.
- 일치 조건: 같은 시·군·구(세종은 같은 시·도)에 도로명+건물번호가 정확히 같고, 그런 후보의 좌표가 하나뿐일 것. 좌표는 한국 범위 안이어야 한다.
- `apply` 는 손으로 정리한 파일 형식을 지키려고 `checkedAt` 줄 뒤에 `location` 블록만 끼워 넣는다. 처음에 JSON 전체를 다시 써서 형식이 크게 바뀐 것을 확인하고 되돌린 뒤 고쳤다.
- 수동 워크플로 `.github/workflows/restaurant-locations.yml`(보고서 아티팩트 7일 보관, 커밋 없음)을 만들고, `npm run restaurants:locations` 를 추가했다.
- 첫 실행: 67곳 일치. 세종 5곳은 시·군·구가 없어 걸러져, 대조 규칙을 고친 뒤 재실행해 5곳을 추가했다. 총 72곳, 지도 핀 29→101곳.
- 남은 22곳은 TourAPI 결과가 없거나 주소가 달라(별관·이전·다른 지점) 넣지 않았다. 기존처럼 주소·카카오맵으로 안내한다.

## 검사 결과
- 대조·삽입 단위 테스트 5개 추가. `npm run test:unit` 전체 통과, push 전 훅의 E2E·콘텐츠 검사 통과(아래 커밋별 출력).
