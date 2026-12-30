# BRIE Reason 1 training studio

Before building Flutter web, run these from the frontend root with the public backend checked out alongside it.

    node prepare-reason.mjs ../brieai-backend/brie_model_lab/cloudflare_worker/src
    node --experimental-default-type=module full-test.mjs
    flutter build web

The preparation step verifies and copies eight exact checkpoint modules from backend commit 6eaf991ad58643573c2e5c3f78ef633d9fd14f5e. Serve the build at the domain root with Cloudflare Pages clean URLs (/training and /personal).

The browser decompresses the original two-bit parameters and residuals into a Float32Array. Training uses teacher forcing, a full vocabulary softmax and stochastic gradient descent. There are three word tables, a condition table, and an output matrix. All 11,604,992 parameters are trainable. Only rows selected by a batch receive input and condition gradients. The test checks updates across all five groups, sample generation, continued training and rejected invalid data.

Each distinct normalized prompt gets a condition row. The model reuses vocabulary slots for new tokens, preserving previously trained slots when continuing. Generation uses the most similar prompt by word overlap and predicts from active output tokens. Unrelated questions may match incorrectly. Plain text shares one condition. Use TSV prompt/answer pairs or JSONL for chat and use consistent answers. The model can forget earlier lessons. Mix old and new data to reduce forgetting. Validation uses the last tenth of 10+ rows and maps unseen vocabulary to the reserved start index. Treat this as a diagnostic, especially when validation prompts are unrelated.

The active checkpoint lives in IndexedDB under brie-studio/models/reason1. Saving enables local chat in the same browser profile. Open /training to switch back to regular cloud chat, or use /trained for a single local reply. Local generation bypasses server tools and personalization. The main app may still establish a session and retain chat history. Back up before clearing storage. A .brie file contains a four-byte little-endian JSON header length, UTF-8 metadata including prompts and vocabulary, then 11,604,992 little-endian float32 weights. Import only trusted files. The smaller Personal 1 model has separate storage and backups.
