import { execSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
execSync('tsc', { stdio: 'inherit' });
execSync('tsc --project tsconfig.cjs.json', { stdio: 'inherit' });

// Overrides "type": "module" in the root package.json.
writeFileSync('dist/cjs/package.json', '{ "type": "commonjs" }\n');
