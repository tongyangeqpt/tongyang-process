import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
import { parse } from 'yaml';

const md = new MarkdownIt({ html: false, linkify: false });
export function readMarkdownInsights(dir, existingSlugs = []) {
  const seen = new Set(existingSlugs);
  const articles = [];
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort()) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const match = /^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/.exec(raw);
    if (!match) throw new Error(file + ': missing YAML front matter');
    const meta = parse(match[1]);
    if (!meta || typeof meta !== 'object' || Array.isArray(meta)) throw new Error(file + ': invalid metadata');
    if (meta.draft === true || meta.published === false) continue;
    const slug = file.slice(0, -3);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || seen.has(slug)) throw new Error(file + ': invalid or duplicate slug');
    const summary = meta.summary || meta.description;
    if (typeof meta.title !== 'string' || !meta.title.trim() || typeof summary !== 'string' || !summary.trim() || !match[2].trim()) throw new Error(file + ': title, summary and body required');
    if (typeof meta.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(file + ': date must be YYYY-MM-DD');
    const item = {slug, title: meta.title, summary, date: meta.date, body: md.render(match[2])};
    for (const key of ['seoTitle','seoDescription','image','inlineImage','inlineImage2']) {
      if (typeof meta[key] === 'string') item[key] = meta[key];
    }
    seen.add(slug);
    articles.push(item);
  }
  return articles;
}
