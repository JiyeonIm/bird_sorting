import { BASKET_CAPACITY, CAPACITY, createState, isCleared, isUniform } from './rules.js';
import { solve } from './solver.js';
import PRESET from './stages.generated.js';

export const MAX_STAGE = 50;
const MIN_TYPES = 5;
const MAX_TYPES = 8;
const EASY_STAGES = 2; // 초반 몇 스테이지는 꼬인 정도를 따지지 않고 처음 찾은 배치를 쓴다 (적응 구간)
export const VARIANTS = 4; // 스테이지마다 미리 만들어 두는 배치 수. 플레이할 때마다 그중 하나를 무작위로 고른다
const CANDIDATES = 6; // 그 이후는 후보를 이만큼 모아 가장 꼬인(해법이 가장 긴) 배치 VARIANTS개를 남긴다
const ATTEMPTS = 400;
const GEN_NODES = 6000; // 후보 하나를 검증할 때의 탐색 한도. 넘으면 버린다 (풀 수 없거나 너무 복잡한 배치)

// 새 규칙이 처음 등장하는 스테이지 (UI 안내용)
export const VEIL_STAGE = 3;
export const LOCK_STAGE = 9;
export const BASKET_LOCK_STAGE = 14;

/**
 * 스테이지 번호 → 난이도 설정. 점진적으로 어려워진다.
 * - 새 종류: 5종에서 시작해 7스테이지마다 1종씩 늘어난다. 바구니 잠금이 시작되는 14스테이지에서는 가지를 하나 줄이고(1종 감소) 다시 늘어 29스테이지부터 8종
 * - 빈 가지: 항상 1개 (빈 가지 0개에 잠금까지 겹치면 풀 수 있는 배치가 거의 없다)
 * - 가려진 새(?): 3스테이지부터. 가려지는 가지 비율(20%에서 시작해 23스테이지에 100%)과 깊이(1~4마리)가 점점 늘어난다
 * - 잠긴 가지: 9스테이지부터 1개, 24스테이지부터 2개, 40스테이지부터 3개
 * - 바구니: 3칸. 14스테이지부터 한 칸이 잠기고(새 1종 완성 시 열림), 30스테이지부터는 새 2종을 모아야 열리며,
 *   44스테이지부터는 두 칸이 잠긴다 (바구니를 아예 못 쓰면 거의 풀 수 없어서 한 칸은 항상 열어 둔다)
 */
export function stageConfig(stage) {
  const s = Math.min(Math.max(stage, 1), MAX_STAGE);
  const ramp = MIN_TYPES + Math.floor((s - 1) / 7);
  // 바구니 잠금이 시작되면 가지를 하나 줄여(새 1종 감소) 규칙은 그대로 두고 풀 수 있는 배치를 확보한다
  const types = Math.min(MAX_TYPES, s >= BASKET_LOCK_STAGE ? ramp - 1 : ramp);
  const veiled = s >= VEIL_STAGE;
  return {
    types,
    empties: 1,
    basketCapacity: BASKET_CAPACITY,
    capacity: CAPACITY,
    veilChance: veiled ? Math.min(1, 0.2 + (s - VEIL_STAGE) * 0.04) : 0,
    veilDepth: !veiled ? 0 : s < 9 ? 1 : Math.min(4, 2 + Math.floor((s - VEIL_STAGE) / 10)),
    lockedBranches: s < LOCK_STAGE ? 0 : s < 24 ? 1 : s < 40 ? 2 : 3,
    lockAtMax: Math.max(1, Math.floor(types / 2)), // 잠긴 가지는 1~이 값 종류를 모으면 열린다
    basketLockedSlots: s < BASKET_LOCK_STAGE ? 0 : s < 44 ? 1 : 2,
    basketLockAt: s >= 30 ? 2 : 1,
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

function randomState(config, rng) {
  const { types, empties, capacity, basketCapacity } = config;
  const birds = [];
  for (let t = 0; t < types; t++) for (let k = 0; k < capacity; k++) birds.push(t);
  shuffle(birds, rng);
  const branches = [];
  for (let i = 0; i < types; i++) branches.push(birds.slice(i * capacity, (i + 1) * capacity));
  for (let i = 0; i < empties; i++) branches.push([]);
  shuffle(branches, rng);

  const filled = branches.map((b, i) => i).filter((i) => branches[i].length > 0);
  const veil = branches.map((b) => (b.length > 0 && rng() < config.veilChance ? config.veilDepth : 0));
  const lockAt = branches.map(() => 0);
  shuffle(filled, rng)
    .slice(0, config.lockedBranches)
    .forEach((i) => {
      lockAt[i] = 1 + Math.floor(rng() * config.lockAtMax);
    });
  return createState(branches, capacity, [], basketCapacity, {
    veil,
    lockAt,
    basketLockedSlots: config.basketLockedSlots,
    basketLockAt: config.basketLockAt,
  });
}

// 풀 수 있는 배치를 못 찾았을 때 규칙을 하나씩 풀어 준다 (바구니 잠금 → 가지 잠금 → 가려진 새 → 빈 가지 순)
const RELAX_LEVELS = 7;
function easier(config, level) {
  const c = { ...config };
  if (level >= 1) c.basketLockedSlots = Math.min(c.basketLockedSlots, 1);
  if (level >= 2) c.basketLockedSlots = 0;
  if (level >= 3) c.lockedBranches = Math.max(0, c.lockedBranches - 1);
  if (level >= 4) c.lockedBranches = 0;
  if (level >= 5) c.veilDepth = Math.max(0, c.veilDepth - 1);
  if (level >= 6) c.empties += 1;
  return c;
}

/**
 * 스테이지 배치를 새로 만든다 (느릴 수 있다: 스테이지 만들기 스크립트가 쓴다).
 * 풀 수 있는 배치를 못 찾으면 규칙을 하나씩 풀어 준다. 몇 단계 풀었는지(level)도 함께 돌려준다.
 * states는 서로 다른 배치 최대 VARIANTS개다.
 */
export function buildStage(stage, { attempts = ATTEMPTS } = {}) {
  const base = stageConfig(stage);
  for (let level = 0; level < RELAX_LEVELS; level++) {
    const states = searchStage(stage, easier(base, level), attempts);
    if (states.length > 0) return { states, level };
  }
  throw new Error(`스테이지 ${stage} 생성 실패`);
}

/**
 * 스테이지의 배치 목록. 미리 만들어 둔 배치(stages.generated.js)를 읽으므로 즉시 열린다.
 * 마지막 스테이지 이후에는 마지막 스테이지의 배치를 다시 쓴다.
 */
export function stageVariants(stage) {
  const n = Math.min(Math.max(stage, 1), MAX_STAGE);
  const list = PRESET[n];
  if (list) return list.map((p) => createState(p.branches, CAPACITY, [], p.basketCapacity, p));
  return buildStage(n).states;
}

/**
 * 해결 가능함이 Solver로 검증된 스테이지. 미리 만든 배치 중 하나를 무작위로 고른다.
 * random: 0 이상 1 미만의 수를 돌려주는 함수 (테스트에서 고정할 수 있다)
 */
export function generateStage(stage, random = Math.random) {
  const variants = stageVariants(stage);
  return variants[Math.floor(random() * variants.length)];
}

/** createState에 그대로 넣을 수 있는 저장용 형태 */
export function serializeStage(state) {
  return {
    branches: state.branches,
    veil: state.veil,
    lockAt: state.lockAt,
    basketCapacity: state.basketCapacity,
    basketLockedSlots: state.basketLockedSlots,
    basketLockAt: state.basketLockAt,
  };
}

function searchStage(stage, config, attempts) {
  const easy = stage <= EASY_STAGES;
  const wanted = easy ? VARIANTS : CANDIDATES;
  const found = [];
  for (let attempt = 0; attempt < attempts && found.length < wanted; attempt++) {
    const rng = mulberry32(stage * 1000 + attempt);
    const state = randomState(config, rng);
    // 시작부터 한 종류로 가득 찬 가지가 있으면 퍼즐이 밋밋하다
    if (state.branches.some((b) => b.length === config.capacity && isUniform(b))) continue;
    if (isCleared(state)) continue;
    const path = solve(state, { maxNodes: GEN_NODES });
    if (path === null) continue;
    found.push({ state, length: path.length });
  }
  if (!easy) found.sort((x, y) => y.length - x.length);
  return found.slice(0, VARIANTS).map((f) => f.state);
}
