import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// 빌드가 끝나면 dist의 파일 목록을 서비스 워커(sw.js)에 채워 넣는다. 그래서 한 번 열면 오프라인에서도 실행된다.
function offline() {
  let dist;
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) { dist = resolve(config.root, config.build.outDir); },
    closeBundle() {
      const files = readdirSync(dist, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => relative(dist, join(f.parentPath, f.name)).split(sep).join('/'))
        .sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(dist, f)));
      const sw = join(dist, 'sw.js');
      writeFileSync(sw, readFileSync(sw, 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('[/* FILES */]', JSON.stringify(['./', ...files])));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), offline()],
  test: { environment: 'node' },
});
