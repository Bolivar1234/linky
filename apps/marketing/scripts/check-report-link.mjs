// Run after the marketing build. Check the rendered link without opening mail.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const output = new URL('../.next/server/app/', import.meta.url);
for (const page of ['index', 'auth/signup', 'terms', 'privacy']) {
  const html = await readFile(new URL(page + '.html', output), 'utf8');
  const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
  assert.ok(footer, page);
  const links = footer.match(/<a\b[^>]*>[^]*?<\/a>/g) ?? [];
  const reports = links.filter((link) => link.includes('Report a profile'));
  assert.equal(reports.length, 1, page);
  assert.match(
    reports[0],
    /href="mailto:hello@abtme\.nyc\?subject=Profile%20report"/
  );
  assert.match(reports[0], />hello@abtme\.nyc</);
}
