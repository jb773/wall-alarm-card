import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const read = (path) => fs.readFileSync(path, 'utf8');
const { version, name } = JSON.parse(read('package.json'));
assert.match(version, /^\d+\.\d+\.\d+$/);
assert.equal(JSON.parse(read('package-lock.json')).version, version);
const manifest = JSON.parse(read('hacs.json'));
assert.equal(manifest.filename, name + '.js');
assert.ok(manifest.name);
const source = read('dist/' + manifest.filename);
assert.ok(source.includes("const CARD_VERSION = '" + version + "'"));
assert.ok(read('CHANGELOG.md').includes('## ' + version + '\n'));
for (const file of [
  'README.md',
  'LICENSE',
  'docs/demo.html',
  'docs/disarmed.png',
  'docs/armed_home.png',
  'docs/settings.md',
  '.github/workflows/validate.yml',
  'RELEASE.md',
])
  assert.ok(fs.statSync(file).size > 0, file);
const registry = new Map();
const context = vm.createContext({
  HTMLElement: class {},
  window: {},
  console: { info() {} },
  customElements: {
    get: (k) => registry.get(k),
    define: (k, v) => {
      assert(!registry.has(k));
      registry.set(k, v);
    },
  },
});
for (let i = 0; i < 2; i++) vm.runInContext(source, context);
assert.equal(context.window.customCards.length, 1);
assert.equal(registry.size, 2);
assert.equal(typeof registry.get(name).getConfigElement, 'function');
console.log('Package checks passed for ' + name + ' v' + version);
