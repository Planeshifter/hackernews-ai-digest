const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { generateText, extractText } = require('./claude.js');

test('extracts final text without publishing thinking or redacted blocks', () => {
  assert.equal(extractText({ stop_reason: 'end_turn', content: [
    { type: 'thinking', thinking: 'private reasoning' },
    { type: 'text', text: 'Summary ' },
    { type: 'redacted_thinking', data: 'opaque' },
    { type: 'text', text: 'body.' },
  ] }), 'Summary body.');
});

test('preserves refusal and empty-output fallback behavior', () => {
  assert.equal(extractText({ stop_reason: 'refusal', content: [] }), 'SKIP_STORY');
  assert.equal(extractText({ stop_reason: 'end_turn', content: [] }), '');
});

test('rejects truncated or unexpected completions', () => {
  for (const stop_reason of ['max_tokens', 'tool_use', 'pause_turn']) {
    assert.throws(() => extractText({ stop_reason, content: [{ type: 'text', text: 'partial' }] }), /did not complete/);
  }
});

test('SDK sends Anthropic authentication and native Messages requests without nested retries', async t => {
  const originalKey = process.env.ANTHROPIC_API_KEY;
  const originalBase = process.env.ANTHROPIC_BASE_URL;
  const originalWorkspace = process.env.ANTHROPIC_WORKSPACE_ID;
  const originalFetch = globalThis.fetch;
  process.env.ANTHROPIC_API_KEY = 'test-key-only';
  process.env.ANTHROPIC_WORKSPACE_ID = 'wrkspc_test';
  delete process.env.ANTHROPIC_BASE_URL;
  t.after(() => {
    if (originalKey === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = originalKey;
    if (originalBase !== undefined) process.env.ANTHROPIC_BASE_URL = originalBase;
    if (originalWorkspace === undefined) delete process.env.ANTHROPIC_WORKSPACE_ID;
    else process.env.ANTHROPIC_WORKSPACE_ID = originalWorkspace;
    globalThis.fetch = originalFetch;
  });
  let calls = 0;
  let status = 200;
  globalThis.fetch = async (url, init) => {
    calls++;
    assert.equal(String(url), 'https://api.anthropic.com/v1/messages');
    const headers = new Headers(init.headers);
    assert.equal(headers.get('x-api-key'), 'test-key-only');
    assert.equal(headers.get('anthropic-version'), '2023-06-01');
    assert.equal(headers.get('anthropic-workspace-id'), 'wrkspc_test');
    const body = JSON.parse(init.body);
    assert.equal(body.system, 'Classify the title.');
    assert.equal(body.messages[0].role, 'user');
    assert.equal(body.output_config.format.type, 'json_schema');
    return new Response(JSON.stringify(status === 200
      ? { stop_reason: 'end_turn', content: [{ type: 'text', text: '{"is_ai":true}' }] }
      : { type: 'error', error: { type: 'rate_limit_error', message: 'Rate limited' } }),
    { status, headers: { 'content-type': 'application/json' } });
  };
  const params = {
    model: 'claude-haiku-5-5', max_tokens: 128, thinking: { type: 'disabled' },
    system: 'Classify the title.', messages: [{ role: 'user', content: 'AI research' }],
    output_config: { format: { type: 'json_schema', schema: {
      type: 'object', properties: { is_ai: { type: 'boolean' } }, required: ['is_ai'], additionalProperties: false,
    } } },
  };
  assert.deepEqual(JSON.parse(await generateText(params)), { is_ai: true });
  status = 429;
  await assert.rejects(generateText(params), error => error.status === 429);
  assert.equal(calls, 2);
});

test('GitHub Actions authenticates with Workload Identity Federation and a fresh OIDC token per exchange', async t => {
  const wif = {
    ANTHROPIC_FEDERATION_RULE_ID: 'fdrl_test',
    ANTHROPIC_ORGANIZATION_ID: '00000000-0000-0000-0000-000000000000',
    ANTHROPIC_SERVICE_ACCOUNT_ID: 'svac_test',
    ANTHROPIC_WORKSPACE_ID: 'wrkspc_test',
    ACTIONS_ID_TOKEN_REQUEST_URL: 'https://runner.example/idtoken?api-version=2.0',
    ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'gh-request-token',
  };
  const cleared = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_PROFILE', 'ANTHROPIC_BASE_URL'];
  const saved = Object.fromEntries([...Object.keys(wif), ...cleared].map(k => [k, process.env[k]]));
  const originalFetch = globalThis.fetch;
  const originalLoadEnvFile = process.loadEnvFile;
  Object.assign(process.env, wif);
  for (const k of cleared) delete process.env[k];
  // Keep a developer's local .env key out of this test.
  process.loadEnvFile = () => {};
  const modulePath = require.resolve('./claude.js');
  delete require.cache[modulePath];
  const fresh = require('./claude.js');
  t.after(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    globalThis.fetch = originalFetch;
    process.loadEnvFile = originalLoadEnvFile;
    delete require.cache[modulePath];
  });

  let githubCalls = 0;
  const assertions = [];
  let messageCalls = 0;
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(String(url));
    const headers = new Headers(init.headers);
    if (u.host === 'runner.example') {
      assert.equal(u.searchParams.get('audience'), 'https://api.anthropic.com');
      assert.equal(headers.get('authorization'), 'Bearer gh-request-token');
      return Response.json({ value: `github-jwt-${++githubCalls}` });
    }
    if (u.pathname === '/v1/oauth/token') {
      const body = JSON.parse(init.body);
      assert.equal(body.grant_type, 'urn:ietf:params:oauth:grant-type:jwt-bearer');
      assert.equal(body.federation_rule_id, 'fdrl_test');
      assert.equal(body.organization_id, wif.ANTHROPIC_ORGANIZATION_ID);
      assert.equal(body.workspace_id, 'wrkspc_test');
      assertions.push(body.assertion);
      // Short enough that the next request must exchange again.
      return Response.json({ access_token: `sk-ant-oat01-${assertions.length}`, token_type: 'Bearer', expires_in: 10 });
    }
    assert.equal(u.pathname, '/v1/messages');
    messageCalls++;
    assert.equal(headers.get('authorization'), `Bearer sk-ant-oat01-${assertions.length}`);
    assert.equal(headers.get('x-api-key'), null);
    assert.equal(headers.get('anthropic-workspace-id'), null);
    return Response.json({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'ok' }] });
  };

  const params = { model: 'claude-haiku-5-5', max_tokens: 16, messages: [{ role: 'user', content: 'hi' }] };
  assert.equal(await fresh.generateText(params), 'ok');
  assert.equal(await fresh.generateText(params), 'ok');
  assert.equal(messageCalls, 2);
  // GitHub tokens are single-use (jti), so each exchange must send a new one.
  assert.deepEqual(assertions, ['github-jwt-1', 'github-jwt-2']);
});

// Evaluate entry points without their automatic main() call or filesystem,
// network, GitHub, and git side effects. Test their real request construction.
function loadPipeline(filename, mocks) {
  const fullPath = path.join(__dirname, filename);
  const source = fs.readFileSync(fullPath, 'utf8');
  const localRequire = createRequire(fullPath);
  const context = vm.createContext({
    require: name => Object.hasOwn(mocks, name) ? mocks[name] : localRequire(name),
    __dirname, console: { log() {}, error() {}, warn() {} },
    process: { env: { ANTHROPIC_API_KEY: 'test-key-only' }, exit: code => { throw new Error(`exit ${code}`); } },
    setTimeout: fn => fn(),
  });
  vm.runInContext(source.slice(0, source.lastIndexOf('main().catch')), context);
  return context;
}

test('classifier and weekly review construct native structured-output requests', async () => {
  const requests = [];
  const mocks = { './claude.js': { generateText: async params => {
    requests.push(params);
    return JSON.stringify(params.model.includes('haiku') ? { is_ai: true } : { schemaVersion: 1 });
  } } };
  const stories = loadPipeline('create_daily_stories.js', mocks);
  assert.equal(await vm.runInContext('isAIRelated("AI research")', stories), true);
  assert.equal(requests[0].model, 'claude-haiku-5-5');
  assert.equal(requests[0].thinking.type, 'disabled');
  assert.equal(requests[0].output_config.format.schema.properties.is_ai.type, 'boolean');
  assert.equal(typeof requests[0].system, 'string');
  const review = loadPipeline('propose_prompt_improvements.js', mocks);
  assert.equal((await vm.runInContext('callModel("Review these edits")', review)).schemaVersion, 1);
  assert.equal(requests[1].model, 'claude-opus-5-5');
  assert.equal(requests[1].thinking.type, 'adaptive');
  assert.ok(requests[1].output_config.format.schema.required.includes('proposals'));
});

test('digest uses Sonnet for both summaries and keeps good stories when discussion is refused', async () => {
  const requests = [];
  let output;
  const context = loadPipeline('create_daily_digest.js', {
    fs: {
      readFileSync: () => JSON.stringify([{
        id: 1, title: 'AI research', url: 'https://example.com/article', by: 'author',
        comments: [{ text: 'Interesting research.', by: 'reader' }],
      }]),
      writeFileSync: (_filename, body) => { output = body; },
    },
    axios: { get: async () => ({ data: '<body>Research article.</body>' }) },
    './claude.js': { generateText: async params => {
      requests.push(params);
      return requests.length === 1 ? 'A useful submission summary.' : extractText({ stop_reason: 'refusal' });
    } },
  });
  await vm.runInContext('main()', context);
  assert.equal(requests.length, 2);
  for (const request of requests) {
    assert.equal(request.model, 'claude-sonnet-5-5');
    assert.equal(request.thinking.type, 'adaptive');
    assert.equal(request.output_config.effort, 'medium');
    assert.equal(typeof request.system, 'string');
    assert.ok(request.messages.every(message => message.role === 'user'));
  }
  assert.match(output, /A useful submission summary\./);
  assert.doesNotMatch(output, /SKIP_STORY/);
});

test('Anthropic credit exhaustion aborts digest without writing output', async () => {
  let writes = 0;
  let calls = 0;
  const context = loadPipeline('create_daily_digest.js', {
    fs: {
      readFileSync: () => JSON.stringify([{ id: 1, title: 'AI', url: 'https://example.com', comments: [] }]),
      writeFileSync: () => { writes++; },
    },
    axios: { get: async () => ({ data: '<body>Article.</body>' }) },
    './claude.js': { generateText: async () => {
      calls++;
      throw Object.assign(new Error('Your credit balance is too low to access the Anthropic API.'), { status: 400 });
    } },
  });
  await assert.rejects(vm.runInContext('main()', context), /exit 1/);
  assert.equal(calls, 1);
  assert.equal(writes, 0);
});

test('story collection aborts on permanent Anthropic errors without retries or writes', async () => {
  for (const status of [400, 401, 403, 404]) {
    let calls = 0;
    let writes = 0;
    const failure = Object.assign(new Error('Anthropic configuration error'), { status });
    const context = loadPipeline('create_daily_stories.js', {
      fs: { writeFileSync: () => { writes++; } },
      axios: { get: async url => ({ data: url.includes('topstories') ? [1] : {
        id: 1, title: 'AI research', score: 10, descendants: 3,
        time: Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000),
      } }) },
      './claude.js': { generateText: async () => { calls++; throw failure; } },
    });
    await assert.rejects(vm.runInContext('main()', context), error => error === failure);
    assert.equal(calls, 1);
    assert.equal(writes, 0);
  }
});

test('story classification retries a transient Anthropic rate limit', async () => {
  let calls = 0;
  const context = loadPipeline('create_daily_stories.js', {
    './claude.js': { generateText: async () => {
      if (++calls === 1) throw Object.assign(new Error('Rate limited'), { status: 429 });
      return '{"is_ai":true}';
    } },
  });
  assert.equal(await vm.runInContext('isAIRelated("AI research")', context), true);
  assert.equal(calls, 2);
});
