import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { buildSocialImages, selectSocialImage } from './social-images.mjs';

test('each cover gets a shareable JPEG; missing covers use the site fallback', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'tongyang-social-'));
  const base = 'https://tongyangprocess.com';
  try {
    await fs.mkdir(path.join(dir, 'media'));
    await sharp({ create: { width: 800, height: 1200, channels: 3, background: 'red' } }).png().toFile(path.join(dir, 'media', 'product.png'));
    await sharp({ create: { width: 1400, height: 700, channels: 3, background: 'blue' } }).jpeg().toFile(path.join(dir, 'media', 'article.jpg'));
    const urls = await buildSocialImages(['/media/product.png','/media/article.jpg','/media/missing.jpg','https://example.com/cover.jpg','javascript:alert(1)'], dir, base);
    const product = selectSocialImage('/media/product.png', '/media/article.jpg', urls, base);
    const article = selectSocialImage('/media/article.jpg', '/media/product.png', urls, base);
    assert.notEqual(product, article);
    for (const url of [product, article]) {
      assert.match(url, /^https:\/\/tongyangprocess\.com\/media\/social\/.+\.jpg$/);
      const output = path.join(dir, new URL(url).pathname);
      const {format,width,height} = await sharp(output).metadata();
      assert.equal(format, 'jpeg');
      assert.equal(width, 1200);
      assert.equal(height, 627);
      assert.ok((await fs.stat(output)).size < 5 * 1024 * 1024);
    }
    assert.equal(selectSocialImage('/media/missing.jpg', '/media/article.jpg', urls, base), article);
    assert.equal(selectSocialImage('https://example.com/cover.jpg', '/media/article.jpg', urls, base), 'https://example.com/cover.jpg');
    assert.equal(selectSocialImage('javascript:alert(1)', '/media/article.jpg', urls, base), article);
    assert.equal(selectSocialImage('', '', new Map(), base), base + '/assets/tongyang-favicon-white.png');
    assert.equal((await sharp(path.join(dir,'media','product.png')).metadata()).height,1200);
  } finally {
    await fs.rm(dir, {recursive:true,force:true});
  }
});
