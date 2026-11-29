/** 사이트 공통 설정. 개인화·운영 값은 여기 한 곳에. */
export const SITE_NAME = '모난돌 플레이';
export const BRAND = '모난돌';
export const SITE_TAGLINE = '게이머가 방송에서 붙는 30초 테스트';
export const BUSINESS_INFO = '{{사업자정보}}';
export const CONTACT = '{{문의처}}';

/** 순위 서버 주소. 비어 있으면 순위표를 화면에 띄우지 않는다. */
export const API_BASE: string = import.meta.env.PUBLIC_API_BASE ?? '';
/** 광고. 승인 전에는 끈다. 켜도 대기·결과 화면에만 둔다. */
export const ADS = { enabled: false, client: '' };

export function url(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return base + (path.startsWith('/') ? path : '/' + path);
}
export function absUrl(path: string, site: URL | undefined): string {
  return new URL(url(path), site ?? 'http://localhost').toString();
}
