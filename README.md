# 모난돌 플레이

오락실 느낌의 게이머용 웹 게임 17종. 한 판 끝내면 같은 문제로 붙는 도전 링크가 나온다.

- 사이트: https://monandoll.github.io/play/
- 작업 규칙: [AGENTS.md](AGENTS.md)
- 새 게임 추가: [docs/adding-a-test.md](docs/adding-a-test.md)
- 지금까지의 결과 보고: [docs/report.md](docs/report.md)
- 조사와 결정: [docs/research/](docs/research/), 계획: [docs/plans/](docs/plans/)
- 홍보 자료: [docs/marketing/](docs/marketing/)

| 묶음 | 게임 |
|---|---|
| 측정 7 | 사플, 반응속도 대결, 플릭 에임, 트래킹 에임, 피아식별, 미니맵 기억, 칼타이밍 |
| 긴 게임 3 | 암전 서바이벌, 쿨타임, 한타 각 |
| 아케이드 3 | 탄막 피하기, 허들 달리기, 탑 쌓기 |
| HARD 3 | 반동 제어, 커맨드 입력, 무빙샷 |
| 욕심 게임 1 | 돌 깎기 |

```
npm i
npm run dev        # 개발 서버
npm test           # 단위 테스트
npm run build && npm run check:seo
npm run test:e2e
```
