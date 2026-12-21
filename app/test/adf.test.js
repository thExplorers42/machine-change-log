import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromMarkdown } from '../src/adf.js';

// The note Machine Change Reviewer drafted for a safety record on the demo site (2026-12-21), shortened.
const ROVO_NOTE = `**What changed**
* Safety checksum: 4170629268 → 2748684593
* Emergency stop input (channel A): Configurable input 0 → Not assigned
**Why it matters**
The safety inputs for Emergency stop are no longer assigned.
Devices wired to them no longer act on the robot.
**Questions to ask**
1. Why were the inputs unassigned?
2. Has the risk assessment been updated?

---
File: \`default.installation\` (pair free_default → wrs2020.10)`;

test('a Rovo review note keeps its labels, lists and line breaks in ADF', () => {
  const blocks = fromMarkdown(ROVO_NOTE);
  assert.deepEqual(blocks.map((b) => b.type),
    ['paragraph', 'bulletList', 'paragraph', 'paragraph', 'paragraph', 'orderedList', 'rule', 'paragraph']);
  assert.deepEqual(blocks[0].content, [{ type: 'text', text: 'What changed', marks: [{ type: 'strong' }] }]);
  assert.equal(blocks[1].content.length, 2);
  assert.equal(blocks[1].content[0].content[0].content[0].text, 'Safety checksum: 4170629268 → 2748684593');
  // Labels stand alone; the two lines under "Why it matters" stay one paragraph, kept apart by a hard break.
  assert.equal(blocks[2].content[0].text, 'Why it matters');
  assert.deepEqual(blocks[3].content.map((n) => n.type), ['text', 'hardBreak', 'text']);
  assert.equal(blocks[4].content[0].text, 'Questions to ask');
  assert.deepEqual(blocks[5].attrs, { order: 1 });
  assert.equal(blocks[5].content[1].content[0].content[0].text, 'Has the risk assessment been updated?');
  // Inline code is marked; underscores and arrows are left as typed.
  const last = blocks[7].content;
  assert.deepEqual(last[1], { type: 'text', text: 'default.installation', marks: [{ type: 'code' }] });
  assert.equal(last[2].text, ' (pair free_default → wrs2020.10)');
});

test('plain text and headings convert without empty text nodes', () => {
  const blocks = fromMarkdown('## Summary\n\nLooks fine.\r\n\r\nNo ** stray marks');
  assert.deepEqual(blocks.map((b) => b.type), ['heading', 'paragraph', 'paragraph']);
  assert.equal(blocks[0].attrs.level, 4);
  assert.equal(blocks[2].content[0].text, 'No ** stray marks');
  const texts = JSON.stringify(blocks).match(/"text":""/g);
  assert.equal(texts, null);
});
