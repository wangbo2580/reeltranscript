# ReelTranscript

Next.js 16 application deployed to Cloudflare Workers with OpenNext. D1 stores
accounts, quotas, saved transcripts, and Creem billing state; R2 stores audio
uploads temporarily while Alibaba Cloud Fun-ASR fetches them.

## Local setup

```bash
npm install
copy .dev.vars.example .dev.vars
npx wrangler d1 migrations apply reeltranscript --local
npm run dev
```

Do not commit `.dev.vars`. Generate independent random values for
`SESSION_SECRET` and `RATE_LIMIT_SECRET`.

## Required runtime secrets

- `ALIYUN_ASR_API_KEY`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `SESSION_SECRET`
- `RATE_LIMIT_SECRET`
- `CREEM_API_KEY`
- `CREEM_WEBHOOK_SECRET`
- `RAPIDAPI_KEY`

Set production secrets with `wrangler secret put`. Creem Test Mode and
production use separate API keys, webhook secrets, and product IDs.

## Workers.dev prelaunch access

`PRELAUNCH_OPEN_ACCESS=true` grants an IP-pseudonymous test user Pro access
only when the request host exactly matches the configured Workers.dev
`APP_ORIGIN`. This allows anonymous testing of Batch, Library, exports, and
longer uploads before a custom domain is attached.

Before the public launch, set `PRELAUNCH_OPEN_ACCESS=false`, replace
`APP_ORIGIN` with the purchased domain, and remove prelaunch test data. The
host check makes open access fail closed on a custom domain even if the flag is
accidentally left enabled.

## Creem billing

Runtime vars in `wrangler.jsonc`:

- `CREEM_MODE`: `test` or `prod`
- `CREEM_PRODUCT_MONTHLY`
- `CREEM_PRODUCT_ANNUAL`

Create the products at **$8/month** and **$59/year**. Pro includes 300
transcripts and 900 transcription minutes per UTC month, whichever limit is
reached first; each individual item can be up to 60 minutes.

Register the signed webhook endpoint in Creem:

```text
https://reeltranscript.com/api/webhooks/creem
```

Do not put the webhook behind an IP allowlist. Creem does not publish static
delivery IPs; authenticity is enforced with the `creem-signature` HMAC.

## Verification

```bash
npm run check
npx opennextjs-cloudflare build
```

`npm run check` runs type checking, ESLint, unit tests, and the production
Next.js build. Apply D1 migrations before enabling checkout or uploads.

## Deploy

```bash
npx wrangler d1 migrations apply reeltranscript --remote
npm run deploy
```

Before switching `CREEM_MODE` to `prod`, complete Creem account review, create
production products and webhook credentials, and verify a real payment,
cancellation, portal visit, and refund.

## Cost and resolver monitoring

`operational_metrics` contains daily aggregate counters only; it never stores a
URL, transcript, account id, email, or raw IP. The TikTok fallback share and
completed transcription minutes can be reviewed with:

```sql
SELECT day,
       SUM(CASE WHEN platform = 'tiktok' AND provider = 'rapidapi'
                THEN resolver_attempts ELSE 0 END) * 1.0
         / NULLIF(SUM(CASE WHEN platform = 'tiktok' AND provider = 'tikwm'
                           THEN resolver_attempts ELSE 0 END), 0)
           AS tiktok_rapidapi_fallback_rate,
       SUM(transcription_successes) AS successful_transcripts,
       ROUND(SUM(duration_seconds) / 60.0, 1) AS successful_minutes
  FROM operational_metrics
 GROUP BY day
 ORDER BY day DESC;
```

## Operations

Launch baselines, append-only operating logs, channel status, growth
experiments, and the current promotion plan live in
[`operations/`](operations/README.md).
