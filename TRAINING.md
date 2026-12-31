# BRIE Reason 1 training studio

Before building Flutter web, run these from the frontend root with the public backend checked out alongside it.

    node prepare-reason.mjs ../brieai-backend/brie_model_lab/cloudflare_worker/src
    node --experimental-default-type=module full-test.mjs
    flutter build web

The preparation step verifies and copies eight exact checkpoint modules from backend commit 6eaf991ad58643573c2e5c3f78ef633d9fd14f5e. Serve the build at the domain root with Cloudflare Pages clean URLs (/training and /personal).

The browser decompresses the original two-bit parameters and residuals into a Float32Array. Training uses teacher forcing, a full vocabulary softmax and stochastic gradient descent. There are three word tables, a condition table, and an output matrix. All 11,604,992 parameters are trainable. Only rows selected by a batch receive input and condition gradients. The test checks updates across all five groups, sample generation, continued training and rejected invalid data.

Each distinct normalized prompt gets a condition row. The model reuses vocabulary slots for new tokens, preserving previously trained slots when continuing. Generation uses the most similar prompt by word overlap and predicts from active output tokens. Unrelated questions may match incorrectly. Plain text shares one condition. Use TSV prompt/answer pairs or JSONL for chat and use consistent answers. The model can forget earlier lessons. Mix old and new data to reduce forgetting. Validation uses the last tenth of 10+ rows and maps unseen vocabulary to the reserved start index. Treat this as a diagnostic, especially when validation prompts are unrelated.

The active checkpoint lives in IndexedDB under brie-studio/models/reason1. Saving enables local chat in the same browser profile. Open /training to switch back to regular cloud chat, or use /trained for a single local reply. Local generation bypasses server tools and personalization. The main app may still establish a session and retain chat history. Back up before clearing storage. A .brie file contains a four-byte little-endian JSON header length, UTF-8 metadata including prompts and vocabulary, then 11,604,992 little-endian float32 weights. Import only trusted files. The smaller Personal 1 model has separate storage and backups.

## Public reasoning pack

Run with Node 24 in module mode after preparing the checkpoint files. Use a clean temporary checkout. Keep out.model out of version control.

    node --experimental-default-type=module build-pack.mjs BRIE-Reasoning.jsonl
    node --experimental-default-type=module fit.mjs BRIE-Reasoning.jsonl
    node --experimental-default-type=module pack.mjs
    node --experimental-default-type=module validate-pack.mjs BRIE-Reasoning.jsonl

Build-pack generates 40,000 synthetic worked questions, 1,000 per task. The browser can regenerate them without an upload. The JSONL reader checks each answer, normalizes the numeric slots, records 108 patterns and collapses the answers into 40 method explanations. The full network is fine-tuned for 14 passes over those 40 examples. It predicts the method explanation. Code selects tasks, verifies the text, computes the numeric substitution and falls back to just the calculation if generation diverges. This specializes in known problem structures and is not a general purpose language model. Training loss is for method tokens only.

The checked-in reason-release.json is a gzip-compressed quantized delta over the pinned base, plus vocabulary and routing data. Pages carries a copy. A web worker also checks the public main branch for newer releases. It sends no chat text to GitHub. /published selects this model even with local mode enabled. Standard chat tries published matches before existing cloud responses, except for Scope, shortcuts, commands or local mode. Ordinary released models answer exact normalized prompts or /published queries. Publishing future files requires an authenticated GitHub commit. Keep private data out of public releases and review output before publishing. Browser training saves locally by default.

The regression check uses new values for each known pattern, eight individually specified expected answers, and three abstention checks. The generated pattern checks use the same calculator and do not measure general reasoning.

## Knowledge and conversation

The web client loads a separate BRIE dialogue network (web/dialogue.json), a dialogue-act classifier (web/intent.json), engineering notes and the WordNet index. The existing Reason 1 checkpoint remains available via /published or /trained. Use /general for an explicit knowledge question. Recent turns are used only when chat history is enabled. An ordinary matched knowledge question can be answered before Scope or the private model. Existing slash commands and personal shortcuts have priority.

Reproduce with Python 3, NumPy and scikit-learn. Unpack the NLTK data mirror of Princeton WordNet 3.0 into wordnet/ and keep the LICENSE. The original terms are also in web/wordnet-license.txt, the compressed index and both JSON models. Source archive at https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/wordnet.zip

    python knowledge.py
    python dialogue.py
    python intent.py
    node --experimental-default-type=module dialog-test.mjs

The compressed dictionary has 117,659 senses. The semantic model uses 24-dimensional truncated SVD over TF-IDF for related concepts. The dialogue network uses a 64-unit hidden layer, a dialogue act and three previous tokens to generate words and copy slots. Four epochs trained on 1,315,845 gloss positions plus repeated conversational forms. The intent classifier fits 38,334 distinct synthetic variations. These are not human chat transcripts. Answers combine graph traversal, semantic similarity, spelling correction, lexical definitions and learned sentence forms. This is a bounded model and can confuse meanings. It does not provide current facts or unrestricted text generation. On first dictionary use the web worker fetches about 5.3 MB from Pages. Small study questions skip that download.
