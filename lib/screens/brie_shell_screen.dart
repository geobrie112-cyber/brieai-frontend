import 'package:flutter/material.dart';
import '../models/brie_project_context.dart';
import '../models/brie_mode.dart';
import '../services/brie_storage_service.dart';
import 'chat_screen.dart';
import 'developer_screen.dart';
import 'history_screen.dart';
import 'home_screen.dart';
import 'projects_screen.dart';
import 'settings_screen.dart';
import 'tools_screen.dart';

class BrieShellScreen extends StatefulWidget {
  const BrieShellScreen({super.key});

  @override
  State<BrieShellScreen> createState() => _BrieShellScreenState();
}

class _BrieShellScreenState extends State<BrieShellScreen> {
  final BrieStorageService _storageService = BrieStorageService();
  int _currentIndex = 1;
  BrieMode _selectedMode = BrieMode.allModes[0];
  BrieIndexedProject _project = BrieIndexedProject.empty;
  int _historyRevision = 0;
  int _chatResetRevision = 0;

  @override
  void initState() {
    super.initState();
    _loadSelectedMode();
  }

  Future<void> _loadSelectedMode() async {
    final modeKey = await _storageService.loadSelectedMode();
    if (!mounted) return;
    setState(() {
      _selectedMode = BrieMode.byKey(modeKey);
    });
  }

  Future<void> _selectMode(BrieMode mode, {bool openChat = true}) async {
    setState(() {
      _selectedMode = mode;
      if (openChat) _currentIndex = 1;
    });
    await _storageService.saveSelectedMode(mode.key);
  }

  void _setProject(BrieIndexedProject project) {
    setState(() {
      _project = project;
      _currentIndex = 2;
    });
  }

  void _clearProject() {
    setState(() {
      _project = BrieIndexedProject.empty;
    });
  }

  void _markHistoryChanged() {
    setState(() {
      _historyRevision += 1;
    });
  }

  Future<void> _clearChatEverywhere() async {
    await _storageService.clearMessages();
    setState(() {
      _chatResetRevision += 1;
      _historyRevision += 1;
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    final List<Widget> pages = [
      HomeScreen(onSelectMode: _selectMode),
      ChatScreen(
        key: ValueKey('chat-${_selectedMode.key}-$_chatResetRevision}'),
        initialMode: _selectedMode,
        project: _project,
        onMessagesChanged: _markHistoryChanged,
      ),
      DeveloperScreen(
        selectedMode: _selectedMode,
        project: _project,
        onSelectMode: _selectMode,
      ),
      ProjectsScreen(
        project: _project,
        onProjectIndexed: _setProject,
        onClearProject: _clearProject,
      ),
      ToolsScreen(onSelectMode: _selectMode),
      HistoryScreen(revision: _historyRevision),
      SettingsScreen(
        selectedMode: _selectedMode,
        onSelectMode: (mode) => _selectMode(mode, openChat: false),
        onClearChat: _clearChatEverywhere,
        project: _project,
        onClearProject: _clearProject,
      ),
    ];

    return Scaffold(
      body: IndexedStack(
        index: _currentIndex,
        children: pages,
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          border: Border(
            top: BorderSide(
              color: theme.colorScheme.outline,
              width: 0.5,
            ),
          ),
        ),
        child: NavigationBar(
          height: 72,
          backgroundColor: theme.colorScheme.surface,
          indicatorColor: theme.colorScheme.surfaceContainerHighest,
          selectedIndex: _currentIndex,
          onDestinationSelected: (index) {
            setState(() {
              _currentIndex = index;
            });
          },
          animationDuration: const Duration(milliseconds: 400),
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.home_outlined),
              selectedIcon: Icon(Icons.home_rounded),
              label: 'Home',
            ),
            NavigationDestination(
              icon: Icon(Icons.chat_outlined),
              selectedIcon: Icon(Icons.chat_rounded),
              label: 'Chat',
            ),
            NavigationDestination(
              icon: Icon(Icons.terminal_outlined),
              selectedIcon: Icon(Icons.terminal_rounded),
              label: 'Code',
            ),
            NavigationDestination(
              icon: Icon(Icons.folder_open_outlined),
              selectedIcon: Icon(Icons.folder_open_rounded),
              label: 'Projects',
            ),
            NavigationDestination(
              icon: Icon(Icons.construction_outlined),
              selectedIcon: Icon(Icons.construction_rounded),
              label: 'Tools',
            ),
            NavigationDestination(
              icon: Icon(Icons.history_outlined),
              selectedIcon: Icon(Icons.history_rounded),
              label: 'History',
            ),
            NavigationDestination(
              icon: Icon(Icons.settings_outlined),
              selectedIcon: Icon(Icons.settings_rounded),
              label: 'Settings',
            ),
          ],
        ),
      ),
    );
  }
}
