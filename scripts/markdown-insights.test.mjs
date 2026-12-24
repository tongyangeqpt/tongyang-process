import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {readMarkdownInsights} from './markdown-insights.mjs';
test('Markdown articles, draft exclusion, duplicate protection', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ty-md-'));
  try {
    const header = '---\ntitle: Test article\ndate: 2026-12-24\nsummary: Test summary\n---\n';
    fs.writeFileSync(path.join(dir,'test-article.md'), header + '## Heading\n\n[Equipment](/equipment/)\n\n![Photo](/media/test.jpg)\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n<script>alert(1)</script>');
    fs.writeFileSync(path.join(dir,'draft.md'), '---\ndraft: true\n---\nDraft');
    const articles = readMarkdownInsights(dir);
    assert.equal(articles.length, 1);
    assert.equal(articles[0].slug, 'test-article');
    for (const expected of ['<h2>Heading</h2>', 'href="/equipment/"', 'src="/media/test.jpg"', '<table>', '&lt;script&gt;']) assert.ok(articles[0].body.includes(expected));
    assert.throws(() => readMarkdownInsights(dir,['test-article']), /duplicate slug/);
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
