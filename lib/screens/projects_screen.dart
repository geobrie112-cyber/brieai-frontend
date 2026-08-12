import 'package:flutter/material.dart';
import '../models/brie_project_context.dart';
import '../services/brie_project_index_service.dart';

class ProjectsScreen extends StatefulWidget {
  const ProjectsScreen({
    super.key,
    required this.project,
    required this.onProjectIndexed,
    required this.onClearProject,
  });

  final BrieIndexedProject project;
  final ValueChanged<BrieIndexedProject> onProjectIndexed;
  final VoidCallback onClearProject;

  @override
  State<ProjectsScreen> createState() => _ProjectsScreenState();
}

class _ProjectsScreenState extends State<ProjectsScreen> {
  final _indexService = BrieProjectIndexService();
  final _projectNameController = TextEditingController(text: 'My project');
  final _pasteController = TextEditingController();
  bool _isIndexing = false;

  @override
  void dispose() {
    _projectNameController.dispose();
    _pasteController.dispose();
    super.dispose();
  }

  void _indexProject() {
    setState(() => _isIndexing = true);
    final project = _indexService.indexPastedProject(
      projectName: _projectNameController.text,
      pastedText: _pasteController.text,
    );
    widget.onProjectIndexed(project);
    setState(() => _isIndexing = false);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Indexed ${project.chunks.length} chunks from ${project.indexedFiles} files'),
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final project = widget.project;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Projects'),
        actions: [
          if (project.hasContext)
            IconButton(
              tooltip: 'Clear project',
              onPressed: () {
                widget.onClearProject();
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Project cleared')),
                );
              },
              icon: const Icon(Icons.delete_outline_rounded, size: 20),
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (project.hasContext) ...[
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: theme.colorScheme.primaryContainer,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Row(
                children: [
                  Icon(Icons.check_circle_rounded,
                      color: theme.colorScheme.onPrimaryContainer),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          project.name,
                          style: theme.textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                            color: theme.colorScheme.onPrimaryContainer,
                          ),
                        ),
                        Text(
                          '${project.indexedFiles} files, ${project.chunks.length} chunks',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onPrimaryContainer,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
          ],
          Text(
            'Project name',
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w700,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _projectNameController,
            decoration: const InputDecoration(
              labelText: 'Project name',
            ),
          ),
          const SizedBox(height: 20),
          Text(
            'Paste files',
            style: theme.textTheme.titleSmall?.copyWith(
              fontWeight: FontWeight.w700,
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 8),
          TextField(
            controller: _pasteController,
            minLines: 10,
            maxLines: 16,
            style: const TextStyle(fontFamily: 'monospace', fontSize: 13),
            decoration: const InputDecoration(
              labelText: 'Paste code files',
              helperText: 'Use --- path: lib/main.dart before each file',
            ),
          ),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: _isIndexing ? null : _indexProject,
            icon: _isIndexing
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.manage_search_rounded),
            label: Text(_isIndexing ? 'Indexing...' : 'Index Project'),
          ),
        ],
      ),
    );
  }
}
