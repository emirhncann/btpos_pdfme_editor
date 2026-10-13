import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const destination = resolve(root, 'dist-btpos');
mkdirSync(destination, { recursive: true });

const packages = [
  'packages/pdf-lib',
  'packages/common',
  'packages/converter',
  'packages/schemas',
  'packages/generator',
  'packages/ui',
];

for (const pkg of packages) {
  execSync(`npm run build -w ${pkg}`, { cwd: root, stdio: 'inherit' });
}

for (const pkg of packages) {
  execSync(`npm pack --pack-destination "${destination}"`, {
    cwd: resolve(root, pkg),
    stdio: 'inherit',
  });
}
