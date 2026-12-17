import * as Yup from 'yup';

export interface EmbedBlockConfig {
  url: string;
  height?: number;
  title?: string;
}

export const embedBlockDefaults: EmbedBlockConfig = {
  url: '',
  height: 600,
  title: '',
};

function validSource(value: unknown): value is string {
  if (typeof value !== 'string' || !/^https:\/\/[^/]/i.test(value))
    return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

export const EmbedSchema = Yup.object({
  url: Yup.string()
    .required()
    .test('https', 'Enter an HTTPS embed URL', validSource),
  height: Yup.number()
    .transform((value, original) => (original === '' ? undefined : value))
    .integer()
    .min(200)
    .max(1600)
    .default(600),
  title: Yup.string().optional(),
});

export function embedFrameProps({ url, height, title }: EmbedBlockConfig) {
  if (!validSource(url)) return null;
  const pixels = Number(height);
  return {
    src: url,
    title:
      typeof title === 'string' && title.trim()
        ? title.trim()
        : 'Embedded content',
    height:
      Number.isInteger(pixels) && pixels >= 200 && pixels <= 1600
        ? pixels
        : 600,
    sandbox: 'allow-scripts allow-same-origin allow-popups allow-forms',
    loading: 'lazy',
    referrerPolicy: 'no-referrer',
  } as const;
}
