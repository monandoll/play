# 새 테스트 추가 절차

목표 시간: 1~2일. 틀(`src/lib`, `src/layouts`, `src/pages`, `src/components`)은 고치지 않는다.

## 1. 계획

`docs/plans/NN-<slug>.md`에 적는다: 주요 키워드 1개(구글·네이버 1페이지 확인 결과와 함께), 규칙, 점수식, 무효 조건, 한 판 길이.

## 2. 점수 테스트 먼저 (RED)

`src/tests/<slug>/score.test.ts`. 최소한 다음을 넣는다.

- 같은 시드 → 같은 문제
- 점수 경계값(만점, 0점, 중간)
- 무효 조건(너무 빠른 입력, 탭 이탈)
- 만점은 1000

`npm test`가 실패하는 것을 확인하고 `test:` 커밋.

## 3. 구현

| 파일 | 내용 |
|---|---|
| `score.ts` | 순수 함수. `createRng(seed)`로 문제를 만든다. DOM을 건드리지 않는다 |
| `config.ts` | `TestConfig`. `...LIMITS.<slug>`로 한계를 가져온다. 본문은 직접 쓴다: 규칙, 점수 계산(첫 줄은 "무엇을 재는지" 한 문장), 팁 5개 안팎, 기기별 차이, FAQ 6개 이상, 등급 6단계 |
| `game.ts` | `GameModule`. `mount(stage, ctx)`에서 화면을 만들고 끝나면 `ctx.onDone(result)`. 시간은 `onNextFrame`으로 시작 시각을 찍고 `event.timeStamp`로 끝을 잰다. `watchLeave()`로 탭 이탈을 본다 |
| `game.css` | 게임 화면 스타일. 클래스 앞에 테스트 약어를 붙인다. 색은 `--fg`, `--dim`, `--line`, `--hl`, `--hl-soft`, `--red`, `--green`만 쓴다(AGENTS.md 디자인 절) |
| `src/lib/limits.ts` | 한 줄 추가: 만점, 최소·최대 소요 시간(순위 서버 검증에 쓰인다) |
| `worker/rescore.ts` | `RESCORERS`에 함수 하나: 게임이 `onDone`의 `raw`로 넘긴 입력 기록의 모양·범위를 확인하고 `summarize`로 점수를 다시 낸다. 문제 번호로 답을 다시 채점할 수 있으면 그렇게 한다. 서버를 바꿨으면 `cd worker && npx wrangler deploy` |

`config.ts`를 두면 페이지(`/t/<slug>/`), 홈 카드, 분류 허브, sitemap, 오버레이, "다음 테스트" 링크가 자동으로 생긴다. 새 분류가 필요하면 `src/lib/categories.ts`에 추가한다.

`feat:` 커밋.

## 4. OG 이미지

```
node scripts/make-og.mjs
```

`public/og/<slug>.png`가 생긴다. 커밋한다.

## 5. E2E

`e2e/helpers.ts`에 완주 도우미를 추가하고 `e2e/play.spec.ts`에 완주 테스트, `e2e/nojs.spec.ts`의 목록에 한 줄을 넣는다.

## 6. 검사

```
npm test && npm run build && npm run check:seo && npm run test:e2e
```

## 7. 묶음에 넣기(선택)

`src/bundles/<bundle>.ts`의 `tests` 배열과 `types`에 추가한다. 묶음 점수는 종목 평균이라 계산식을 고칠 필요가 없다.

## 8. 배포와 색인

main에 올리면 CI가 검사하고 배포한다. 배포 뒤 Search Console과 서치어드바이저에서 새 주소의 색인을 요청한다(오너 승인 사항).

## 실제로 해 본 기록

| 테스트 | 틀을 고쳤나 | 걸린 일 |
|---|---|---|
| 사플 테스트 (첫 번째) | 틀을 같이 만듦 | — |
| 반응속도 대결 (두 번째) | 아니오 | 폴더 1개(4파일) + `limits.ts` 1줄 + 분류 문구. 페이지·허브·sitemap·오버레이는 자동 생성 확인 |
| 플릭 에임 테스트 (세 번째) | 아니오 | 폴더 1개(4파일) + `limits.ts` 1줄 |
| 트래킹·피아식별·미니맵 기억·칼타이밍 (4~7번째) | 아니오 | 각각 폴더 1개(5파일) + `limits.ts` 1줄. 분류 4개는 이미 있던 것을 씀. 틀 쪽 변경은 디자인 개편 때문이지 종목 추가 때문이 아니었다 |
| 암전 서바이벌·쿨타임·한타 각 (8~10번째, 긴 게임) | `audio.ts`에 높낮이 인자 1개 추가 | 각각 폴더 1개(5파일) + `limits.ts` 1줄. 목숨·스트라이크로 중간에 끝나는 게임도 같은 `GameModule` 틀로 들어갔다 |
| 탄막 피하기·허들 달리기·탑 쌓기 (11~13번째, 캔버스 게임) | `game-util.ts`에 캔버스 도우미 1개, 분류 "아케이드" 1개 추가 | 각각 폴더 1개 + `limits.ts` 1줄. 캔버스로 그리는 게임도 같은 `GameModule` 틀로 들어갔다. E2E는 완주 확인 위주(점수는 단위 테스트가 본다) |
| 반동 제어·커맨드 입력·무빙샷 (14~16번째, HARD) | `TestConfig`에 `hard` 표시 1개 추가 | 각각 폴더 1개 + `limits.ts` 1줄. 무빙샷은 탄막 피하기의 탄 생성과 충돌 판정을 가져다 썼다 |
| 돌 깎기 (17번째, 날·상점이 있는 긴 게임) | 아니오 | 폴더 1개 + `limits.ts` 1줄. 상점과 여러 날 진행도 게임 모듈 안에서 처리하고 끝에 결과 하나만 넘긴다 |

걸린 시간은 같은 작업 흐름 안에서 이어 만들어 따로 재지 못했다 [미검증]. 다음 테스트부터 시작·끝 시각을 이 표에 적는다.
