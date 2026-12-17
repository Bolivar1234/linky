// Run after the marketing build. Check generated HTML including social metadata.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const output = new URL('../.next/server/app/', import.meta.url);
for (const name of ['index', 'auth/signup', 'tino']) {
  const html = await readFile(new URL(name + '.html', output), 'utf8');
  assert.doesNotMatch(
    html,
    /tinodoesnyc|giveaway|free months?|1,000,000 followers/i,
    name
  );
  if (name === 'tino') {
    assert.match(html, /<meta name="robots" content="[^"]*noindex/);
    assert.match(
      html,
      /<meta property="og:title" content="Promotion unavailable"/
    );
    assert.match(html, /href="\/signup"[^>]*>Create your page<\/a>/);
  }
}
