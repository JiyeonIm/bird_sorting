import { describe, expect, it } from 'vitest';
import { BASKET, applyMove, canMove, createState, isCleared, listMoves, topGroup } from './rules.js';
import { hint, solve } from './solver.js';
import { MAX_STAGE, generateStage, stageConfig } from './generator.js';
import { canUndo, move, newGame, restart, undo } from './game.js';
import { loadProgress, recordClear, saveProgress } from './storage.js';

const S = (...branches) => createState(branches);

describe('topGroup', () => {
  it('바깥쪽 연속 같은 종류를 센다', () => {
    expect(topGroup([1, 0, 2, 2])).toEqual({ type: 2, count: 2 });
    expect(topGroup([3])).toEqual({ type: 3, count: 1 });
    expect(topGroup([])).toBeNull();
  });
});

describe('canMove', () => {
  const state = S([0, 1], [2, 1], [0], [], [0, 0, 0]);
  it('빈 가지로 이동 가능', () => expect(canMove(state, 0, 3)).toBe(true));
  it('바깥쪽이 같은 종류인 가지로 이동 가능', () => expect(canMove(state, 0, 1)).toBe(true));
  it('바깥쪽이 다른 종류면 불가', () => expect(canMove(state, 0, 2)).toBe(false));
  it('빈 가지에서 이동 불가', () => expect(canMove(state, 3, 0)).toBe(false));
  it('같은 가지로 이동 불가', () => expect(canMove(state, 0, 0)).toBe(false));
  it('범위 밖 인덱스는 불가', () => expect(canMove(state, 0, 9)).toBe(false));
  it('가득 찬 가지로 이동 불가', () => {
    const full = S([1], [0, 2, 1, 1, 1, 1]);
    expect(canMove(full, 0, 1)).toBe(false);
  });
});

describe('applyMove', () => {
  it('연속된 같은 종류가 함께 이동한다', () => {
    const r = applyMove(S([0, 1, 1], []), 0, 1);
    expect(r.state.branches).toEqual([[0], [1, 1]]);
    expect(r.moved).toBe(2);
  });
  it('수용량을 넘지 않는 만큼만 이동한다', () => {
    // 묶음은 3마리지만 대상에 1칸만 남아 있다
    const r = applyMove(S([0, 1, 1, 1], [2, 1, 1, 1, 1]), 0, 1);
    expect(r.moved).toBe(1);
    expect(r.state.branches).toEqual([[0, 1, 1], [2, 1, 1, 1, 1, 1]]);
  });
  it('입력 state를 바꾸지 않는다', () => {
    const s = S([0, 1], []);
    applyMove(s, 0, 1);
    expect(s.branches).toEqual([[0, 1], []]);
  });
  it('불가능한 이동은 null', () => expect(applyMove(S([0], [1]), 0, 1)).toBeNull());
  it('수용량만큼 모이면 날아가고 가지가 빈다', () => {
    const r = applyMove(S([1, 0], [0, 0, 0, 0, 0]), 0, 1);
    expect(r.cleared).toBe(1);
    expect(r.state.branches).toEqual([[1], []]);
  });
});

describe('승리 조건', () => {
  it('모든 가지가 비면 클리어', () => {
    expect(isCleared(S([], [], []))).toBe(true);
    expect(isCleared(S([], [0]))).toBe(false);
  });
  it('마지막 묶음이 날아가면 클리어', () => {
    const r = applyMove(S([0], [0, 0, 0, 0, 0]), 0, 1);
    expect(isCleared(r.state)).toBe(true);
  });
});

describe('되돌리기', () => {
  it('이동과 횟수를 되돌린다', () => {
    const g0 = newGame(S([0, 1], [1], []));
    const { game: g1 } = move(g0, 0, 1);
    expect(g1.moves).toBe(1);
    expect(canUndo(g1)).toBe(true);
    const g2 = undo(g1);
    expect(g2.state).toEqual(g0.state);
    expect(g2.moves).toBe(0);
    expect(canUndo(g2)).toBe(false);
  });
  it('불가능한 이동은 횟수와 기록을 늘리지 않는다', () => {
    const g0 = newGame(S([0], [1]));
    const { game, result } = move(g0, 0, 1);
    expect(result).toBeNull();
    expect(game).toBe(g0);
  });
  it('기록이 없으면 undo는 변화 없음', () => {
    const g = newGame(S([0], []));
    expect(undo(g)).toBe(g);
  });
  it('restart는 처음 상태로 돌린다', () => {
    const g0 = newGame(S([0, 1], [1], []));
    const g1 = move(move(g0, 0, 1).game, 1, 2).game;
    const r = restart(g1);
    expect(r.state).toEqual(g0.state);
    expect(r.moves).toBe(0);
    expect(r.history).toEqual([]);
  });
});

describe('Solver', () => {
  it('이미 클리어면 빈 해법', () => expect(solve(S([], []))).toEqual([]));
  it('간단한 퍼즐을 풀고 해법이 실제로 클리어한다', () => {
    const s = S([0, 1, 0, 1, 0, 1], [1, 0, 1, 0, 1, 0], []);
    const path = solve(s);
    expect(path).not.toBeNull();
    let cur = s;
    for (const m of path) cur = applyMove(cur, ...m).state;
    expect(isCleared(cur)).toBe(true);
  });
  it('풀 수 없는 퍼즐은 null', () => {
    // 빈 가지도 바구니도 없고 모든 가지가 가득 차 있으며 바깥쪽이 모두 다름
    expect(solve(createState([[0, 1, 0, 1, 0, 1], [1, 0, 1, 0, 1, 0]], 6, [], 0))).toBeNull();
  });
  it('hint는 합법적인 이동이며 따라가면 풀 수 있다', () => {
    const s = S([0, 1, 0, 1, 0, 1], [1, 0, 1, 0, 1, 0], []);
    const h = hint(s);
    expect(canMove(s, ...h)).toBe(true);
    expect(solve(applyMove(s, ...h).state)).not.toBeNull();
  });
  it('클리어 상태의 hint는 null', () => expect(hint(S([], []))).toBeNull());
});

describe('스테이지 생성', () => {
  it('난이도가 점진적으로 증가한다 (종류는 늘고, 빈 가지와 바구니는 줄지 않게 늘어나지 않는다)', () => {
    expect(stageConfig(1).types).toBe(3);
    expect(stageConfig(MAX_STAGE).types).toBe(8);
    for (let s = 2; s <= MAX_STAGE; s++) {
      const prev = stageConfig(s - 1);
      const cur = stageConfig(s);
      expect(cur.types).toBeGreaterThanOrEqual(prev.types);
      expect(cur.empties).toBeLessThanOrEqual(prev.empties);
      expect(cur.basketCapacity).toBeLessThanOrEqual(prev.basketCapacity);
    }
  });
  it('너무 가혹한 설정은 피한다 (빈 가지 1개 이상, 바구니 2칸 이상)', () => {
    for (let s = 1; s <= MAX_STAGE; s++) {
      expect(stageConfig(s).empties).toBeGreaterThanOrEqual(1);
      expect(stageConfig(s).basketCapacity).toBeGreaterThanOrEqual(2);
    }
  });
  it('같은 스테이지는 항상 같은 배치', () => {
    expect(generateStage(5)).toEqual(generateStage(5));
  });
  it('모든 스테이지가 올바른 구성이며 해결 가능하다', () => {
    for (let stage = 1; stage <= MAX_STAGE; stage++) {
      const state = generateStage(stage);
      const { types, empties, capacity, basketCapacity } = stageConfig(stage);
      expect(state.branches).toHaveLength(types + empties);
      expect(state.basketCapacity).toBe(basketCapacity);
      expect(state.basket).toEqual([]);
      const counts = {};
      for (const b of state.branches) {
        expect(b.length).toBeLessThanOrEqual(capacity);
        for (const bird of b) counts[bird] = (counts[bird] || 0) + 1;
      }
      expect(Object.keys(counts)).toHaveLength(types);
      for (const c of Object.values(counts)) expect(c).toBe(capacity);
      const path = solve(state);
      expect(path, `stage ${stage}`).not.toBeNull();
      let cur = state;
      for (const m of path) cur = applyMove(cur, ...m).state;
      expect(isCleared(cur)).toBe(true);
    }
  }, 120000);
  it('listMoves의 모든 이동은 합법', () => {
    const s = generateStage(3);
    for (const m of listMoves(s)) expect(canMove(s, ...m)).toBe(true);
  });
});

describe('저장', () => {
  const memory = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };
  it('저장 후 불러온다', () => {
    const st = memory();
    saveProgress({ stage: 4, highestStage: 6, bestMoves: { 1: 9 } }, st);
    expect(loadProgress(st)).toEqual({ stage: 4, highestStage: 6, bestMoves: { 1: 9 } });
  });
  it('데이터가 없거나 손상되면 기본값', () => {
    expect(loadProgress(memory()).stage).toBe(1);
    const bad = { getItem: () => '{not json', setItem() {} };
    expect(loadProgress(bad).stage).toBe(1);
  });
  it('스토리지 접근이 막혀도 죽지 않는다', () => {
    const blocked = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    expect(loadProgress(blocked).stage).toBe(1);
    expect(saveProgress({ stage: 1 }, blocked)).toBe(false);
  });
  it('클리어 기록은 최소 이동 횟수를 유지한다', () => {
    let p = recordClear({ stage: 1, highestStage: 1, bestMoves: {} }, 1, 20);
    expect(p.stage).toBe(2);
    p = recordClear(p, 1, 15);
    expect(p.bestMoves[1]).toBe(15);
    p = recordClear(p, 1, 30);
    expect(p.bestMoves[1]).toBe(15);
  });
});

describe('바구니', () => {
  const stuck = () => createState([[0, 0, 0, 0, 0, 1], [1, 1, 1, 1, 1, 0]]);

  it('가지의 바깥쪽 새 1마리를 바구니에 넣는다', () => {
    const r = applyMove(S([0, 1, 1], []), 0, BASKET);
    expect(r.moved).toBe(1);
    expect(r.state.branches[0]).toEqual([0, 1]);
    expect(r.state.basket).toEqual([1]);
  });
  it('바구니가 가득 차면 넣을 수 없다', () => {
    const full = createState([[0, 1]], 6, [2, 3, 4]);
    expect(canMove(full, 0, BASKET)).toBe(false);
  });
  it('빈 가지에서는 바구니로 옮길 수 없다', () => expect(canMove(S([], []), 0, BASKET)).toBe(false));
  it('바구니의 새를 지정해서 빈 가지나 같은 종류 위로 옮긴다', () => {
    const s = createState([[], [2, 1], [3]], 6, [0, 1, 2]);
    expect(canMove(s, BASKET, 0, 1)).toBe(true); // 빈 가지
    expect(canMove(s, BASKET, 1, 1)).toBe(true); // 바깥쪽이 같은 종류(1)
    expect(canMove(s, BASKET, 1, 0)).toBe(false); // 종류가 다름
    expect(canMove(s, BASKET, 2, 2)).toBe(false);
    const r = applyMove(s, BASKET, 1, 1);
    expect(r.state.basket).toEqual([0, 2]);
    expect(r.state.branches[1]).toEqual([2, 1, 1]);
    expect(r.moved).toBe(1);
  });
  it('바구니에서 옮겨 가득 모이면 날아간다', () => {
    const s = createState([[0, 0, 0, 0, 0]], 6, [0]);
    const r = applyMove(s, BASKET, 0, 0);
    expect(r.cleared).toBe(0);
    expect(isCleared(r.state)).toBe(true);
  });
  it('바구니에 새가 남아 있으면 클리어가 아니다', () => {
    expect(isCleared(createState([[], []], 6, [1]))).toBe(false);
  });
  it('바구니 이동도 되돌릴 수 있다', () => {
    const g0 = newGame(S([0, 1], []));
    const { game: g1 } = move(g0, 0, BASKET);
    expect(g1.state.basket).toEqual([1]);
    const g2 = undo(g1);
    expect(g2.state).toEqual(g0.state);
  });
  it('입력 state를 바꾸지 않는다', () => {
    const s = createState([[0, 1]], 6, [2]);
    applyMove(s, 0, BASKET);
    applyMove(s, BASKET, 0);
    expect(s.branches).toEqual([[0, 1]]);
    expect(s.basket).toEqual([2]);
  });
  it('바구니가 있으면 막힌 퍼즐도 풀 수 있고, 없으면 풀 수 없다', () => {
    const withBasket = solve(stuck());
    expect(withBasket).not.toBeNull();
    let cur = stuck();
    for (const m of withBasket) cur = applyMove(cur, ...m).state;
    expect(isCleared(cur)).toBe(true);
    expect(solve(createState([[0, 0, 0, 0, 0, 1], [1, 1, 1, 1, 1, 0]], 6, [], 0))).toBeNull();
  });
  it('바구니에 새가 있는 상태에서도 hint가 합법 이동을 준다', () => {
    const s = createState([[0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 0]], 6, [1]);
    const h = hint(s);
    expect(canMove(s, ...h)).toBe(true);
  });
});
