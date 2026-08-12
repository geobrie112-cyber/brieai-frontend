# Cloudflare Deployment

The Worker is the public BRIE API gateway.

Required secrets:

```powershell
wrangler secret put SESSION_SIGNING_SECRET
wrangler secret put ADMIN_API_KEY
wrangler secret put MODEL_SERVER_SECRET
wrangler secret put GOOGLE_SEARCH_API_KEY
wrangler secret put GOOGLE_SEARCH_CX
```

Required production vars in `wrangler.jsonc`:

- `ENVIRONMENT`
- `ALLOWED_ORIGINS`
- `BRIE_DEBUG_RESPONSES=false`
- `MODEL_SERVER_URL` may be a non-secret var if it has no credential.

Deploy only after D1/R2 are configured:

```powershell
npm.cmd install
npm.cmd run dry-run
npm.cmd run deploy
```
