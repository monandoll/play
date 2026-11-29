/** 사이트 공통 설정. 개인화·운영 값은 여기 한 곳에. */
export const SITE_NAME = '모난돌 플레이';
export const BRAND = '모난돌';
export const SITE_TAGLINE = '게이머 체력장';
/** 사업자 없이 개인이 운영한다(오너 결정 2026-11-30). 사업자 정보 표기는 두지 않는다. */
/** 문의처: 실명·개인 메일 대신 저장소의 문의 게시판을 쓴다. */
export const CONTACT_URL = 'https://github.com/monandoll/play/issues';
export const CONTACT_LABEL = '문의 게시판';

/** 서버 주소(접속 기록·순위). 비어 있으면 아무것도 보내지 않는다. 켜려면 여기에 Worker 주소를 적는다. */
export const API_BASE: string = import.meta.env.PUBLIC_API_BASE ?? 'https://monandol-play.wiwe.workers.dev';
/** 접속 이벤트를 받는 주소. 서버가 없으면 빈 문자열이고, 그때는 브라우저에만 쌓인다. */
export const EVENTS_ENDPOINT: string = API_BASE ? `${API_BASE.replace(/\/$/, '')}/e` : '';
/** 광고. 승인 전에는 끈다. 켜도 대기·결과 화면에만 둔다. */
export const ADS = { enabled: false, client: '' };

export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return base + (path.startsWith('/') ? path : '/' + path);
}
export function absUrl(path: string, site: URL | undefined): string {
  return new URL(url(path), site ?? 'http://localhost').toString();
}
