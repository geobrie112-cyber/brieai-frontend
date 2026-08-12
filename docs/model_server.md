# Model Server

The model server is a private FastAPI service. Cloudflare Worker authenticates to it with `MODEL_SERVER_SECRET`.

Development:

```powershell
python -m pip install -r brie_model_server\requirements.txt
set BRIE_INTERNAL_API_SECRET=dev-secret
uvicorn brie_model_server.main:app --reload
```

Production needs:

- GPU host
- trained BRIE checkpoint
- tokenizer JSON
- private networking or locked-down ingress
- `BRIE_INTERNAL_API_SECRET`
- no direct public client access

Configure the Worker with:

- `MODEL_SERVER_URL`
- `MODEL_SERVER_SECRET`
