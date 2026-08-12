import 'package:flutter_test/flutter_test.dart';

import 'package:brieai/services/brie_project_index_service.dart';

void main() {
  test('indexes pasted project files and excludes secrets', () {
    final service = BrieProjectIndexService();
    final project = service.indexPastedProject(
      projectName: 'BRIE',
      pastedText: '''
--- path: pubspec.yaml
name: brieai
--- path: lib/main.dart
void main() {
  runApp(const BrieAIApp());
}
--- path: .env
API_KEY=secret
''',
    );

    expect(project.framework, 'Flutter/Dart');
    expect(project.primaryLanguage, anyOf('Dart', 'Text'));
    expect(project.indexedFiles, 2);
    expect(project.chunks.any((chunk) => chunk.filePath == '.env'), isFalse);
  });

  test('retrieves relevant chunks for query', () {
    final service = BrieProjectIndexService();
    final project = service.indexPastedProject(
      projectName: 'BRIE',
      pastedText: '''
--- path: lib/chat.dart
class ChatScreen {
  void sendMessage() {}
}
--- path: lib/settings.dart
class SettingsScreen {}
''',
    );

    final chunks = service.search(project, 'send message chat');
    expect(chunks, isNotEmpty);
    expect(chunks.first.filePath, 'lib/chat.dart');
  });
}
