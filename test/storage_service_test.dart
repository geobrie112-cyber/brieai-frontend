import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:brieai/models/brie_message.dart';
import 'package:brieai/services/brie_storage_service.dart';

void main() {
  test('recovers safely from corrupted chat JSON', () async {
    SharedPreferences.setMockInitialValues({
      'brie_chat_history': '{bad json',
    });
    final storage = BrieStorageService();
    final messages = await storage.loadMessages();
    expect(messages, isEmpty);
  });

  test('bounds saved messages', () async {
    SharedPreferences.setMockInitialValues({});
    final storage = BrieStorageService();
    final messages = List.generate(
      220,
      (index) => BrieMessage(
        role: BrieRole.user,
        text: 'message $index',
        createdAt: DateTime(2026, 1, 1),
      ),
    );
    await storage.saveMessages(messages);
    final loaded = await storage.loadMessages();
    expect(loaded.length, 200);
    expect(loaded.first.text, 'message 20');
  });
}
