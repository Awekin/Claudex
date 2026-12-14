import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const readJson = file => JSON.parse(readFileSync(join(root, file), 'utf8'));
const marketplace = readJson('.claude-plugin/marketplace.json');

function frontmatter(file) {
  const text = readFileSync(join(root, file), 'utf8');
  const block = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(block, `${file} has frontmatter`);
  return Object.fromEntries(block[1].split('\n').map(line => line.match(/^(\w[\w-]*):\s*(.*)$/)).filter(Boolean).map(m => [m[1], m[2]]));
}

test('marketplace lists every plugin folder, with matching names and versions', () => {
  const folders = readdirSync(join(root, 'plugins')).sort();
  assert.deepEqual(marketplace.plugins.map(p => p.source.replace('./plugins/', '')).sort(), folders);
  for (const entry of marketplace.plugins) {
    const manifest = readJson(join(entry.source, '.claude-plugin/plugin.json'));
    assert.equal(manifest.name, entry.name);
    assert.equal(manifest.version, entry.version, `${entry.name} version`);
  }
});

test('concilium skill and command are well formed', () => {
  const skill = frontmatter('plugins/concilium/skills/concilium/SKILL.md');
  assert.equal(skill.name, 'concilium');
  assert.match(skill.description, /собери консилиум/);
  const command = frontmatter('plugins/concilium/commands/convene.md');
  assert.match(command['allowed-tools'], /\bAgent\b/);
  assert.match(command['allowed-tools'], /\bSkill\b/);
});

test('every subagent the concilium calls exists in its plugin', () => {
  const text = readFileSync(join(root, 'plugins/concilium/skills/concilium/SKILL.md'), 'utf8');
  const agents = new Set([...text.matchAll(/subagent_type: "([\w-]+):([\w-]+)"/g)].map(m => `${m[1]}:${m[2]}`));
  assert.ok(agents.size >= 2);
  for (const agent of agents) {
    const [plugin, name] = agent.split(':');
    const file = join(root, 'plugins', plugin, 'agents', `${name}.md`);
    assert.ok(existsSync(file), `${agent} → ${file}`);
    assert.equal(frontmatter(`plugins/${plugin}/agents/${name}.md`).name, name);
  }
});
