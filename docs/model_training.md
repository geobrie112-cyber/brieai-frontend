# Model Training

BRIE's core model is trained from scratch. No OpenAI, Gemini, Claude, Llama, Qwen, Mistral, DeepSeek, or other pretrained model weights are used.

Debug CPU pipeline:

```powershell
cd C:\Users\DELL\StudioProjects\BrieAI\brie_model_lab
python -m pip install -r requirements.txt
python src\train_transformer.py --config configs\brie_debug.json
```

The debug config is only for validating the pipeline. Copilot-level intelligence requires large licensed datasets, serious evaluation, and external GPU training.

Dataset rules:

- owned content
- user-provided content
- public-domain data
- permissively licensed code/material

Dataset preparation:

```powershell
python src\dataset_pipeline.py --input-dir datasets\raw\owned --out-dir datasets\processed\v1 --source brie-owned --license owned --category general
```
