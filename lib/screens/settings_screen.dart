import 'package:flutter/material.dart';
import '../app/brie_ai_app.dart';
import '../models/brie_mode.dart';
import '../models/brie_project_context.dart';
import '../services/brie_api_service.dart';
import '../services/brie_storage_service.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({
    super.key,
    required this.selectedMode,
    required this.onSelectMode,
    required this.onClearChat,
    required this.project,
    required this.onClearProject,
  });

  final BrieMode selectedMode;
  final ValueChanged<BrieMode> onSelectMode;
  final Future<void> Function() onClearChat;
  final BrieIndexedProject project;
  final VoidCallback onClearProject;

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  final BrieStorageService _storageService = BrieStorageService();
  final BrieApiService _apiService = BrieApiService();
  bool _isDarkMode = true;
  bool _streamingEnabled = true;
  String? _backendStatus;
  bool _isLoadingStatus = false;

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  @override
  void dispose() {
    _apiService.dispose();
    super.dispose();
  }

  Future<void> _loadSettings() async {
    final isDark = await _storageService.loadDarkMode();
    final streaming = await _storageService.loadStreamingEnabled();
    setState(() {
      _isDarkMode = isDark;
      _streamingEnabled = streaming;
    });
  }

  void _clearChat() async {
    await widget.onClearChat();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Chat history cleared')),
      );
    }
  }

  Future<void> _loadBackendStatus() async {
    setState(() => _isLoadingStatus = true);
    try {
      final status = await _apiService.loadBackendStatus();
      if (!mounted) return;
      setState(() {
        _backendStatus = status['model'] as String? ?? 'Unknown';
        _isLoadingStatus = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _backendStatus = 'Unavailable';
        _isLoadingStatus = false;
      });
    }
  }

  void _clearAllData() async {
    await _storageService.clearAll();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('All data cleared. Restart the app.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Settings'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _SectionHeader('Appearance'),
          const SizedBox(height: 8),
          _SettingsTile(
            icon: Icons.dark_mode_outlined,
            title: 'Dark mode',
            trailing: Switch(
              value: _isDarkMode,
              onChanged: (value) {
                setState(() => _isDarkMode = value);
                BrieAIApp.of(context).toggleTheme(value);
              },
            ),
          ),
          const SizedBox(height: 24),
          _SectionHeader('AI'),
          const SizedBox(height: 8),
          _SettingsTile(
            icon: Icons.stream_outlined,
            title: 'Streaming responses',
            subtitle: 'Show tokens as they generate',
            trailing: Switch(
              value: _streamingEnabled,
              onChanged: (value) {
                setState(() => _streamingEnabled = value);
                _storageService.saveStreamingEnabled(value);
              },
            ),
          ),
          const SizedBox(height: 24),
          _SectionHeader('Data'),
          const SizedBox(height: 8),
          _SettingsTile(
            icon: Icons.folder_outlined,
            title: 'Project context',
            subtitle: widget.project.hasContext
                ? '${widget.project.name} (${widget.project.chunks.length} chunks)'
                : 'No project indexed',
            trailing: widget.project.hasContext
                ? TextButton(
                    onPressed: () {
                      widget.onClearProject();
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Project cleared')),
                      );
                    },
                    child: const Text('Clear'),
                  )
                : null,
          ),
          _SettingsTile(
            icon: Icons.delete_outline_rounded,
            title: 'Clear chat history',
            subtitle: 'Remove all messages',
            onTap: _clearChat,
          ),
          _SettingsTile(
            icon: Icons.delete_forever_outlined,
            title: 'Clear all data',
            subtitle: 'Reset app to factory state',
            titleColor: theme.colorScheme.error,
            onTap: () {
              showDialog(
                context: context,
                builder: (context) => AlertDialog(
                  title: const Text('Clear all data?'),
                  content: const Text(
                      'This will remove all settings, chat history, and project data.'),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Cancel'),
                    ),
                    FilledButton(
                      onPressed: () {
                        _clearAllData();
                        Navigator.pop(context);
                      },
                      style: FilledButton.styleFrom(
                        backgroundColor: theme.colorScheme.error,
                      ),
                      child: const Text('Clear all'),
                    ),
                  ],
                ),
              );
            },
          ),
          const SizedBox(height: 24),
          _SectionHeader('Backend'),
          const SizedBox(height: 8),
          _SettingsTile(
            icon: Icons.dns_outlined,
            title: 'Model status',
            subtitle: _isLoadingStatus ? 'Checking...' : (_backendStatus ?? 'Tap to check'),
            trailing: IconButton(
              icon: const Icon(Icons.refresh_rounded, size: 20),
              onPressed: _loadBackendStatus,
            ),
          ),
          const SizedBox(height: 32),
          Center(
            child: Text(
              'BRIE AI v2.0.0',
              style: theme.textTheme.labelSmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader(this.title);
  final String title;

  @override
  Widget build(BuildContext context) {
    return Text(
      title,
      style: Theme.of(context).textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w700,
            color: Theme.of(context).colorScheme.onSurfaceVariant,
          ),
    );
  }
}

class _SettingsTile extends StatelessWidget {
  const _SettingsTile({
    required this.icon,
    required this.title,
    this.subtitle,
    this.trailing,
    this.onTap,
    this.titleColor,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final Widget? trailing;
  final VoidCallback? onTap;
  final Color? titleColor;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
          child: Row(
            children: [
              Icon(icon, size: 20, color: theme.colorScheme.onSurfaceVariant),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: theme.textTheme.bodyMedium?.copyWith(
                        fontWeight: FontWeight.w600,
                        color: titleColor,
                      ),
                    ),
                    if (subtitle != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text(
                          subtitle!,
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              if (trailing != null) trailing!,
            ],
          ),
        ),
      ),
    );
  }
}
