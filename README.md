# BRIE AI

BRIE AI is a project-aware AI coding assistant with a custom transformer architecture.

BRIE's core model direction is from scratch: BRIE-owned tokenizer, BRIE-owned transformer architecture, BRIE-owned training pipeline, and BRIE-owned checkpoints. The app must not use OpenAI, Gemini, Claude, Llama, Qwen, Mistral, DeepSeek, or another hosted language model as core intelligence.

## Architecture (v3.0.0)

```text
Flutter app (Material 3, streaming UI)
  -> Cloudflare Worker API gateway (sessions, rate limiting, D1, R2, audit)
  -> FastAPI model server (tool-use, code execution, safety, KV cache)
  -> BRIE-owned transformer checkpoint (MLA, MoE, RoPE, 131K context)
```

## Key Features

- **Smart Engine**: Comprehensive rule-based responses for math, code, science, history, geography, programming, CS, language, business, health, technology, philosophy
- **Tool-Use Framework**: 6 tools (execute_python, search_files, read_file, write_file, list_directory, web_search)
- **Code Execution Sandbox**: Subprocess-based Python execution with timeout/memory limits
- **Safety System**: PII redaction, toxicity detection, input/output filtering
- **Streaming Responses**: Server-Sent Events (SSE) for real-time token delivery
- **Multi-Turn Conversations**: Conversation history maintained per session
- **7 Navigation Screens**: Home, Chat, Developer, Projects, Tools, History, Settings
- **Dark/Light Themes**: Material 3 with Inter font

## Transformer Architecture

- **MLA**: Multi-Head Latent Attention (KV compression)
- **MoE**: DeepSeek-style Mixture of Experts with top-k routing
- **RMSNorm**: Pre-normalization for training stability
- **SwiGLU**: Gated activation for better gradient flow
- **RoPE**: Rotary Position Embeddings for 131K context
- **GQA**: Grouped Query Attention for inference efficiency
- **KV Cache**: For fast autoregressive generation

## BRIE Scope on the web

Open **My rules**, turn on **BRIE Scope** and select **Save rules**. Type `/legal` for the study guide, or ask `/legal What belongs in a penetration test report?` without changing your settings. Try `example`, `quiz me` or `show answer` after a lesson with recent chat enabled. Select **Scope on** to reopen the panel and switch back to general chat.

This mode covers authorization, scope, handling records and reporting. Country-specific references cover selected Zambian laws. It offers educational guidance and cannot approve an engagement. Personal principles are separate from the legal sources. In this mode the web client sends just the relevant formatting and history settings. Avoid sensitive case information.

## Personalize BRIE on the web

Choose **My rules** at the top right. Enter a preferred name and one rule per line.
Only recognized lines apply. A line marked inactive is a note. Examples include

- Keep answers short
- Show steps
- No web search
- My course is Electrical Engineering
- When I say focus, reply Time to study
- When I mention exams, remind me to review formulas
- Honesty is important
- Avoid spoilers

“Show steps” applies to supported calculations. Topic reminders use whole words.
Principles work as reminders when their subject appears, not automatic moral reasoning.
Exact reply shortcuts take priority, then the first matching topic. Keep private data
out of the rules. Settings stay in browser storage and do not sync between devices.
Matching preferences travel to the BRIE Worker with messages. Chat and replies can
be logged by the existing server. Use **Reset** and **Save rules** to clear preferences.
The **Use recent chat** switch controls context sent with the next question. It does
not delete messages or turn off history storage.

The HTML entry point loads web/personalize.js before Flutter. The web integration
adds preferences only to the two BRIE Workers' chat requests. The existing Flutter
build remains usable. Native builds do not include this web panel. Run
`node test/personalize.cjs` to check rule matching and history preparation.

## Run Flutter

```powershell
flutter pub get
flutter run --dart-define=BRIE_API_BASE_URL=https://brie-tiny-api.geobrie112.workers.dev
```

## Run Model Server

```powershell
cd brie_model_server
pip install fastapi uvicorn pydantic
uvicorn main:app --host 0.0.0.0 --port 8000
```

## Docker Deployment

```powershell
docker-compose up --build
```

## Validate

```powershell
dart format .
flutter analyze
flutter test
cd brie_model_lab\cloudflare_worker
npm.cmd run test:local
npm.cmd run dry-run
cd ..\..
python -m pytest brie_model_lab\tests
```

## Docs

- [Architecture](docs/architecture.md)
- [Flutter setup](docs/flutter_setup.md)
- [Cloudflare deployment](docs/cloudflare_deployment.md)
- [D1 and R2 setup](docs/d1_r2_setup.md)
- [Model training](docs/model_training.md)
- [Model server](docs/model_server.md)
- [Google Search setup](docs/google_search_setup.md)
- [Security](docs/security.md)
- [Environment variables](docs/environment_variables.md)
- [Testing](docs/testing.md)
- [Android release signing](docs/release_signing.md)
- [Production checklist](docs/production_checklist.md)
