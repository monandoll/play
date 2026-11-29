# 오너가 할 일

기준: 2026-11-30. 사이트는 https://monandoll.github.io/play/ 에 16종으로 배포돼 있다.

| 순서 | 일 | 왜 |
|---|---|---|
| 1 | 직접 해 보고 게임별로 "쉽다/어렵다/불가능"과 대략의 점수를 알려 준다 | 난이도는 계산으로만 점검했다(`src/lib/difficulty.test.ts`). 사람 손에 맞는지는 모른다 |
| 2 | 헤드폰으로 사플 테스트와 암전 서바이벌을 해 본다(PC, 아이폰, 안드로이드) | 발소리가 그럴듯한지, 앞뒤가 구분되는지, 적·아군 소리가 가려지는지, 아이폰에서 소리가 나는지 |
| 3 | 효과음 크기와 느낌을 확인한다 | 들어 볼 수 없어서 음량을 감으로 정했다 |
| 4 | 이전 커밋 기록에 남은 스트리머 메일 주소를 지울지 정한다 | 최신 파일에서는 가렸지만 기록에 남아 있다. 지우려면 강제 푸시가 필요하다 |
| 5 | (끝) Google Search Console 등록·소유 확인·sitemap 제출 완료(2026-11-30). 며칠 뒤 Sitemaps 화면에서 상태가 "성공"으로 바뀌었는지 본다 | [measurement-log.md](measurement-log.md) |
| 6 | 네이버 서치어드바이저 "사이트 소유확인" 화면(https://searchadvisor.naver.com/console/verify?site=https%3A%2F%2Fmonandoll.github.io)에서 **소유확인 → 보안 문자 입력 → 확인**을 직접 누른다. 확인 파일은 이미 올라가 있다. 끝나면 sitemap(`play/sitemap-index.xml`) 제출은 대신 할 수 있다 | 네이버 색인 |
| 7 | `monandoll.github.io` 루트 저장소 robots.txt에 `Sitemap: https://monandoll.github.io/play/sitemap-index.xml` 추가 승인 | robots.txt는 도메인 루트 것만 읽힌다 |
| 8 | 키워드 도구로 "사플 테스트" 등 검색량 확인 | 수요 점수가 [가정] |
| 9 | (끝) 사업자 없이 운영하기로 결정(2026-11-30). 사업자 표기를 지웠고 문의처는 저장소 문의 게시판으로 연결했다. 다른 문의처(전용 메일 등)를 원하면 알려 준다 | — |
| 10 | 스트리머 제안을 메일로 보낼지 정한다. 광고성 메일은 전송자 명칭·전화번호·주소 표시 의무가 있어, 사업자 없이 보내려면 개인 연락처를 적어야 한다. 보내지 않고 검색 유입만 볼 수도 있다 | [marketing/rules-check.md](marketing/rules-check.md) |
| 10-1 | 광고(애드센스 등)로 수익을 낼 생각이 생기면 그때 사업자·세금 문제를 세무 쪽에 확인한다 | 지금은 광고가 없어 해당 없음 |
| 11 | 순위 서버·이벤트 수집을 켤지(Cloudflare 계정) | [leaderboard-server.md](leaderboard-server.md) |
| 12 | 12월 6일, 13일, 27일에 Search Console 수치 기록 | [measurement-log.md](measurement-log.md) |
