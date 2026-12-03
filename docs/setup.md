# Digest pipeline setup

## GitHub Actions: Workload Identity Federation

The daily digest and weekly prompt-review workflows authenticate to Anthropic
with Workload Identity Federation (WIF), not a stored API key. Each job asks
GitHub for a short-lived OIDC token (`id-token: write`), and `scripts/claude.js`
exchanges it for a short-lived Anthropic access token. It requests a fresh
GitHub token for every exchange, because GitHub tokens expire after about five
minutes and can be exchanged only once.

One-time setup, by an Anthropic organization admin:

1. In Claude Console, open **API keys → Workload identity**
   (`platform.claude.com/keys/workload-identity`), click **Connect workload**,
   and choose **GitHub Actions**. The wizard creates:
   - a federation issuer for `https://token.actions.githubusercontent.com`
     (discovery mode);
   - a service account that is a member of the digest's workspace;
   - a federation rule with audience `https://api.anthropic.com`, subject
     `repo:Planeshifter/hackernews-ai-digest:ref:refs/heads/main`, claim
     `repository_owner` = `Planeshifter`, scope `workspace:inference`, and the
     digest's workspace.
2. Set the IDs as repository **variables** (they aren't secrets):

   ```sh
   gh variable set ANTHROPIC_FEDERATION_RULE_ID --body fdrl_...
   gh variable set ANTHROPIC_ORGANIZATION_ID --body <organization UUID>
   gh variable set ANTHROPIC_SERVICE_ACCOUNT_ID --body svac_...   # optional check
   gh variable set ANTHROPIC_WORKSPACE_ID --body wrkspc_...       # needed if the rule spans several workspaces
   ```

3. Delete the old `ANTHROPIC_API_KEY` and `ANTHROPIC_WORKSPACE_ID` repository
   secrets. The workflows no longer read them.

The rule matches only runs on `main` (schedule, manual dispatch, or push), so
pull-request and fork runs can't obtain a token. If an exchange fails, the
workflow logs an opaque `401 Authentication failed`; the deny reason is on the
Console's Workload identity **History** tab.

The defaults use the latest Haiku, Sonnet, and Opus releases as of October 12,
2026, verified against [Anthropic's model catalog](https://platform.claude.com/docs/en/models/overview):

| Task | Model |
| --- | --- |
| AI story classification | `claude-haiku-5-5` |
| Submission and discussion summaries | `claude-sonnet-5-5` |
| Weekly prompt review | `claude-opus-5-5` |

## Local runs

To generate a digest locally, use Node.js 20.12 or later and install
dependencies with `npm ci`. Sign in with `ant auth login` (no key needed), or
put `ANTHROPIC_API_KEY=your-key` in the repository's root `.env` file (or export
it in your shell). With a key that works across several workspaces, also set
`ANTHROPIC_WORKSPACE_ID`; the scripts send it as the `anthropic-workspace-id`
header. Then run:

```sh
node scripts/create_daily_stories.js
node scripts/create_daily_digest.js
```

The scripts automatically load the root `.env` file. Existing shell and GitHub
Actions variables take precedence. `.env` is ignored by git. Story collection
writes `data/stories.json`, and digest generation writes yesterday's
UTC edition to `data/digest_YYYY-MM-DD.md`.

The weekly prompt-review workflow also needs the existing GitHub token. Its
prompt guardrails and human review process remain in place.

Run integration checks without API credentials using:

```sh
node --test scripts/claude.test.js
node scripts/guardrails.js
```
