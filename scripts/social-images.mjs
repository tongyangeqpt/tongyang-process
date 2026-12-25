import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 627;
const BACKGROUND = '#102838';

function parseSource(source, base) {
  if (typeof source !== 'string' || !source.trim()) return null;
  const value = source.trim();
  if (!(value.startsWith('/') && !value.startsWith('//')) && !/^https:\/\//i.test(value)) return null;
  try {
    const url = new URL(value, base);
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

// Create sharing-only JPEGs in the generated site, retaining the complete photograph.
// Do not fetch remote images or modify any CMS original.
export async function buildSocialImages(sources, outputDir, base) {
  const images = new Map();
  const origin = new URL(base).origin;
  const output = path.resolve(outputDir);
  const target = path.join(output, 'media', 'social');
  await fs.mkdir(target, { recursive: true });
  for (const source of new Set(sources.filter(Boolean))) {
    const url = parseSource(source, base);
    if (!url) continue;
    if (url.origin !== origin) {
      images.set(source, url.href);
      continue;
    }
    try {
      const inputFile = path.resolve(output, '.' + decodeURIComponent(url.pathname));
      const relative = path.relative(output, inputFile);
      if (!relative || relative.startsWith('..' + path.sep) || relative === '..' || path.isAbsolute(relative)) continue;
      const input = await fs.readFile(inputFile);
      const hash = crypto.createHash('sha256').update('social-jpeg-v1').update(input).digest('hex').slice(0, 16);
      const name = path.basename(inputFile, path.extname(inputFile)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 72) || 'tongyang';
      const filename = name + '.' + hash + '.jpg';
      const destination = path.join(target, filename);
      await sharp(input)
        .rotate()
        .resize(WIDTH, HEIGHT, { fit: 'contain', position: 'centre', background: BACKGROUND })
        .flatten({ background: BACKGROUND })
        .jpeg({ quality: 86, mozjpeg: true })
        .toFile(destination);
      images.set(source, new URL('/media/social/' + filename, base).href);
    } catch (err) {
      console.warn('Social preview image skipped:', source, err.message);
    }
  }
  console.log('Social preview images:', images.size);
  return images;
}

export function selectSocialImage(source, fallback, images, base) {
  return images.get(source) || images.get(fallback) || new URL('/assets/tongyang-favicon-white.png', base).href;
}
