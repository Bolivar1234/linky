import { EmbedSchema, embedFrameProps } from './config';
import { expect, it } from 'vitest';

const url = 'https://example.org/wall';
it.each([
  'javascript:alert(1)',
  'data:text/html,hi',
  'http://example.org',
  '<iframe>',
  'https://',
])('rejects %s on save and render', (value) => {
  expect(EmbedSchema.isValidSync({ url: value })).toBe(false);
  expect(embedFrameProps({ url: value })).toBeNull();
});
it('defaults to a sandboxed lazy frame', () => {
  expect(EmbedSchema.validateSync({ url }).height).toBe(600);
  expect(embedFrameProps({ url })).toEqual({
    src: url,
    height: 600,
    title: 'Embedded content',
    sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms',
    loading: 'lazy',
    referrerPolicy: 'no-referrer',
  });
});
it.each([199, 1601, 200.5])('rejects invalid height %s', (height) => {
  expect(EmbedSchema.isValidSync({ url, height })).toBe(false);
  expect(embedFrameProps({ url, height })?.height).toBe(600);
});
it.each([200, 1600])('renders height %s', (height) => {
  expect(EmbedSchema.isValidSync({ url, height })).toBe(true);
  expect(embedFrameProps({ url, height, title: 'Wall' })).toMatchObject({
    height,
    title: 'Wall',
  });
});
