// 새 도감: 종류별로 모은 횟수와 배지
const BADGES = [['gold', 50], ['silver', 20], ['bronze', 5]]; // 높은 것부터

export const BADGE_NAMES = { bronze: '동', silver: '은', gold: '금' };

/** 새 한 종류(id)를 한 번 모은 기록 → 새 progress */
export function collect(progress, id) {
  return { ...progress, codex: { ...progress.codex, [id]: (progress.codex[id] ?? 0) + 1 } };
}

export function badgeOf(count) {
  return BADGES.find(([, need]) => count >= need)?.[0] ?? null;
}

/** 다음 배지를 받는 횟수. 금 배지까지 받았으면 null */
export function nextGoal(count) {
  return BADGES.findLast(([, need]) => count < need)?.[1] ?? null;
}
