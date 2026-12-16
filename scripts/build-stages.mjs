// 레벨 배치를 미리 만들어 src/game/stages.generated.js 에 저장한다.
// 사용법: npm run build:stages   (stageConfig를 바꿨을 때만)
import { writeFileSync } from 'node:fs';
import { MAX_STAGE, buildStage, stageConfig } from '../src/game/generator.js';

const preset = {};
for (let n = 1; n <= MAX_STAGE; n++) {
  const t = Date.now();
  const { branches, veil, goals } = buildStage(n);
  preset[n] = { branches, veil, goals };
  const { types, sets } = stageConfig(n);
  console.log(`레벨 ${n}: 새 ${types}종 ${sets}묶음, 알 ${veil.reduce((a, b) => a + b)}개, ${Date.now() - t}ms`);
}
const lines = Object.entries(preset).map(([n, s]) => `  ${n}: ${JSON.stringify(s)},`).join('\n');
writeFileSync(
  new URL('../src/game/stages.generated.js', import.meta.url),
  `// 자동 생성 파일: npm run build:stages 로 다시 만든다. 직접 고치지 않는다.\nexport default {\n${lines}\n};\n`,
);
