import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';

async function notice(saved: string, draft: string) {
  const path =
    '../../../../apps/frontend/app/components/EditPageSettingsDialog/HandleChangeNotice';
  const { HandleChangeNotice } = await import(/* @vite-ignore */ path);
  return renderToStaticMarkup(HandleChangeNotice({ saved, draft }));
}
it('warns about old links before a rename', async () => {
  const html = await notice('studio', 'studio_new');
  expect(html).toContain('role="status"');
  expect(html).toContain('Someone else could claim it');
  expect(html).toContain('QR codes');
});
it.each([
  ['', 'studio'],
  ['studio', 'studio'],
])('stays quiet for a first or unchanged handle %s', async (saved, draft) => {
  expect(await notice(saved, draft)).not.toContain('QR codes');
});
