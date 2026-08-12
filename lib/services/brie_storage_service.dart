import 'dart:convert';
import 'dart:math';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/brie_message.dart';

class BrieStorageService {
  static const String _chatHistoryKey = 'brie_chat_history';
  static const String _darkModeKey = 'brie_dark_mode';
  static const String _apiTokenKey = 'brie_api_token';
  static const String _deviceIdKey = 'brie_device_id';
  static const String _selectedModeKey = 'brie_selected_mode';
  static const String _streamingEnabledKey = 'brie_streaming_enabled';
  static const int _maxStoredMessages = 200;

  Future<List<BrieMessage>> loadMessages() async {
    final prefs = await SharedPreferences.getInstance();
    final String? messagesJson = prefs.getString(_chatHistoryKey);
    if (messagesJson == null) return [];

    try {
      final decoded = jsonDecode(messagesJson);
      if (decoded is! List) return [];
      return decoded
          .whereType<Map<String, dynamic>>()
          .map(BrieMessage.fromJson)
          .toList();
    } catch (_) {
      await prefs.setString(
        '${_chatHistoryKey}_corrupt_${DateTime.now().millisecondsSinceEpoch}',
        messagesJson,
      );
      await prefs.remove(_chatHistoryKey);
      return [];
    }
  }

  Future<void> saveMessages(List<BrieMessage> messages) async {
    final prefs = await SharedPreferences.getInstance();
    final bounded = messages.length > _maxStoredMessages
        ? messages.sublist(messages.length - _maxStoredMessages)
        : messages;
    final String encoded = jsonEncode(bounded.map((m) => m.toJson()).toList());
    await prefs.setString(_chatHistoryKey, encoded);
  }

  Future<void> clearMessages() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_chatHistoryKey);
  }

  Future<bool> loadDarkMode() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_darkModeKey) ?? false;
  }

  Future<void> saveDarkMode(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_darkModeKey, value);
  }

  Future<String?> loadApiToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_apiTokenKey);
  }

  Future<void> saveApiToken(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_apiTokenKey, token);
  }

  Future<String> loadOrCreateDeviceId() async {
    final prefs = await SharedPreferences.getInstance();
    final existing = prefs.getString(_deviceIdKey);
    if (existing != null && existing.isNotEmpty) {
      return existing;
    }

    final random = Random.secure();
    final bytes = List<int>.generate(24, (_) => random.nextInt(256));
    final id = base64UrlEncode(bytes);
    await prefs.setString(_deviceIdKey, id);
    return id;
  }

  Future<String> loadSelectedMode() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_selectedModeKey) ?? 'general';
  }

  Future<void> saveSelectedMode(String modeKey) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_selectedModeKey, modeKey);
  }

  Future<bool> loadStreamingEnabled() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getBool(_streamingEnabledKey) ?? true;
  }

  Future<void> saveStreamingEnabled(bool value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_streamingEnabledKey, value);
  }

  Future<void> clearAll() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }
}
