/**
 * The public root domain of this deployment (e.g. `abtme.nyc`), read from
 * NEXT_PUBLIC_ROOT_DOMAIN. Defaults to the hosted `lin.ky` when unset so
 * existing deployments keep their current behaviour.
 */
export const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'lin.ky';

const isLocal =
  ROOT_DOMAIN.startsWith('localhost') || ROOT_DOMAIN.startsWith('127.0.0.1');

/** Origin for the root domain, e.g. `https://abtme.nyc`. */
export const ROOT_URL = `${isLocal ? 'http' : 'https'}://${ROOT_DOMAIN}`;
