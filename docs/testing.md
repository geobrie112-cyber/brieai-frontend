# Testing Guide

Flutter:

```powershell
flutter pub get
dart format .
flutter analyze
flutter test
```

Worker:

```powershell
cd brie_model_lab\cloudflare_worker
npm.cmd install
npm.cmd run test:local
npm.cmd run dry-run
```

Python:

```powershell
python -m pytest brie_model_lab\tests
```

Transformer tests require PyTorch. Without PyTorch installed, those tests are skipped and must not be counted as a passed transformer run.
