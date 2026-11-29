import type { CategoryId } from './types';

export const CATEGORIES: Record<CategoryId, { name: string; title: string; description: string; intro: string }> = {
  sound: { name: '소리', title: '소리 테스트 모음', description: '소리만 듣고 방향과 거리를 맞히는 게이머용 테스트 모음. 헤드폰만 있으면 바로 시작합니다.', intro: '화면이 아니라 귀로 푸는 테스트입니다. 헤드폰이나 이어폰을 끼고 하세요.' },
  reaction: { name: '반응', title: '반응 테스트 모음', description: '신호를 보고 얼마나 빨리, 얼마나 정확하게 반응하는지 재는 테스트 모음. 속임 신호가 섞여 있고, 같은 타이밍으로 친구와 붙는 도전 링크가 나옵니다.', intro: '빠르기만 재지 않습니다. 속임 신호에 안 속는지도 같이 봅니다.' },
  aim: { name: '에임', title: '에임 테스트 모음', description: '마우스와 터치로 표적을 맞히는 에임 테스트 모음. 설치 없이 25초면 끝나고, 표적 위치가 같은 도전 링크로 점수를 비교합니다.', intro: '표적을 얼마나 빨리, 얼마나 가운데에 맞히는지 봅니다.' },
  timing: { name: '타이밍', title: '타이밍 테스트 모음', description: '움직이는 바늘을 정확한 순간에 멈추는 타이밍 테스트 모음. 속도를 읽고 미리 누르는 감각을 20초에 재고, 같은 문제로 친구와 붙습니다.', intro: '정해진 순간에 정확히 누르는 테스트입니다.' },
  memory: { name: '기억', title: '기억 테스트 모음', description: '잠깐 본 위치를 얼마나 정확히 기억하는지 재는 기억 테스트 모음. 미니맵에 1.2초 찍힌 점을 다시 찍고, 같은 문제로 점수를 비교합니다.', intro: '잠깐 보여 준 것을 기억해서 푸는 테스트입니다.' },
  judgment: { name: '판단', title: '판단 테스트 모음', description: '급한 순간에 쏠지 말지를 고르는 판단 테스트 모음. 적만 누르고 아군은 참아야 하며, 틀리면 크게 깎입니다. 같은 순서로 친구와 붙습니다.', intro: '빠르게 고르되 틀리면 깎입니다.' },
};
