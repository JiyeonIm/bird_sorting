import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BIRD_STATES, resolveArt } from './assets.js';
import { SPECIES } from './components/species.js';

describe('그림 파일 고르기', () => {
  const art = resolveArt({
    './assets/birds/bird_01_idle.svg': 'svg1',
    './assets/birds/bird_01_idle.png': 'png1',
    './assets/birds/bird_01_done.svg': 'done1',
    './assets/birds/bird_02_idle.svg': 'svg2',
    './assets/birds/bird_02_fly.PNG': 'fly2',
  });
  it('같은 이름이면 PNG가 SVG보다 우선한다', () => expect(art('bird_01', 'idle')).toBe('png1'));
  it('새 기본 그림만 PNG로 넣으면, 남은 임시 SVG 대신 새 그림을 모든 상태에 쓴다', () => {
    expect(art('bird_01', 'done')).toBe('png1');
    expect(art('bird_01', 'fly')).toBe('png1');
  });
  it('상태 그림이 있으면 그것을, 없으면 기본 그림을 쓴다', () => {
    expect(art('bird_02', 'fly')).toBe('fly2');
    expect(art('bird_02', 'selected')).toBe('svg2');
  });
});

describe('임시 그림', () => {
  const dir = new URL('./assets/birds/', import.meta.url);
  it('새 12종의 이름과 소개가 있고, 종류마다 상태별 그림이 있다', () => {
    expect(SPECIES).toHaveLength(12);
    expect(new Set(SPECIES.map((s) => s.id)).size).toBe(12);
    const names = new Set(readdirSync(dir).map((f) => f.replace(/\.\w+$/, '')));
    SPECIES.forEach((s, i) => {
      expect(s.name && s.intro).toBeTruthy();
      for (const state of BIRD_STATES) expect(names).toContain(`bird_${String(i + 1).padStart(2, '0')}_${state}`);
    });
  });
  it('SVG 안의 참조(#id)가 모두 파일 안에 있다', () => {
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.svg'))) {
      const svg = readFileSync(new URL(f, dir), 'utf8');
      for (const [, id] of svg.matchAll(/href="#([^"]+)"/g)) expect(svg, f).toContain(`id="${id}"`);
    }
  });
});
