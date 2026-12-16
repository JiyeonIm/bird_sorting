import { CAPACITY, applyMove, createState, isDone, shuffle } from './rules.js';
import { winRate } from './difficulty.js';
import { mulberry32 } from './random.js';
import { solve } from './solver.js';
import PRESET from './stages.generated.js';

export const MAX_STAGE = 50;

const MAX_VEIL = 4; // 한 가지에서 알이 될 수 있는 최대 수 (바깥쪽 2마리는 항상 보인다)
const MAX_GAP = 3; // 한 가지에서 비워 둘 수 있는 최대 칸
const CANDIDATES = 12; // 풀 수 있는 배치를 이만큼 모아 가장 어려운 것을 쓴다
const ATTEMPTS = 400;
const GOAL_WINDOW = 5; // 모을 순서를 이만큼씩 묶어 섞는다
const GEN_NODES = 6000; // 후보 하나를 검증할 때의 탐색 한도

// from~to 레벨 사이에서 a → b로 고르게 변하는 값
const ramp = (n, from, to, a, b) => a + ((b - a) * (n - from)) / (to - from);
const step = (n, from, to, a, b) => Math.floor(ramp(n, from, to, a, b + 0.99));

/**
 * 레벨 번호 → 난이도.
 * types: 새 종류 수, sets: 모아야 할 6마리 묶음 수 (한 종류가 두 묶음일 수 있다),
 * gaps: 빈칸 6개를 나눠 갖는 가지 수, veilRatio: 전체 새 중 알의 비율
 * 가지는 항상 묶음보다 하나 많고, 통째로 빈 가지는 없다.
 */
export function stageConfig(stage) {
  const n = Math.min(Math.max(stage, 1), MAX_STAGE);
  if (n <= 10) return { types: step(n, 1, 10, 7, 9), sets: step(n, 1, 10, 8, 12), gaps: 3, veilRatio: ramp(n, 1, 10, 0.1, 0.2) };
  if (n <= 30) return { types: step(n, 11, 30, 9, 11), sets: step(n, 11, 30, 13, 14), gaps: 4, veilRatio: ramp(n, 11, 30, 0.23, 0.28) };
  return { types: 12, sets: step(n, 31, 50, 14, 15), gaps: 4, veilRatio: ramp(n, 31, 50, 0.28, 0.35) };
}

function randomState({ types, sets, gaps, veilRatio }, rng) {
  const order = shuffle([...Array(types).keys()], rng); // 두 묶음이 되는 종류가 레벨마다 다르게
  const birds = shuffle(Array.from({ length: sets * CAPACITY }, (_, i) => order[Math.floor(i / CAPACITY) % types]), rng);
  const sizes = Array(sets + 1).fill(CAPACITY);
  const short = shuffle([...sizes.keys()], rng).slice(0, gaps);
  for (let left = CAPACITY; left > 0;) {
    const i = short[Math.floor(rng() * gaps)];
    if (sizes[i] > CAPACITY - MAX_GAP) { sizes[i]--; left--; }
  }
  const branches = sizes.map((size) => birds.splice(0, size));

  const veil = branches.map(() => 0);
  for (let left = Math.round(sets * CAPACITY * veilRatio); left > 0;) {
    const i = Math.floor(rng() * branches.length);
    if (veil[i] < Math.min(MAX_VEIL, branches[i].length - 2)) { veil[i]++; left--; }
  }
  return createState(branches, { veil });
}

/**
 * 둥지에 나올 순서: 해법에서 완성되는 순서를 조금씩 섞는다.
 * 완성할 때마다 거의 바로 떠나되, 몇 묶음은 먼저 모여 차례를 기다리게 된다.
 */
export function goalOrder(state, path, rng) {
  const done = [];
  let cur = state;
  for (const m of path) {
    const r = applyMove(cur, ...m);
    if (r.cleared !== null) done.push(r.type);
    cur = r.state;
  }
  const order = [];
  while (done.length) order.push(...shuffle(done.splice(0, GOAL_WINDOW), rng));
  return order;
}

/** 레벨을 새로 만든다 (느려서 scripts/build-stages.mjs만 쓴다). 풀 수 있는 후보 중 가장 어려운 것을 고른다.
 *  반환: { branches, veil, goals } */
export function buildStage(stage) {
  const config = stageConfig(stage);
  const found = [];
  for (let attempt = 0; attempt < ATTEMPTS && found.length < CANDIDATES; attempt++) {
    const state = randomState(config, mulberry32(stage * 1000 + attempt));
    if (state.branches.some(isDone)) continue;
    const path = solve(state, { maxNodes: GEN_NODES });
    if (path) found.push({ state, path, win: winRate(state) });
  }
  if (found.length === 0) throw new Error(`레벨 ${stage} 생성 실패`);
  const { state, path } = found.sort((a, b) => a.win - b.win || b.path.length - a.path.length)[0];
  return { branches: state.branches, veil: state.veil, goals: goalOrder(state, path, mulberry32(stage)) };
}

const preset = (stage) => PRESET[Math.min(Math.max(stage, 1), MAX_STAGE)];

/** 미리 만들어 검증한 레벨. 마지막 레벨을 넘으면 마지막 레벨을 준다. */
export function generateStage(stage) {
  const { branches, veil } = preset(stage);
  return createState(branches, { veil });
}

/** 그 레벨에서 모을 새의 순서 (묶음마다 하나) */
export const stageGoals = (stage) => [...preset(stage).goals];
