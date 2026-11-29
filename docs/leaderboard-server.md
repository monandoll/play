# 순위 서버 (준비만, 꺼 둠)

오너 결정(2026-11-29): 코드만 준비하고 지금은 끈다.

## 있는 것

| 파일 | 내용 | 상태 |
|---|---|---|
| `worker/validate.ts` | 점수 범위, 소요 시간, 닉네임 필터, 입력 방식, 시드, 방 코드 검증. 10분에 5번 등록 제한 | 단위 테스트 통과 [테스트] |
| `worker/index.ts` | `POST /rank`, `GET /rank`. IP는 저장하지 않고 날짜별 해시만 횟수 제한에 씀 | 배포·실행해 보지 않음 [미검증] |
| `worker/schema.sql`, `worker/wrangler.toml` | D1 테이블, 설정(데이터베이스 ID는 자리표시자) | 미배포 |

## 없는 것

- 화면의 순위표와 "순위 등록" 버튼. 서버가 없는 상태에서 가짜 순위를 보여 주지 않기 위해 만들지 않았다.
- 방별 순위표, 기간별 순위 화면.
- 순위 등록 E2E.

## 한계

브라우저가 계산한 점수를 받는 구조라 완전한 부정 방지는 안 된다. 서버는 범위·시간·횟수만 걸러 낸다. 방송에서는 화면에 찍힌 결과를 기준으로 삼도록 안내한다.

## 켜는 순서 (오너 승인 필요)

1. Cloudflare 계정에서 D1 데이터베이스를 만들고 ID를 `wrangler.toml`에 넣는다.
2. `npx wrangler d1 execute monandol-play --file worker/schema.sql --remote`
3. `npx wrangler secret put SALT`
4. `npx wrangler deploy -c worker/wrangler.toml`
5. 저장소 변수 `PUBLIC_API_BASE`에 Worker 주소를 넣고, 결과 화면에 순위 등록 UI를 추가한다(계획 문서부터).
6. 개인정보 안내 페이지를 먼저 고친다.
