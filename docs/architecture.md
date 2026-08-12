# BRIE Architecture

BRIE is structured as four layers:

1. Flutter app: premium assistant UI, chat, developer mode, project indexing, local settings.
2. Cloudflare Worker: public gateway, auth, rate limits, D1/R2/KV bindings, search retrieval, audit logs.
3. BRIE model server: private FastAPI service with internal-token authentication.
4. BRIE-owned model lab: tokenizer, dataset pipeline, decoder-only transformer training.

BRIE does not use hosted LLMs as core intelligence. Google Search is optional retrieval only.

Current local fallback: the Worker still includes the legacy tiny from-scratch character model so chat can run before the GPU model server is deployed. The new transformer pipeline is the forward path.
