# 서버 (접속 기록 · 관리자 대시보드 · 순위)

Cloudflare Worker + D1. 코드는 `worker/`. 사이트는 GitHub Pages에 그대로 두고, 서버는 기록을 받고 집계만 한다.

## 받는 것과 저장하지 않는 것

| 받는다 | 저장하지 않는다 |
|---|---|
| 이벤트 이름(방문·시작·완료·공유), 게임, 점수, 입력 방식, 유입 종류와 출처(호스트·코드까지만), 공유할 때 적은 닉네임 | IP 주소, 쿠키, 기기 식별자, 검색어, 이전 페이지의 전체 주소 |
| 서버가 붙이는 값: 시각, 국가, 기기 종류, 하루짜리 방문자 해시, 스트리머 신호 여부 | 날짜를 넘겨 같은 사람을 이어 보는 값 |

검증은 `worker/events.ts`(순수 함수, 단위 테스트). 모르는 게임 이름, 주소 모양의 출처, 다른 출처(origin)에서 온 요청은 거부한다. 한 방문자는 하루 600건까지.

## "스트리머가 접속했는지"는 어디까지 알 수 있나

신원은 알 수 없다. 아래 신호만 본다.

- 방송 플랫폼(치지직, SOOP, 유튜브, 트위치) 페이지에서 링크를 눌러 들어온 접속
- 스트리머용 코드(`?utm_source=s01` ~ `s30`)나 방 코드(`?r=...`)가 붙은 접속
- 공유할 때 본인이 적은 닉네임

방송 중 채팅창 링크를 누른 시청자도 같은 신호로 잡힌다. 스트리머 본인이 주소를 직접 쳐서 들어오면 잡히지 않는다. 특정 스트리머를 확실히 구분하려면 그 사람에게만 준 코드 링크를 쓴다.

## 대시보드

주소는 저장소에 적지 않는다. 빌드 때 저장소 비밀값 `ADMIN_PATH`로 정하고(로컬 기본값 `/console/`), 실제 주소는 git에 올리지 않는 `.admin-url`에 있다. 검색에 안 잡히고(noindex, sitemap 제외) 사이트 어디에도 링크하지 않는다. 관리자 토큰을 넣어야 숫자가 보인다. 토큰은 브라우저 탭을 닫으면 지워진다(sessionStorage).

## 켜는 순서

1. `cd worker && npx wrangler d1 create monandol-play` → 나온 ID를 `wrangler.toml`에 넣는다.
2. `npx wrangler d1 execute monandol-play --remote --file schema.sql`
3. 비밀값 두 개: `npx wrangler secret put SALT`, `npx wrangler secret put ADMIN_TOKEN`(길고 무작위인 값). 토큰은 저장소에 넣지 않는다.
4. `npx wrangler deploy` → 나온 주소를 `src/lib/site.ts`의 `API_BASE` 기본값(또는 빌드 변수 `PUBLIC_API_BASE`)에 넣고 배포한다.
5. 개인정보 안내 페이지는 `API_BASE`가 있으면 "서버로 보내는 것" 표가 자동으로 나온다.

## 조작 방지와의 관계

접속 기록(`/e`)의 점수는 브라우저가 보낸 값이라 꾸며 낼 수 있다(범위 밖 값만 버린다). 대시보드의 "완료 점수"는 참고용이다.

순위표는 다르다. 순위에 오르는 점수는 서버가 입력 기록으로 다시 계산한다(계획 11).

| 경로 | 하는 일 |
|---|---|
| `POST /session {id, seed}` | 게임을 시작할 때 부른다. 받은 시각 `t`와 서명 `sig`(비밀값 `SALT`로 만든 HMAC)를 돌려준다 |
| `POST /rank {id, seed, t, sig, nick, input, room, steps}` | 서명 확인 → 지난 시간 확인 → `worker/rescore.ts`로 점수 재계산 → 횟수 제한 → 저장. 세션 하나로 한 번만 |
| `GET /rank?id=&input=&period=&room=` | 순위표 50줄. 같은 이름은 최고 기록 한 줄 |
| `POST /admin/rank/delete {n}` | 관리자 토큰 필요. 수상한 기록을 지운다 |

거부 사유: `session`(서명 불일치), `too_fast`(게임 최소 시간보다 일찍), `expired`(너무 오래된 세션), `record`(입력 기록이 틀렸거나 무효 판), `used`(이미 올린 판), `rate`(10분에 5번 초과), `nick`, `origin`.

막지 못하는 것: 코드를 읽고 그럴듯한 입력 기록을 지어 보내는 것, 대신 눌러 주는 프로그램. 관리자 화면의 "순위 등록 최근 100건"에서 지운다.

DB 구조를 바꿀 때는 `worker/migrations/`에 파일을 추가하고 `npx wrangler d1 execute monandol-play --remote --file migrations/<파일>`로 적용한다.

## 로컬에서 돌려 보기

```
cd worker
printf 'SALT="local"\nADMIN_TOKEN="local-admin-token"\n' > .dev.vars
npx wrangler d1 execute monandol-play --local --file schema.sql
npx wrangler dev --local --port 8799
```

## 운영 상태

- 2026-11-30: 서버를 켰다. 주소 `https://monandol-play.wiwe.workers.dev`, D1 `monandol-play`(APAC). 비밀값 `SALT`, `ADMIN_TOKEN`은 Cloudflare에만 있고, 관리자 토큰 사본은 git에 올리지 않는 `.admin-token`에 있다.
- 끄는 법: `src/lib/site.ts`의 `API_BASE` 기본값을 빈 문자열로 돌리고 배포한다. 기록까지 지우려면 `npx wrangler d1 execute monandol-play --remote --command "DELETE FROM events"`.
