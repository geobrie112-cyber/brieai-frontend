import 'package:flutter/material.dart';
import '../models/brie_mode.dart';
import '../models/brie_project_context.dart';
import '../services/brie_api_service.dart';
import '../services/brie_project_index_service.dart';

class DeveloperScreen extends StatefulWidget {
  const DeveloperScreen({
    super.key,
    required this.selectedMode,
    required this.project,
    required this.onSelectMode,
  });

  final BrieMode selectedMode;
  final BrieIndexedProject project;
  final ValueChanged<BrieMode> onSelectMode;

  @override
  State<DeveloperScreen> createState() => _DeveloperScreenState();
}

class _DeveloperScreenState extends State<DeveloperScreen> {
  final _api = BrieApiService();
  final _indexService = BrieProjectIndexService();
  final _codeController = TextEditingController();
  final _errorController = TextEditingController();
  String _selectedAction = 'Explain';
  String _language = 'Dart';
  bool _isRunning = false;
  String? _result;
  String? _warning;

  static const _actions = [
    'Explain',
    'Fix',
    'Improve',
    'Refactor',
    'Add tests',
    'Find bugs',
    'Security',
    'Optimize',
    'Convert',
    'Document',
  ];

  static const _languages = [
    'Dart',
    'Python',
    'JavaScript',
    'TypeScript',
    'HTML',
    'CSS',
    'Java',
    'Kotlin',
    'C',
    'C++',
    'C#',
    'SQL',
    'JSON',
  ];

  @override
  void dispose() {
    _api.dispose();
    _codeController.dispose();
    _errorController.dispose();
    super.dispose();
  }

  Future<void> _runAction() async {
    final code = _codeController.text.trim();
    final error = _errorController.text.trim();
    if (code.isEmpty && error.isEmpty && !widget.project.hasContext) {
      setState(() {
        _warning = 'Paste code, an error log, or index a project first.';
      });
      return;
    }

    setState(() {
      _isRunning = true;
      _warning = null;
      _result = null;
    });

    final query = '$_selectedAction $_language ${error.isNotEmpty ? error : code}';
    final chunks = widget.project.hasContext
        ? _indexService.search(widget.project, query)
        : <BrieProjectChunk>[];
    final prompt = _buildPrompt(code, error, chunks);

    try {
      final reply = await _api.sendMessage(
        message: prompt,
        modeKey: 'code',
        projectChunks: chunks,
      );
      if (!mounted) return;
      setState(() {
        _result = reply.asDisplayText();
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _warning = 'Request failed: $error';
      });
    } finally {
      if (mounted) {
        setState(() => _isRunning = false);
      }
    }
  }

  String _buildPrompt(String code, String error, List<BrieProjectChunk> chunks) {
    return '''
Developer action: $_selectedAction
Language: $_language

Rules:
- Separate explanation, code, commands, warnings, and test results.
- Generate patches as unified diffs when changing code.
- Preserve indentation and formatting.

Relevant files: ${chunks.map((chunk) => '${chunk.filePath}:${chunk.startLine}-${chunk.endLine}').join(', ')}

Code:
```$_language
$code
```

Terminal output:
```
$error
```
''';
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Developer'),
        actions: [
          TextButton.icon(
            onPressed: () => widget.onSelectMode(BrieMode.byKey('code')),
            icon: const Icon(Icons.code_rounded, size: 18),
            label: const Text('Coding mode'),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Actions',
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w700,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final action in _actions)
                ChoiceChip(
                  label: Text(action),
                  selected: _selectedAction == action,
                  onSelected: (_) => setState(() => _selectedAction = action),
                ),
            ],
          ),
          const SizedBox(height: 20),
          Text(
            'Language',
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w700,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          DropdownButtonFormField<String>(
            value: _language,
            decoration: const InputDecoration(
              labelText: 'Language',
            ),
            items: [
              for (final language in _languages)
                DropdownMenuItem(value: language, child: Text(language)),
            ],
            onChanged: (value) {
              if (value != null) setState(() => _language = value);
            },
          ),
          const SizedBox(height: 20),
          Text(
            'Code',
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w700,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _codeController,
            minLines: 8,
            maxLines: 16,
            style: const TextStyle(fontFamily: 'monospace', fontSize: 13),
            decoration: const InputDecoration(
              labelText: 'Paste your code',
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Error log (optional)',
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w700,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _errorController,
            minLines: 3,
            maxLines: 8,
            style: const TextStyle(fontFamily: 'monospace', fontSize: 13),
            decoration: const InputDecoration(
              labelText: 'Paste error or terminal output',
            ),
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: _isRunning ? null : _runAction,
            icon: _isRunning
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.play_arrow_rounded),
            label: Text(_isRunning ? 'Running...' : 'Run $_selectedAction'),
          ),
          if (_warning != null) ...[
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: theme.colorScheme.errorContainer,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  Icon(Icons.warning_amber_rounded,
                      size: 18, color: theme.colorScheme.onErrorContainer),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      _warning!,
                      style: TextStyle(
                        color: theme.colorScheme.onErrorContainer,
                        fontSize: 13,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
          if (_result != null) ...[
            const SizedBox(height: 24),
            Text(
              'Response',
              style: theme.textTheme.titleSmall?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 8),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: theme.colorScheme.surfaceContainerHighest,
                borderRadius: BorderRadius.circular(12),
              ),
              child: SelectableText(_result!),
            ),
          ],
        ],
      ),
    );
  }
}
