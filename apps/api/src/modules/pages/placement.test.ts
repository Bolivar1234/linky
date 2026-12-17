import { sampleFields, hasCreatorContent } from '../blocks/placement';
import { createApp } from '@/app';
import { testEnv } from '@/test/env';
import {
  cleanupTestData,
  createTestOrganization,
  createTestPage,
  createTestUser,
  createTestBlock,
} from '@/test/fixtures';
import { blocks, type Blocks } from '@trylinky/blocks';
import { randomUUID } from 'node:crypto';
import { it, expect, vi, afterAll, beforeAll } from 'vitest';

vi.mock('@/lib/posthog', () => ({ createPosthogClient: () => null }));
vi.mock('@/lib/revalidate', () => ({
  revalidatePageCache: vi.fn(async () => undefined),
  pageIdCacheTag: (id: string) => id,
  blockCacheTag: (id: string) => id,
}));

const suffix = randomUUID().slice(0, 8);
let userId: string, organizationId: string, pageId: string, pageSlug: string;
const app = createApp();
beforeAll(async () => {
  userId = (await createTestUser('placement-' + suffix)).id;
  organizationId = (
    await createTestOrganization({
      ownerId: userId,
      suffix: 'placement-' + suffix,
    })
  ).id;
  const page = await createTestPage({
    organizationId,
    suffix: 'placement-' + suffix,
  });
  pageId = page.id;
  pageSlug = page.slug;
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await cleanupTestData({
    pageIds: [pageId],
    organizationIds: [organizationId],
    userIds: [userId],
  });
});
async function request(path: string, body?: object, owner = true) {
  const res = await app.request(
    path,
    body
      ? {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
    testEnv(
      owner
        ? { user: { id: userId }, activeOrganizationId: organizationId }
        : undefined
    )
  );
  expect(res.status).toBe(200);
  return res.json() as Promise<Record<string, any>>;
}
const save = (sm: string[], xxs = sm) => {
  const entry = (i: string) => ({ i, x: 0, y: 0, w: 12, h: 6 });
  return request('/pages/' + pageId + '/layout', {
    newLayout: { sm: sm.map(entry), xxs: xxs.map(entry) },
  });
};
it('isolates a late insert across unrelated moves, retries and visitor reloads', async () => {
  const prior = await createTestBlock({
    pageId,
    type: 'content',
    data: { content: 'Existing' },
  });
  const late = randomUUID(),
    retry = randomUUID();
  const add = (id: string) =>
    request('/blocks/add', { block: { id, type: 'content' }, pageSlug });
  const list = '/pages/' + pageId + '/blocks';
  const repeated = await save([prior.id, prior.id], [prior.id]);
  expect(repeated.sm).toEqual(repeated.xxs);
  expect(repeated.sm).toHaveLength(1);
  // The editor already checked for the failed request before it committed.
  expect(JSON.stringify(await request(list))).not.toContain(late);
  await add(late);
  expect(JSON.stringify(await request(list))).toContain(late);
  for (const layout of [
    await save([prior.id]),
    await save([prior.id, late], [prior.id]),
  ]) {
    expect(layout.sm.map((b: { i: string }) => b.i)).toEqual([prior.id]);
    expect(layout.xxs).toEqual(layout.sm);
  }
  await add(retry);
  await request('/blocks/' + retry + '/update-data', {
    newData: { content: 'Creator copy' },
  });
  await save([prior.id, retry], [retry, prior.id]);
  await save([prior.id]);
  vi.stubEnv('INTERNAL_API_KEY', 'placement-test');
  for (let n = 0; n < 2; n++) {
    const visitor = await request(list, undefined, false);
    expect(visitor.currentUserIsOwner).toBe(false);
    expect(visitor.blocks.map((b: { id: string }) => b.id).sort()).toEqual(
      [prior.id, retry].sort()
    );
    const layout = await request(
      '/pages/' + pageId + '/layout',
      undefined,
      false
    );
    for (const items of [layout.sm, layout.xxs])
      expect(items.map((b: { i: string }) => b.i)).toEqual([prior.id, retry]);
    const load = await app.request(
      '/pages/' + pageId + '/internal/load',
      { headers: { 'x-api-key': 'placement-test' } },
      testEnv()
    );
    expect(load.status).toBe(200);
    const html = await load.text();
    expect(html).not.toContain(late);
    expect(html).toContain('Creator copy');
    expect(html).toContain('Existing');
  }
});

it('keeps template content in the editor until a real edit, even after explicit placement', async () => {
  const id = randomUUID();
  const response = await request('/blocks/add', {
    block: { id, type: 'content' },
    pageSlug,
  });
  await save([id]);
  vi.stubEnv('INTERNAL_API_KEY', 'placement-test');
  async function load(editor: boolean) {
    const res = await app.request(
      '/pages/' + pageId + '/internal/load' + (editor ? '?editor=1' : ''),
      { headers: { 'x-api-key': 'placement-test' } },
      testEnv()
    );
    expect(res.status).toBe(200);
    return res.text();
  }
  expect(await load(true)).toContain(id);
  expect(await load(false)).not.toContain(id);
  const update = '/blocks/' + id + '/update-data';
  await request(update, { newData: response.data.block.data });
  expect(await load(false)).not.toContain(id);
  await request(update, {
    newData: { ...response.data.block.data, title: 'An edited title' },
  });
  expect(await load(false)).not.toContain(id);
  expect(
    JSON.stringify(
      await request('/pages/' + pageId + '/blocks', undefined, false)
    )
  ).not.toContain(id);
  await request(update, { newData: { content: 'My own words' } });
  expect(await load(false)).toContain('My own words');
});

it.each([...sampleFields.keys()])(
  'keeps untouched %s defaults private',
  (type) => {
    const defaults = blocks[type as Blocks].defaults;
    expect(hasCreatorContent(type, structuredClone(defaults), defaults)).toBe(
      false
    );
  }
);
