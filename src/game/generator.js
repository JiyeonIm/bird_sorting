import { BASKET_CAPACITY, CAPACITY, createState, isCleared, isUniform } from './rules.js';
import { solve } from './solver.js';

export const MAX_STAGE = 30;
const MIN_TYPES = 3;
const MAX_TYPES = 8;
const TYPES_RAMP_STAGE = 20; // 이 스테이지에서 새 종류가 최대(8종)에 도달
const EASY_STAGES = 2; // 초반 몇 스테이지는 배치를 고르지 않고 바로 쓴다 (적응 구간)
const CANDIDATES = 8; // 그 이후는 후보 중 가장 꼬인(해법이 가장 긴) 배치를 고른다

/**
 * 스테이지 번호 → 난이도 설정. 점진적으로 어려워진다.
 * - 새 종류: 3종에서 시작해 20스테이지에 8종
 * - 빈 가지: 10스테이지까지 2개, 이후 1개
 * - 바구니: 20스테이지까지 3칸, 이후 2칸
 * (빈 가지 1개 + 바구니 0칸은 거의 풀 수 없고, 8종에 바구니 1칸은 너무 가혹해서 하한을 둔다)
 */
export function stageConfig(stage) {
  const s = Math.min(Math.max(stage, 1), MAX_STAGE);
  const ramp = Math.min(s, TYPES_RAMP_STAGE);
  const types = Math.round(MIN_TYPES + ((ramp - 1) * (MAX_TYPES - MIN_TYPES)) / (TYPES_RAMP_STAGE - 1));
  return {
    types,
    empties: s <= 10 ? 2 : 1,
    basketCapacity: s <= 20 ? BASKET_CAPACITY : BASKET_CAPACITY - 1,
    capacity: CAPACITY,
  };
}

// 시드 기반 난수: 같은 스테이지는 항상 같은 배치
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomState({ types, empties, capacity, basketCapacity }, rng) {
  const birds = [];
  for (let t = 0; t < types; t++) for (let k = 0; k < capacity; k++) birds.push(t);
  shuffle(birds, rng);
  const branches = [];
  for (let i = 0; i < types; i++) branches.push(birds.slice(i * capacity, (i + 1) * capacity));
  for (let i = 0; i < empties; i++) branches.push([]);
  return createState(shuffle(branches, rng), capacity, [], basketCapacity);
}

/**
 * 해결 가능함이 Solver로 검증된 스테이지를 생성한다.
 * 같은 스테이지 번호는 항상 같은 배치다 (시드 고정).
 */
export function generateStage(stage) {
  const config = stageConfig(stage);
  const wanted = stage <= EASY_STAGES ? 1 : CANDIDATES;
  let best = null;
  let bestLength = -1;
  let found = 0;
  for (let attempt = 0; attempt < 400 && found < wanted; attempt++) {
    const rng = mulberry32(stage * 1000 + attempt);
    const state = randomState(config, rng);
    // 시작부터 한 종류로 가득 찬 가지가 있으면 퍼즐이 밋밋하다
    if (state.branches.some((b) => b.length === config.capacity && isUniform(b))) continue;
    if (isCleared(state)) continue;
    const path = solve(state);
    if (path === null) continue;
    found++;
    if (path.length > bestLength) {
      best = state;
      bestLength = path.length;
    }
  }
  if (!best) throw new Error(`스테이지 ${stage} 생성 실패`);
  return best;
}
