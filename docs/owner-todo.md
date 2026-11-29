# 오너가 할 일

기준: 2026-11-30. 사이트는 https://monandoll.github.io/play/ 에 16종으로 배포돼 있다.

| 순서 | 일 | 왜 |
|---|---|---|
| 1 | 직접 해 보고 게임별로 "쉽다/어렵다/불가능"과 대략의 점수를 알려 준다 | 난이도는 계산으로만 점검했다(`src/lib/difficulty.test.ts`). 사람 손에 맞는지는 모른다 |
| 2 | 헤드폰으로 사플 테스트와 암전 서바이벌을 해 본다(PC, 아이폰, 안드로이드) | 발소리가 그럴듯한지, 앞뒤가 구분되는지, 적·아군 소리가 가려지는지, 아이폰에서 소리가 나는지 |
| 3 | 효과음 크기와 느낌을 확인한다 | 들어 볼 수 없어서 음량을 감으로 정했다 |
| 4 | 이전 커밋 기록에 남은 스트리머 메일 주소를 지울지 정한다 | 최신 파일에서는 가렸지만 기록에 남아 있다. 지우려면 강제 푸시가 필요하다 |
| 5 | Google Search Console에 `https://monandoll.github.io/play/` URL 접두어 속성을 추가하고 HTML 태그 값을 알려 준다(또는 브라우저로 대신 진행하도록 승인) | sitemap 제출과 색인 요청 |
| 6 | 네이버 서치어드바이저에 같은 주소를 등록한다(또는 대신 진행 승인) | 네이버 색인 |
| 7 | `monandoll.github.io` 루트 저장소 robots.txt에 `Sitemap: https://monandoll.github.io/play/sitemap-index.xml` 추가 승인 | robots.txt는 도메인 루트 것만 읽힌다 |
| 8 | 키워드 도구로 "사플 테스트" 등 검색량 확인 | 수요 점수가 [가정] |
| 9 | 사업자 정보와 문의처 | 사이트 바닥에 `{{사업자정보}}`, `{{문의처}}`가 그대로 보인다 |
| 10 | 스트리머 제안을 보낼지, 연락처 표시와 법률 검토를 어떻게 할지 | [marketing/rules-check.md](marketing/rules-check.md) |
| 11 | 순위 서버·이벤트 수집을 켤지(Cloudflare 계정) | [leaderboard-server.md](leaderboard-server.md) |
| 12 | 12월 6일, 13일, 27일에 Search Console 수치 기록 | [measurement-log.md](measurement-log.md) |
