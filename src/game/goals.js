// 맨 위 둥지 두 칸의 "모을 새". 순수 로직.
// goals = { slots: [종류|null, 종류|null], queue: 종류[], gone: 가지 인덱스[] }
// - slots: 지금 둥지에 보이는 목표, queue: 그다음 차례들
// - gone: 새들이 둥지로 떠나 사라진 가지. 규칙(rules.js)에서는 완성된 가지로 남아 있어 인덱스가 밀리지 않는다.
import { isDone } from './rules.js';

export const NESTS = 2;

export function newGoals(order) {
  return { slots: Array.from({ length: NESTS }, (_, k) => order[k] ?? null), queue: order.slice(NESTS), gone: [] };
}

/**
 * 완성된 가지 중 둥지의 목표와 같은 종류를 차례로 보낸다. 새 목표가 이미 완성돼 있으면 이어서 떠난다.
 * 반환: { goals, trips } — trips는 떠나는 순서대로 [{ branch, slot, type, next }], next는 그 둥지의 다음 목표
 */
export function fillNests(goals, state) {
  const slots = [...goals.slots];
  const queue = [...goals.queue];
  const gone = [...goals.gone];
  const trips = [];
  const ready = (type) => state.branches.findIndex((b, i) => isDone(b) && b[0] === type && !gone.includes(i));
  for (;;) {
    const slot = slots.findIndex((type) => type !== null && ready(type) >= 0);
    if (slot < 0) return { goals: { slots, queue, gone }, trips };
    const type = slots[slot];
    const branch = ready(type);
    const next = queue.shift() ?? null;
    slots[slot] = next;
    gone.push(branch);
    trips.push({ branch, slot, type, next });
  }
}
