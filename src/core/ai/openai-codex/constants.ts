export const OPENAI_CODEX_BACKEND_BASE_URL = 'https://chatgpt.com/backend-api';
export const OPENAI_CODEX_MODELS_ENDPOINT = `${OPENAI_CODEX_BACKEND_BASE_URL}/codex/models`;
export const OPENAI_CODEX_RESPONSES_ENDPOINT = `${OPENAI_CODEX_BACKEND_BASE_URL}/codex/responses`;

export const OPENAI_CODEX_AUTHORIZATION_ENDPOINT = 'https://auth.openai.com/oauth/authorize';
export const OPENAI_CODEX_TOKEN_ENDPOINT = 'https://auth.openai.com/oauth/token';
export const OPENAI_CODEX_CLIENT_ID = 'app_EMoamEEZ73f0CkXaXp7hrann';
export const OPENAI_CODEX_DEFAULT_ORIGINATOR = 'codex_cli_rs';
export const OPENAI_CODEX_DEFAULT_SCOPES = ['openid', 'profile', 'email', 'offline_access'];
export const OPENAI_CODEX_REGISTERED_CALLBACK_PORT = 1455;
export const OPENAI_CODEX_REGISTERED_REDIRECT_PATH = '/auth/callback';
export const OPENAI_CODEX_CLIENT_VERSION = '0.139.0';

export const OPENAI_CODEX_AUTH_EXTRA_PARAMS = {
  id_token_add_organizations: 'true',
  codex_cli_simplified_flow: 'true',
  originator: OPENAI_CODEX_DEFAULT_ORIGINATOR,
};
