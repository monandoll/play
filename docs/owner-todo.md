# 오너가 할 일

| 순서 | 일 | 왜 |
|---|---|---|
| 1 | 헤드폰을 끼고 https://monandoll.github.io/play/t/sapl/ 를 직접 해 본다(PC, 아이폰, 안드로이드) | 소리가 실제로 발소리처럼 들리는지, 앞뒤가 구분되는지, 아이폰에서 소리가 나는지는 기기에서만 알 수 있다 |
| 2 | Google Search Console에 `https://monandoll.github.io/play/` URL 접두어 속성을 추가하고 HTML 태그 값을 알려 준다 | 태그를 넣어 배포한 뒤 sitemap(`sitemap-index.xml`) 제출과 색인 요청을 한다 |
| 3 | 네이버 서치어드바이저에 같은 주소를 등록하고 소유 확인 태그 값을 알려 준다 | 네이버 색인 |
| 4 | `monandoll.github.io` 루트 저장소의 robots.txt에 `Sitemap: https://monandoll.github.io/play/sitemap-index.xml` 추가를 승인한다 | robots.txt는 도메인 루트 것만 읽힌다. `/play/robots.txt`는 검색 엔진이 보지 않는다 |
| 5 | 키워드 도구(Google Ads 키워드 플래너 또는 네이버 검색광고)로 "사플 테스트" 검색량을 본다 | 수요 점수가 지금은 [가정] |
| 6 | 사업자 정보와 문의처를 정한다 | 사이트에 `{{사업자정보}}`, `{{문의처}}`가 그대로 보인다 |
| 7 | 스트리머 제안을 보낼지, 보낸다면 어떤 연락처(전화번호·주소 표시 의무)로 보낼지 정한다. 법률 검토 여부도 | [marketing/rules-check.md](marketing/rules-check.md) |
| 8 | 순위 서버와 이벤트 수집을 켤지 정한다(Cloudflare 계정) | [leaderboard-server.md](leaderboard-server.md), [marketing/tracking.md](marketing/tracking.md) |
| 9 | 12월 6일, 13일, 27일에 Search Console 수치를 [measurement-log.md](measurement-log.md)에 적는다 | 28일 판정 |
| 10 | 애드센스, 도메인 구매 | 28일 판정 뒤 |
