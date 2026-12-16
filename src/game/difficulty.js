// 난이도 측정: 앞을 내다보지 않는 가상 플레이어에게 여러 번 풀려 보고 깨는 비율을 잰다.
// 레벨을 만들 때와 테스트에서만 쓴다.
import { BASKET, applyMove, isCleared } from './rules.js';
import { stateKey, usefulMoves } from './solver.js';
import { mulberry32 } from './random.js';

const MAX_MOVES = 400;
const GIVE_UP = 16; // 갈 수 있는 곳이 모두 여러 번 지나온 상태면 포기한다

// 같은 종류 위에 먼저 놓고, 안 되면 빈 가지, 그다음 바구니를 쓴다. 지나온 상태는 피한다
function play(start, rng) {
  const visits = new Map();
  let state = start;
  for (let i = 0; i < MAX_MOVES; i++) {
    if (isCleared(state)) return true;
    let best = null;
    for (const [from, to, slot] of usefulMoves(state)) {
      const next = applyMove(state, from, to, slot).state;
      const key = stateKey(next);
      const merge = to !== BASKET && state.branches[to].length > 0;
      const base = to === BASKET ? 3 : !merge ? 2 : from === BASKET ? -1 : 0;
      const cost = base + (visits.get(key) ?? 0) * 4 + rng() * 1.5;
      if (!best || cost < best.cost) best = { cost, next, key };
    }
    if (!best || best.cost > GIVE_UP) return false;
    visits.set(best.key, (visits.get(best.key) ?? 0) + 1);
    state = best.next;
  }
  return false;
}

/** 가상 플레이어가 깨는 비율 (0~1). 낮을수록 어려운 판 */
export function winRate(state, games = 40) {
  let wins = 0;
  for (let i = 1; i <= games; i++) if (play(state, mulberry32(i))) wins++;
  return wins / games;
}
