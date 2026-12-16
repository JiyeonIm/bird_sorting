import { describe, expect, it } from 'vitest';
import { winRate } from './difficulty.js';
import { move, newGame } from './game.js';
import { MAX_STAGE, generateStage, stageConfig, stageGoals } from './generator.js';
import { CAPACITY, applyMove, isCleared, isDone, isHiddenAt } from './rules.js';
import { hint, solve } from './solver.js';

const hiddenCount = (s) => s.branches.reduce((n, b, i) => n + b.filter((_, k) => isHiddenAt(s, i, k)).length, 0);
const STAGES = Array.from({ length: MAX_STAGE }, (_, i) => i + 1);

describe('난이도', () => {
  it('레벨이 오를수록 새 종류, 묶음, 알이 줄지 않는다', () => {
    for (const n of STAGES.slice(1)) {
      for (const key of ['types', 'sets', 'veilRatio']) {
        expect(stageConfig(n)[key], `레벨 ${n} ${key}`).toBeGreaterThanOrEqual(stageConfig(n - 1)[key]);
      }
    }
  });
  it('첫 레벨부터 7종 8묶음에 알이 있고, 11레벨부터 참고 영상만큼, 50레벨은 12종 15묶음', () => {
    expect(stageConfig(1)).toMatchObject({ types: 7, sets: 8, veilRatio: 0.1 });
    expect(stageConfig(11)).toMatchObject({ types: 9, sets: 13 });
    expect(stageConfig(50)).toMatchObject({ types: 12, sets: 15, veilRatio: 0.35 });
  });
  it('생각 없이 두면 첫 레벨도 대부분 막히고, 11레벨부터는 거의 못 깬다', () => {
    for (const n of STAGES) expect(winRate(generateStage(n)), `레벨 ${n}`).toBeLessThanOrEqual(n <= 10 ? 0.2 : 0.05);
  }, 60000);
});

describe('레벨', () => {
  it('같은 번호는 항상 같은 판이고, 레벨마다 판이 다르다', () => {
    expect(generateStage(7)).toEqual(generateStage(7));
    expect(new Set(STAGES.map((n) => JSON.stringify(generateStage(n).branches))).size).toBe(MAX_STAGE);
  });
  it.each(STAGES)('레벨 %i: 구성이 맞고, 가지를 추가하지 않아도 해법을 따라가면 클리어된다', (n) => {
    const { types, sets, veilRatio } = stageConfig(n);
    const s = generateStage(n);
    expect(s.branches).toHaveLength(sets + 1);
    for (const b of s.branches) expect(b.length).toBeGreaterThanOrEqual(3); // 빈 가지 없이 시작한다
    expect(s.basket).toEqual([null, null]);
    expect(s.branches.flat()).toHaveLength(sets * CAPACITY);
    for (let t = 0; t < types; t++) {
      const count = s.branches.flat().filter((b) => b === t).length;
      expect(count).toBeGreaterThan(0);
      expect(count % CAPACITY).toBe(0);
    }
    expect(s.branches.some(isDone)).toBe(false);
    expect(hiddenCount(s)).toBe(Math.round(sets * CAPACITY * veilRatio));
    const path = solve(s);
    expect(path).not.toBeNull();
    const end = path.reduce((g, m) => move(g, ...m).game, newGame(s, stageGoals(n)));
    expect(end.cleared).toBe(true);
    // 모을 새 순서가 판의 묶음과 맞아서, 깨면 모든 묶음이 둥지로 떠난다
    expect(end.goals.slots).toEqual([null, null]);
    expect(end.goals.gone).toHaveLength(sets);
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
