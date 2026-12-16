import { describe, expect, it } from 'vitest';
import { MAX_STAGE, generateStage, stageConfig } from './generator.js';
import { CAPACITY, applyMove, isCleared, isHiddenAt, isUniform } from './rules.js';
import { hint, solve } from './solver.js';

const hiddenCount = (s) => s.branches.reduce((n, b, i) => n + b.filter((_, k) => isHiddenAt(s, i, k)).length, 0);

describe('난이도 (PRD 4절)', () => {
  it.each([[1, 10, 4, 5, 3, 0, 0], [11, 30, 6, 8, 2, 0.1, 0.1], [31, 50, 9, 12, 1, 0.2, 0.3]])(
    '%i~%i 레벨', (from, to, minTypes, maxTypes, empties, minVeil, maxVeil) => {
      expect(stageConfig(from).types).toBe(minTypes);
      expect(stageConfig(to).types).toBe(maxTypes);
      for (let n = from; n <= to; n++) {
        const c = stageConfig(n);
        expect(c.types).toBeGreaterThanOrEqual(stageConfig(Math.max(1, n - 1)).types);
        expect(c.empties).toBe(empties);
        expect(c.veilRatio).toBeGreaterThanOrEqual(minVeil);
        expect(c.veilRatio).toBeLessThanOrEqual(maxVeil);
      }
    });
  it('50레벨까지 있고 12종이 모두 나온다', () => {
    expect(MAX_STAGE).toBe(50);
    expect(stageConfig(50).types).toBe(12);
  });
});

describe('레벨', () => {
  it('같은 번호는 항상 같은 판이고, 레벨마다 판이 다르다', () => {
    expect(generateStage(7)).toEqual(generateStage(7));
    const all = Array.from({ length: MAX_STAGE }, (_, i) => JSON.stringify(generateStage(i + 1).branches));
    expect(new Set(all).size).toBe(MAX_STAGE);
  });
  it.each(Array.from({ length: 50 }, (_, i) => i + 1))('레벨 %i: 구성이 맞고 해법을 따라가면 클리어된다', (n) => {
    const { types, empties, veilRatio } = stageConfig(n);
    const s = generateStage(n);
    expect(s.branches).toHaveLength(types + (n <= 30 ? empties : s.branches.length - types));
    expect(s.branches.length - types).toBeGreaterThanOrEqual(empties);
    expect(s.branches.length - types).toBeLessThanOrEqual(n <= 30 ? empties : 2); // 31~: 여유 가지 1~2
    expect(s.basket).toEqual([null, null]);
    for (let t = 0; t < types; t++) expect(s.branches.flat().filter((b) => b === t)).toHaveLength(CAPACITY);
    expect(s.branches.flat()).toHaveLength(types * CAPACITY);
    expect(s.branches.some((b) => b.length === CAPACITY && isUniform(b))).toBe(false);
    expect(hiddenCount(s)).toBe(Math.round(types * CAPACITY * veilRatio));
    const path = solve(s);
    expect(path).not.toBeNull();
    expect(isCleared(path.reduce((cur, m) => applyMove(cur, ...m).state, s))).toBe(true);
  });
  it('어려운 레벨을 푸는 내내 힌트가 나온다 (게임의 탐색 한도 안에서)', () => {
    for (const n of [31, 40, 45, 50]) {
      let s = generateStage(n);
      for (let i = 0; !isCleared(s); i++) {
        const h = hint(s);
        expect(h, `레벨 ${n}, ${i}번째`).not.toBeNull();
        expect(i).toBeLessThan(400);
        s = applyMove(s, ...h).state;
      }
    }
  }, 60000);
});
