# Google Search Setup

Google Programmable Search is optional retrieval. It must not generate BRIE answers by itself.

Set secrets:

```powershell
cd C:\Users\DELL\StudioProjects\BrieAI\brie_model_lab\cloudflare_worker
wrangler secret put GOOGLE_SEARCH_API_KEY
wrangler secret put GOOGLE_SEARCH_CX
```

The Worker handles timeout, retry, failure fallback, source metadata, and search logging when D1 is configured. BRIE continues to answer when Google Search is unavailable.
