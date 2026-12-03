const Anthropic = require('@anthropic-ai/sdk');
const { oidcFederationProvider } = require('@anthropic-ai/sdk/lib/credentials/oidc-federation');
const path = require('node:path');

// Local runs load the repository's .env; existing shell/Actions variables win.
try {
  process.loadEnvFile(path.join(__dirname, '..', '.env'));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const GITHUB_OIDC_AUDIENCE = 'https://api.anthropic.com';

// GitHub Actions identity tokens expire after about five minutes and carry a
// single-use `jti`, so a token written to a file once cannot back a refresh
// later in a long job. Ask the runner for a fresh one on every exchange.
async function githubIdentityToken() {
  const url = new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set('audience', GITHUB_OIDC_AUDIENCE);
  const response = await globalThis.fetch(url, {
    headers: { Authorization: `Bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}` },
  });
  if (!response.ok) {
    throw new Error(`GitHub OIDC token request failed with status ${response.status}; does the job have "id-token: write"?`);
  }
  const { value } = await response.json();
  if (!value) throw new Error('GitHub OIDC token response contained no token');
  return value;
}

function clientOptions() {
  const options = { maxRetries: 0 };
  const workspaceId = process.env.ANTHROPIC_WORKSPACE_ID || undefined;

  // In GitHub Actions, authenticate with Workload Identity Federation.
  if (process.env.ANTHROPIC_FEDERATION_RULE_ID) {
    if (!process.env.ANTHROPIC_ORGANIZATION_ID) throw new Error('ANTHROPIC_ORGANIZATION_ID is not set');
    if (!process.env.ACTIONS_ID_TOKEN_REQUEST_URL) {
      throw new Error('ANTHROPIC_FEDERATION_RULE_ID is set but no GitHub OIDC token is available; grant the job "id-token: write"');
    }
    options.credentials = oidcFederationProvider({
      identityTokenProvider: githubIdentityToken,
      federationRuleId: process.env.ANTHROPIC_FEDERATION_RULE_ID,
      organizationId: process.env.ANTHROPIC_ORGANIZATION_ID,
      serviceAccountId: process.env.ANTHROPIC_SERVICE_ACCOUNT_ID || undefined,
      // Federation tokens are scoped to one workspace at exchange time; they
      // do not accept the per-request anthropic-workspace-id header.
      workspaceId,
      baseURL: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com',
      fetch: (...args) => globalThis.fetch(...args),
    });
    return options;
  }

  // Locally, the SDK resolves ANTHROPIC_API_KEY (shell or .env) or an
  // `ant auth login` profile on its own. Only an API key takes this header.
  if (process.env.ANTHROPIC_API_KEY && workspaceId) {
    options.defaultHeaders = { 'anthropic-workspace-id': workspaceId };
  }
  return options;
}

// Keep retries in the calling pipelines rather than multiplying SDK retries.
// One client per process, so a federated token is exchanged once and reused.
let client;
async function generateText(params, options) {
  client ||= new Anthropic(clientOptions());
  const message = await client.messages.create(params, options);
  return extractText(message);
}

function extractText(message) {
  // Preserve the pipelines' existing refusal behavior: omit a refused
  // discussion, drop a refused submission, and reject refused JSON on parse.
  if (message.stop_reason === 'refusal') return 'SKIP_STORY';
  // Never publish truncated prose or parse an incomplete/refused JSON result.
  if (message.stop_reason !== 'end_turn') {
    throw new Error(`Claude response did not complete: ${message.stop_reason}`);
  }
  const text = message.content.filter(block => block.type === 'text').map(block => block.text).join('');
  return text;
}

module.exports = { generateText, extractText };
