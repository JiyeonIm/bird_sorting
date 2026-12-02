import { describe, expect, it } from 'vitest';
import {
  BASKET, applyMove, basketSpace, canMove, createState, isCleared, isHiddenAt, isLocked, listMoves, lockRemaining, topGroup,
} from './rules.js';
import { hint, solve, stateKey } from './solver.js';
import {
  BASKET_LOCK_STAGE, LOCK_STAGE, MAX_STAGE, VEIL_STAGE, VARIANTS, generateStage, stageConfig, stageVariants,
} from './generator.js';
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
  it('난이도가 점진적으로 증가한다 (종류는 늘고, 빈 가지는 줄고, 규칙은 하나씩 추가된다)', () => {
    expect(stageConfig(1).types).toBe(5);
    expect(stageConfig(MAX_STAGE).types).toBe(8);
    for (let s = 2; s <= MAX_STAGE; s++) {
      const prev = stageConfig(s - 1);
      const cur = stageConfig(s);
      // 바구니 잠금이 시작되는 스테이지에서만 가지를 하나 줄인다 (새 1종 감소)
      expect(cur.types).toBeGreaterThanOrEqual(s === BASKET_LOCK_STAGE ? prev.types - 1 : prev.types);
      expect(cur.empties).toBeLessThanOrEqual(s === BASKET_LOCK_STAGE ? prev.empties + 1 : prev.empties);
      expect(cur.veilDepth).toBeGreaterThanOrEqual(prev.veilDepth);
      expect(cur.veilChance).toBeGreaterThanOrEqual(prev.veilChance);
      expect(cur.lockedBranches).toBeGreaterThanOrEqual(prev.lockedBranches);
      expect(cur.basketLockedSlots).toBeGreaterThanOrEqual(prev.basketLockedSlots);
    }
  });
  it('초반은 규칙이 단순하고, 후반에는 가려진 새와 잠금이 모두 나온다', () => {
    for (let s = 1; s < VEIL_STAGE; s++) {
      expect(stageConfig(s).veilDepth).toBe(0);
      expect(stageConfig(s).lockedBranches).toBe(0);
    }
    const last = stageConfig(MAX_STAGE);
    expect(last.veilDepth).toBeGreaterThanOrEqual(3);
    expect(last.lockedBranches).toBeGreaterThanOrEqual(2);
    expect(last.basketLockedSlots).toBeGreaterThanOrEqual(1);
  });
  it('너무 가혹한 설정은 피한다 (빈 가지가 없으면 바구니가 넉넉해야 하고, 바구니는 항상 한 칸 이상 열려 있다)', () => {
    for (let s = 1; s <= MAX_STAGE; s++) {
      const c = stageConfig(s);
      if (c.empties === 0) expect(c.basketCapacity - c.basketLockedSlots).toBeGreaterThanOrEqual(1);
      expect(c.basketCapacity - c.basketLockedSlots).toBeGreaterThanOrEqual(1);
    }
  });
  it('스테이지마다 서로 다른 배치가 여러 개 있다', () => {
    for (let stage = 1; stage <= MAX_STAGE; stage++) {
      const variants = stageVariants(stage);
      expect(variants.length, `stage ${stage}`).toBeGreaterThanOrEqual(2);
      expect(variants.length).toBeLessThanOrEqual(VARIANTS);
      expect(new Set(variants.map((v) => JSON.stringify(v.branches))).size).toBe(variants.length);
    }
  });
  it('generateStage는 미리 만든 배치 중 하나를 고른다', () => {
    const variants = stageVariants(5);
    expect(generateStage(5, () => 0)).toEqual(variants[0]);
    expect(generateStage(5, () => 0.999)).toEqual(variants[variants.length - 1]);
    for (let i = 0; i < 20; i++) expect(variants).toContainEqual(generateStage(5));
  });
  it('마지막 스테이지 이후에는 마지막 배치를 다시 쓴다', () => {
    expect(stageVariants(MAX_STAGE + 3)).toEqual(stageVariants(MAX_STAGE));
  });
  it('모든 스테이지가 올바른 구성이며 해결 가능하다', () => {
    for (let stage = 1; stage <= MAX_STAGE; stage++) {
     for (const state of stageVariants(stage)) {
      const cfg = stageConfig(stage);
      const { types, capacity } = cfg;
      // 풀 수 있는 배치를 못 찾으면 규칙이 완화될 수 있다 (빈 가지는 늘고, 잠금은 줄어든다)
      expect(state.branches.length, `stage ${stage}`).toBeGreaterThanOrEqual(types + cfg.empties);
      expect(state.basketCapacity).toBe(cfg.basketCapacity);
      expect(state.basketLockedSlots).toBeLessThanOrEqual(cfg.basketLockedSlots);
      expect(state.lockAt.filter((n) => n > 0).length).toBeLessThanOrEqual(cfg.lockedBranches);
      expect(state.basket).toEqual([]);
      expect(state.veil).toHaveLength(state.branches.length);
      expect(state.lockAt).toHaveLength(state.branches.length);
      const counts = {};
      for (const b of state.branches) {
        expect(b.length).toBeLessThanOrEqual(capacity);
        for (const bird of b) counts[bird] = (counts[bird] || 0) + 1;
      }
      expect(Object.keys(counts)).toHaveLength(types);
      for (const c of Object.values(counts)) expect(c).toBe(capacity);
      // 잠긴 가지는 새 종류 수보다 큰 조건으로 잠기지 않는다 (영영 못 여는 일이 없다)
      for (const n of state.lockAt) expect(n).toBeLessThanOrEqual(types);
      const path = solve(state);
      expect(path, `stage ${stage}`).not.toBeNull();
      let cur = state;
      for (const m of path) cur = applyMove(cur, ...m).state;
      expect(isCleared(cur)).toBe(true);
     }
    }
  }, 120000);
  it('새 규칙은 안내하는 스테이지부터 실제로 나온다', () => {
    const veils = (n) => stageVariants(n).some((s) => s.veil.some((v) => v > 0));
    const locks = (n) => stageVariants(n).some((s) => s.lockAt.some((v) => v > 0));
    expect(veils(VEIL_STAGE)).toBe(true);
    expect(locks(LOCK_STAGE)).toBe(true);
    expect(stageVariants(BASKET_LOCK_STAGE).every((s) => s.basketLockedSlots > 0)).toBe(true);
    for (let n = 1; n < VEIL_STAGE; n++) expect(veils(n)).toBe(false);
    for (let n = 1; n < LOCK_STAGE; n++) expect(locks(n)).toBe(false);
  });
  it('listMoves의 모든 이동은 합법', () => {
    const s = generateStage(3);
    for (const m of listMoves(s)) expect(canMove(s, ...m)).toBe(true);
  });
});

describe('가려진 새', () => {
  const V = (branches, veil, rest = {}) => createState(branches, 6, [], 3, { veil, ...rest });

  it('안쪽 새만 가려지고 가장 바깥쪽 새는 항상 보인다', () => {
    const s = V([[0, 1, 2, 3]], [3]);
    expect([0, 1, 2, 3].map((k) => isHiddenAt(s, 0, k))).toEqual([true, true, true, false]);
    const all = V([[0, 1]], [5]); // veil이 새 수보다 커도 바깥쪽은 보인다
    expect([0, 1].map((k) => isHiddenAt(all, 0, k))).toEqual([true, false]);
  });
  it('topGroup은 가려진 새를 묶음에 넣지 않는다', () => {
    expect(topGroup([1, 1, 1, 1], 0)).toEqual({ type: 1, count: 4 });
    expect(topGroup([1, 1, 1, 1], 2)).toEqual({ type: 1, count: 2 });
    expect(topGroup([1, 1, 1, 1], 9)).toEqual({ type: 1, count: 1 });
  });
  it('가려진 새는 함께 움직이지 않고, 바깥쪽이 빠지면 다음 새가 드러난다', () => {
    const s = V([[2, 1, 1, 1], []], [2, 0]);
    const r = applyMove(s, 0, 1);
    expect(r.moved).toBe(2); // 보이는 1,1만 이동. 가려진 새(2, 1)는 남는다
    expect(r.state.branches).toEqual([[2, 1], [1, 1]]);
    expect(r.state.veil[0]).toBe(1); // 이제 안쪽 1마리만 가려져 있다
    expect(isHiddenAt(r.state, 0, 1)).toBe(false);
  });
  it('모두 빠지면 veil이 0으로 정리된다', () => {
    const r = applyMove(V([[0, 1], [], []], [1, 0, 0]), 0, 1);
    expect(r.state.veil[0]).toBe(0);
    const r2 = applyMove(r.state, 0, 2);
    expect(r2.state.branches[0]).toEqual([]);
    expect(r2.state.veil[0]).toBe(0);
  });
  it('가려진 새가 있어도 입력 state는 바뀌지 않는다', () => {
    const s = V([[0, 1, 1], []], [1, 0]);
    applyMove(s, 0, 1);
    expect(s.veil).toEqual([1, 0]);
    expect(s.branches).toEqual([[0, 1, 1], []]);
  });
  it('가득 모여 날아간 가지의 veil은 초기화된다', () => {
    const s = V([[1, 0], [0, 0, 0, 0, 0]], [0, 3]);
    const r = applyMove(s, 0, 1);
    expect(r.cleared).toBe(1);
    expect(r.state.veil[1]).toBe(0);
  });
  it('되돌리기는 가려진 상태까지 복원한다', () => {
    const g0 = newGame(V([[0, 1, 1], []], [1, 0]));
    const { game: g1 } = move(g0, 0, 1);
    expect(g1.state.veil[0]).toBe(0);
    expect(undo(g1).state.veil[0]).toBe(1);
  });
  it('상태 키는 가려진 정도가 다르면 다른 상태로 본다', () => {
    const a = V([[0, 1, 1], []], [0, 0]);
    const b = V([[0, 1, 1], []], [2, 0]);
    expect(stateKey(a)).not.toBe(stateKey(b));
  });
});

describe('잠긴 가지', () => {
  const L = (branches, lockAt, done = 0) => createState(branches, 6, [], 3, { lockAt, done });

  it('남은 종류 수와 잠금 여부를 알려 준다', () => {
    const s = L([[0], [1], []], [0, 2, 1], 1);
    expect(isLocked(s, 0)).toBe(false);
    expect(isLocked(s, 1)).toBe(true);
    expect(isLocked(s, 2)).toBe(false);
    expect(lockRemaining(s, 1)).toBe(1);
    expect(lockRemaining(s, 2)).toBe(0);
  });
  it('잠긴 가지에서도, 잠긴 가지로도 옮길 수 없다', () => {
    const s = L([[0, 1], [2, 1], []], [0, 1, 0]);
    expect(canMove(s, 1, 2)).toBe(false); // 잠긴 가지에서 꺼내기
    expect(canMove(s, 0, 1)).toBe(false); // 잠긴 가지로 넣기
    expect(canMove(s, 0, 2)).toBe(true);
    expect(canMove(s, 1, BASKET)).toBe(false);
  });
  it('새 한 종류가 날아가면 done이 늘고 가지가 열린다', () => {
    const s = L([[1, 0], [0, 0, 0, 0, 0], [2, 1]], [0, 0, 1]);
    expect(canMove(s, 2, 0)).toBe(false);
    const r = applyMove(s, 0, 1);
    expect(r.cleared).toBe(1);
    expect(r.state.done).toBe(1);
    expect(isLocked(r.state, 2)).toBe(false);
    expect(canMove(r.state, 2, 0)).toBe(true);
  });
  it('잠긴 가지에 새가 남아 있으면 클리어가 아니다', () => {
    expect(isCleared(L([[], [0]], [0, 1]))).toBe(false);
  });
  it('되돌리면 done과 잠금도 되돌아온다', () => {
    const g0 = newGame(L([[1, 0], [0, 0, 0, 0, 0], [2, 1]], [0, 0, 1]));
    const { game: g1 } = move(g0, 0, 1);
    expect(g1.state.done).toBe(1);
    const g2 = undo(g1);
    expect(g2.state.done).toBe(0);
    expect(isLocked(g2.state, 2)).toBe(true);
  });
  it('Solver는 잠금이 풀리는 순서까지 고려해 푼다', () => {
    // 가지 2의 새는 한 종류(파랑 계열 1)가 완성돼야 꺼낼 수 있다
    const s = createState(
      [[0, 1, 0, 0, 0, 0], [1, 1, 1, 1, 1], [0], []],
      6, [], 3, { lockAt: [0, 0, 1, 0] },
    );
    const path = solve(s);
    expect(path).not.toBeNull();
    let cur = s;
    for (const m of path) cur = applyMove(cur, ...m).state;
    expect(isCleared(cur)).toBe(true);
  });
  it('열리지 않아 영영 풀 수 없는 퍼즐은 null', () => {
    // 두 가지 모두 새 1종이 날아가야 열리는데, 날려 보낼 방법이 없다
    const s = createState([[0, 1], [1, 0]], 2, [], 1, { lockAt: [1, 1] });
    expect(solve(s)).toBeNull();
  });
});

describe('잠긴 바구니 칸', () => {
  const B = (branches, done = 0) =>
    createState(branches, 6, [], 3, { basketLockedSlots: 2, basketLockAt: 1, done });

  it('잠긴 칸만큼 쓸 수 있는 칸이 줄고, 조건을 채우면 열린다', () => {
    expect(basketSpace(B([[0]]))).toBe(1);
    expect(basketSpace(B([[0]], 1))).toBe(3);
  });
  it('열린 칸까지만 새를 넣을 수 있다', () => {
    let s = B([[0], [1], [2]]);
    s = applyMove(s, 0, BASKET).state;
    expect(canMove(s, 1, BASKET)).toBe(false);
  });
  it('조건을 채우면 같은 상태에서 바구니를 더 쓸 수 있다', () => {
    let s = B([[0], [1]], 1);
    s = applyMove(s, 0, BASKET).state;
    expect(canMove(s, 1, BASKET)).toBe(true);
  });
  it('잠금 설정이 없으면 기존처럼 전체 칸을 쓴다', () => {
    expect(basketSpace(S([0]))).toBe(3);
  });
});

describe('저장', () => {
  const memory = () => {
    const m = new Map();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  };
  it('저장 후 불러온다', () => {
    const st = memory();
    saveProgress({ stage: 4, highestStage: 6 }, st);
    expect(loadProgress(st)).toEqual({ stage: 4, highestStage: 6 });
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
  it('클리어하면 다음 스테이지로 넘어가고 도달한 최고 스테이지를 기억한다', () => {
    let p = recordClear({ stage: 1, highestStage: 1 }, 1);
    expect(p).toEqual({ stage: 2, highestStage: 2 });
    p = recordClear({ stage: 1, highestStage: 6 }, 1); // 이미 더 멀리 갔던 사람이 앞 스테이지를 다시 깬 경우
    expect(p).toEqual({ stage: 2, highestStage: 6 });
  });
  it('예전 저장 데이터(최고 기록 포함)도 문제없이 불러온다', () => {
    const st = memory();
    st.setItem('birdSorting:v1', JSON.stringify({ stage: 3, highestStage: 3, bestMoves: { 1: 20 } }));
    expect(loadProgress(st)).toEqual({ stage: 3, highestStage: 3 });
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
