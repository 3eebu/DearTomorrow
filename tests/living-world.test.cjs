const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('every living-world asset has a unique, bounded registration and a path to the room', () => {
  const file = path.join(__dirname, '../docs/living-world/asset-manifest.tsv');
  const [, ...lines] = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const nodes = new Map();
  for (const line of lines) {
    const [id, parent, box, profile, reveal, variants] = line.split('\t');
    assert.ok(id && parent && profile && reveal && variants, line);
    assert.ok(!nodes.has(id), 'Repeated object ' + id);
    const rect = box.split(' ').map(Number);
    const [x, y, w, h] = rect;
    assert.equal(rect.length, 4);
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= 1670 && y+h <= 941, id);
    nodes.set(id, parent);
  }
  assert.equal(nodes.get('room'), '-');
  for (const id of nodes.keys()) {
    let ancestor = id;
    const visited = new Set();
    while (ancestor !== 'room') {
      assert.ok(nodes.has(ancestor), 'Missing parent for ' + id);
      assert.ok(!visited.has(ancestor), 'Cycle in ' + id);
      visited.add(ancestor);
      ancestor = nodes.get(ancestor);
    }
  }
  assert.equal(nodes.get('desk-bouquet'), 'desk-vase');
  assert.notEqual(nodes.get('tabby'), nodes.get('ginger'));
  assert.equal(nodes.get('study-note'), 'drawer-top');
});
