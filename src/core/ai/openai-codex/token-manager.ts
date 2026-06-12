import { AIConfigError } from '../errors.ts';
import { refreshOpenAICodexToken } from './oauth.ts';
import {
  defaultTokenStore,
  redactTokenLike,
  type OpenAICodexTokenRecord,
  type TokenStore,
} from './token-store.ts';
import { OPENAI_CODEX_CLIENT_ID, OPENAI_CODEX_TOKEN_ENDPOINT } from './constants.ts';

export const DEFAULT_TOKEN_REFRESH_SKEW_MS = 5 * 60 * 1000;

type FetchLike = (url: string | URL, init?: RequestInit) => Promise<Response>;

export interface OpenAICodexTokenManagerOptions {
  tokenStore?: TokenStore;
  tokenEndpoint?: string;
  clientId?: string;
  refreshSkewMs?: number;
  now?: () => Date;
  fetch?: FetchLike;
}

export class OpenAICodexTokenManager {
  private refreshInFlight: Promise<OpenAICodexTokenRecord> | null = null;
  private readonly tokenStore: TokenStore;
  private readonly tokenEndpoint: string;
  private readonly clientId: string;
  private readonly refreshSkewMs: number;
  private readonly now: () => Date;
  private readonly fetchImpl?: FetchLike;

  constructor(opts: OpenAICodexTokenManagerOptions = {}) {
    this.tokenStore = opts.tokenStore ?? defaultTokenStore();
    this.tokenEndpoint = opts.tokenEndpoint ?? OPENAI_CODEX_TOKEN_ENDPOINT;
    this.clientId = opts.clientId ?? OPENAI_CODEX_CLIENT_ID;
    this.refreshSkewMs = opts.refreshSkewMs ?? DEFAULT_TOKEN_REFRESH_SKEW_MS;
    this.now = opts.now ?? (() => new Date());
    this.fetchImpl = opts.fetch;
  }

  async getValidToken(opts: { forceRefresh?: boolean } = {}): Promise<OpenAICodexTokenRecord> {
    let token: OpenAICodexTokenRecord | null;
    try {
      token = await this.tokenStore.get();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new AIConfigError(
        `OpenAI Codex OAuth token store is unreadable: ${redactTokenLike(msg)}`,
        'Repair token file permissions or run `gbrain providers login openai-codex --token-store file`.',
      );
    }

    if (!token?.access_token) {
      throw new AIConfigError(
        'OpenAI Codex chat requires ChatGPT OAuth login.',
        'Run `gbrain providers login openai-codex --token-store file`, then `gbrain providers refresh openai-codex`.',
      );
    }

    if (!opts.forceRefresh && isTokenFresh(token, this.refreshSkewMs, this.now())) {
      return token;
    }
    return this.refreshToken(token);
  }

  private async refreshToken(token: OpenAICodexTokenRecord): Promise<OpenAICodexTokenRecord> {
    if (!token.refresh_token) {
      throw new AIConfigError(
        'OpenAI Codex OAuth token cannot be refreshed because no refresh token is stored.',
        'Run `gbrain providers login openai-codex --token-store file` again.',
      );
    }

    if (!this.refreshInFlight) {
      this.refreshInFlight = refreshOpenAICodexToken({
        tokenEndpoint: this.tokenEndpoint,
        clientId: this.clientId,
        refreshToken: token.refresh_token,
        now: this.now,
        fetch: this.fetchImpl,
      })
        .then(async refreshed => {
          await this.tokenStore.set(refreshed);
          return refreshed;
        })
        .catch(err => {
          const msg = err instanceof Error ? err.message : String(err);
          throw new AIConfigError(
            `OpenAI Codex OAuth token refresh failed: ${redactTokenLike(msg)}`,
            'Run `gbrain providers login openai-codex --token-store file` again.',
          );
        })
        .finally(() => {
          this.refreshInFlight = null;
        });
    }

    return this.refreshInFlight;
  }
}

export function isTokenFresh(
  token: OpenAICodexTokenRecord,
  refreshSkewMs = DEFAULT_TOKEN_REFRESH_SKEW_MS,
  now = new Date(),
): boolean {
  const expiresAtMs = Date.parse(token.expires_at);
  return Number.isFinite(expiresAtMs) && expiresAtMs - now.getTime() > refreshSkewMs;
}

export function getValidOpenAICodexToken(
  opts: OpenAICodexTokenManagerOptions & { forceRefresh?: boolean } = {},
): Promise<OpenAICodexTokenRecord> {
  const { forceRefresh, ...managerOpts } = opts;
  const hasCustomManagerOpts = Object.keys(managerOpts).length > 0;
  const manager = hasCustomManagerOpts
    ? new OpenAICodexTokenManager(managerOpts)
    : defaultOpenAICodexTokenManager();
  return manager.getValidToken({ forceRefresh });
}

let _defaultManager: OpenAICodexTokenManager | null = null;

export function defaultOpenAICodexTokenManager(): OpenAICodexTokenManager {
  if (!_defaultManager) _defaultManager = new OpenAICodexTokenManager();
  return _defaultManager;
}
