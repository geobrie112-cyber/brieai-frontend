import 'package:flutter/material.dart';
import '../models/brie_mode.dart';

class ToolsScreen extends StatelessWidget {
  final Function(BrieMode) onSelectMode;
  const ToolsScreen({super.key, required this.onSelectMode});

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    const tools = [
      _Tool('Explain code', Icons.manage_search_rounded, 'code'),
      _Tool('Fix code', Icons.build_circle_rounded, 'code'),
      _Tool('Generate tests', Icons.fact_check_rounded, 'code'),
      _Tool('Refactor', Icons.account_tree_rounded, 'code'),
      _Tool('Engineering formulas', Icons.engineering_rounded, 'tutor'),
      _Tool('Document summarizer', Icons.description_rounded, 'document'),
      _Tool('Study notes', Icons.school_rounded, 'study'),
      _Tool('Quiz generator', Icons.quiz_rounded, 'study'),
      _Tool('Web research', Icons.travel_explore_rounded, 'research'),
      _Tool('JSON formatter', Icons.data_object_rounded, 'code'),
      _Tool('Regex helper', Icons.rule_rounded, 'code'),
      _Tool('Unit converter', Icons.straighten_rounded, 'study'),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tools'),
      ),
      body: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: tools.length,
        itemBuilder: (context, index) {
          final tool = tools[index];
          final mode = BrieMode.byKey(tool.modeKey);
          return Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Material(
              color: theme.colorScheme.surfaceContainerHighest,
              borderRadius: BorderRadius.circular(12),
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: () => onSelectMode(mode),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                  child: Row(
                    children: [
                      Icon(tool.icon, size: 20, color: theme.colorScheme.onSurface),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              tool.title,
                              style: theme.textTheme.bodyMedium?.copyWith(
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              mode.title,
                              style: theme.textTheme.labelSmall?.copyWith(
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Icon(Icons.arrow_forward_ios_rounded,
                          size: 14, color: theme.colorScheme.onSurfaceVariant),
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _Tool {
  const _Tool(this.title, this.icon, this.modeKey);
  final String title;
  final IconData icon;
  final String modeKey;
}
