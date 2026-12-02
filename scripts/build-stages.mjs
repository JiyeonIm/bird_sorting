// 스테이지 배치를 미리 만들어 src/game/stages.generated.js 에 저장한다.
// 사용법: npm run build:stages [시작 [끝]]   (생략하면 전체를 다시 만든다. 오래 걸릴 수 있다)
// 배치가 부족한 스테이지는 ATTEMPTS=1500 npm run build:stages 9 12 처럼 후보를 더 오래 찾게 할 수 있다.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MAX_STAGE, VARIANTS, buildStage, serializeStage } from '../src/game/generator.js';

const file = fileURLToPath(new URL('../src/game/stages.generated.js', import.meta.url));
const from = Number(process.argv[2] ?? 1);
const to = Number(process.argv[3] ?? (process.argv[2] ? from : MAX_STAGE));

let preset = {};
try {
  preset = (await import(`${new URL('../src/game/stages.generated.js', import.meta.url)}?t=${Date.now()}`)).default;
} catch {
  /* 처음 만들 때는 없어도 된다 */
}

const relaxed = [];
const few = [];
for (let n = from; n <= to; n++) {
  const t = Date.now();
  const { states, level } = buildStage(n, process.env.ATTEMPTS ? { attempts: Number(process.env.ATTEMPTS) } : undefined);
  preset[n] = states.map(serializeStage);
  if (level > 0) relaxed.push(`${n}(규칙 ${level}단계 완화)`);
  if (states.length < VARIANTS) few.push(`${n}(${states.length}개)`);
  console.log(`stage ${String(n).padStart(2)} 완료 ${Date.now() - t}ms 배치 ${states.length}개${level > 0 ? `  ⚠ 규칙을 ${level}단계 완화했다` : ''}`);
}

const body = JSON.stringify(preset);
writeFileSync(file, `// 자동 생성 파일: npm run build:stages 로 다시 만든다. 직접 고치지 않는다.\nexport default ${body};\n`);
if (relaxed.length) console.log(`\n⚠ 완화된 스테이지: ${relaxed.join(', ')}`);
else console.log('\n모든 스테이지를 설정 그대로 만들었다.');
if (few.length) console.log(`⚠ 배치가 ${VARIANTS}개보다 적은 스테이지: ${few.join(', ')}`);
