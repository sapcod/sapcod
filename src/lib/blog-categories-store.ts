import fs from 'fs';
import path from 'path';
import { BLOG_CATEGORIES } from '@/lib/blog-utils';

const BLOG_CATEGORIES_FILE = path.join(process.cwd(), 'data', 'blog-categories.json');

export function readBlogCategories(): string[] {
  const defaults = [...BLOG_CATEGORIES] as string[];
  try {
    if (fs.existsSync(BLOG_CATEGORIES_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(BLOG_CATEGORIES_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        return Array.from(new Set([...defaults, ...parsed.map((c) => String(c).trim()).filter(Boolean)]));
      }
    }
  } catch {
    // ignore
  }
  return defaults;
}

export function writeBlogCategories(list: string[]): void {
  const dir = path.dirname(BLOG_CATEGORIES_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(BLOG_CATEGORIES_FILE, JSON.stringify(list, null, 2), 'utf8');
}
