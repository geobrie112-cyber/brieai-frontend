# Environment Variables

Worker secrets:

- `SESSION_SIGNING_SECRET`
- `ADMIN_API_KEY`
- `MODEL_SERVER_SECRET`
- `GOOGLE_SEARCH_API_KEY`
- `GOOGLE_SEARCH_CX`

Worker vars:

- `ENVIRONMENT`
- `ALLOWED_ORIGINS`
- `BRIE_DEBUG_RESPONSES`
- `MODEL_SERVER_URL`

Model server:

- `BRIE_INTERNAL_API_SECRET`
- `BRIE_MODEL_CHECKPOINT`
- `BRIE_TOKENIZER_PATH`
- `BRIE_DEVICE`
- `BRIE_MAX_INPUT_CHARS`

Flutter:

- `BRIE_API_BASE_URL` via `--dart-define`

Never place API keys, admin status, signing passwords, or model-server secrets in Flutter source.
