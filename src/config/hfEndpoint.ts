/**
 * Single source of truth for the Hugging Face host this build talks to.
 *
 * Default: the official host. A build may point `HF_ENDPOINT` at a
 * layout-compatible mirror (`<repo>/resolve/<revision>/<file>` must be
 * preserved); mirrors never receive the HF auth token.
 *
 * Call setHfEndpointOverride() before the stores initialize — several model
 * constants below resolve once at import time.
 */
import {HF_ENDPOINT} from '@env';

export const OFFICIAL_HF_ENDPOINT = 'https://huggingface.co';
export const MIRROR_HF_ENDPOINT = 'https://hf-mirror.com';

const DEFAULT_HF_ENDPOINT = MIRROR_HF_ENDPOINT; // fork build: default to mirror

/** Hosts allowed to receive the HF auth token. Mirrors never do. */
const TOKEN_HOSTS = new Set(['huggingface.co']);

let endpointOverride: string | null = null;

const normalize = (value: string): string => value.replace(/\/+$/, '');

/** `HF_ENDPOINT`, ignoring an empty or whitespace-only value. */
const fromEnv = (): string | undefined => {
  const value = (HF_ENDPOINT as string | undefined)?.trim();
  return value ? value : undefined;
};

/** The endpoint every model download / HF API call is built from. */
export const getHfEndpoint = (): string =>
  normalize(endpointOverride ?? fromEnv() ?? DEFAULT_HF_ENDPOINT);

export const setHfEndpointOverride = (endpoint: string | null): void => {
  endpointOverride = endpoint ? normalize(endpoint) : null;
};

/** `<endpoint>/<repo>/resolve/main` — the app's only download base. */
export const hfRepoResolveBase = (repo: string): string =>
  `${getHfEndpoint()}/${repo}/resolve/main`;

/** `<endpoint>/<repo>/resolve/<revision>/<filename>`. */
export const hfResolveUrl = (
  repo: string,
  filename: string,
  revision: string = 'main',
): string => `${getHfEndpoint()}/${repo}/resolve/${revision}/${filename}`;

/**
 * True when `url` points at the configured endpoint or at the official host.
 * The download path guard uses this; the real boundary stays
 * isSafePathSegment on the repo/filename parts, not the host name.
 */
export const isHfEndpointUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    if (TOKEN_HOSTS.has(parsed.hostname)) {
      return true;
    }
    return parsed.origin === new URL(getHfEndpoint()).origin;
  } catch {
    return false;
  }
};

/** Only the official host may ever receive the HF token. */
export const isHfTokenHost = (url: string): boolean => {
  try {
    return TOKEN_HOSTS.has(new URL(url).hostname);
  } catch {
    return false;
  }
};
