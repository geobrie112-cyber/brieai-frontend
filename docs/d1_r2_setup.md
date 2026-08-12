# D1 And R2 Setup

Create the database and bucket:

```powershell
cd C:\Users\DELL\StudioProjects\BrieAI\brie_model_lab\cloudflare_worker
wrangler d1 create brie-ai-db
wrangler r2 bucket create brie-project-uploads
```

Copy the returned D1 database ID into `wrangler.jsonc` under `d1_databases`.

Apply migrations:

```powershell
wrangler d1 migrations apply brie-ai-db --remote
```

D1 owns structured user data:

- users
- sessions
- conversations
- messages
- projects
- project chunks
- user memories
- approved knowledge
- rate limits
- audit logs
- feedback
- search logs

R2 is for project ZIPs and larger uploaded documents. KV is only for cache or temporary fallback state.
