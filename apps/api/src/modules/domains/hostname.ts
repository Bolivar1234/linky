const BLOCKED_SUFFIXES = [
  '.vercel.app',
  '.vercel.dev',
  '.workers.dev',
  '.pages.dev',
  '.abtme.nyc',
];

export type HostnameResult =
  | { ok: true; hostname: string }
  | { ok: false; reason: string };

/** Normalise user input to an ASCII hostname, or say why it can't be used. */
export function normaliseHostname(
  input: string,
  rootDomain?: string
): HostnameResult {
  let h = input.trim().toLowerCase();
  h = h.replace(/^https?:\/\//, '').replace(/\/+$/, '');
  h = h.replace(/\.$/, '');
  if (!h || /[\s/?#@:]/.test(h)) {
    return { ok: false, reason: 'Enter a domain like links.example.com.' };
  }
  try {
    h = new URL(`https://${h}`).hostname;
  } catch {
    return { ok: false, reason: 'Enter a domain like links.example.com.' };
  }
  const labels = h.split('.');
  if (
    h.length > 253 ||
    labels.length < 2 ||
    labels.some((l) => l.length === 0 || l.length > 63) ||
    !/^[a-z0-9.-]+$/.test(h) ||
    labels.some((l) => l.startsWith('-') || l.endsWith('-'))
  ) {
    return { ok: false, reason: "That doesn't look like a valid domain." };
  }
  if (/^\d+(\.\d+){3}$/.test(h) || h === 'localhost') {
    return { ok: false, reason: 'Use a domain name, not an IP address.' };
  }
  const root = rootDomain?.toLowerCase().split(':')[0];
  if (
    (root && (h === root || h.endsWith(`.${root}`))) ||
    BLOCKED_SUFFIXES.some((s) => h.endsWith(s))
  ) {
    return { ok: false, reason: "You can't use this domain." };
  }
  return { ok: true, hostname: h };
}
