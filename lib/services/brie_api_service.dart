import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/brie_message.dart';
import '../models/brie_project_context.dart';
import 'brie_storage_service.dart';

class BrieApiReply {
  const BrieApiReply({
    required this.reply,
    this.sources = const [],
    this.conversationId,
    this.route,
    this.isSafe = true,
    this.violations = const [],
  });

  final String reply;
  final List<BrieSource> sources;
  final String? conversationId;
  final String? route;
  final bool isSafe;
  final List<String> violations;

  String asDisplayText() {
    if (sources.isEmpty) return reply.trim();
    final sourceLines = sources.map((source) {
      return source.url.isEmpty
          ? '- ${source.title}'
          : '- ${source.title}: ${source.url}';
    }).join('\n');
    return '${reply.trim()}\n\nSources:\n$sourceLines';
  }
}

class BrieSource {
  const BrieSource({
    required this.title,
    required this.url,
    this.provider,
  });

  final String title;
  final String url;
  final String? provider;
}

class BrieApiService {
  BrieApiService({
    http.Client? client,
    BrieStorageService? storageService,
    this.baseUrl = const String.fromEnvironment(
      'BRIE_API_BASE_URL',
      defaultValue: 'https://brie-api.geobrie112.workers.dev',
    ),
  })  : _client = client ?? http.Client(),
        _storageService = storageService ?? BrieStorageService();

  final http.Client _client;
  final BrieStorageService _storageService;
  final String baseUrl;

  Future<BrieApiReply> sendMessage({
    required String message,
    required String modeKey,
    String? conversationId,
    List<BrieProjectChunk> projectChunks = const [],
    List<BrieMessage> conversationHistory = const [],
  }) async {
    final token = await _ensureSessionToken();
    final uri = Uri.parse('$baseUrl/v1/chat');

    final historyPayload = conversationHistory.length > 10
        ? conversationHistory.sublist(conversationHistory.length - 10)
        : conversationHistory;

    final response = await _client
        .post(
          uri,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer $token',
          },
          body: jsonEncode({
            'message': message,
            'mode': modeKey,
            if (conversationId != null) 'conversationId': conversationId,
            if (projectChunks.isNotEmpty)
              'projectContext': {
                'chunks': projectChunks.map((chunk) => chunk.toJson()).toList(),
              },
            if (historyPayload.isNotEmpty)
              'conversationHistory': historyPayload.map((msg) => {
                    'role': msg.role == BrieRole.user ? 'user' : 'assistant',
                    'content': msg.text,
                  }).toList(),
            'maxTokens': 160,
            'temperature': 0.2,
          }),
        )
        .timeout(const Duration(seconds: 20));

    final decoded = _decodeObject(response.body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final errorObject = decoded['error'];
      final error = errorObject is Map<String, dynamic>
          ? errorObject['message'] as String? ?? 'BRIE backend error'
          : decoded['error'] as String? ?? 'BRIE backend error';
      throw BrieApiException(error);
    }

    final reply = decoded['reply'] as String?;
    if (reply == null || reply.trim().isEmpty) {
      throw BrieApiException('BRIE returned an empty reply.');
    }

    final sources = decoded['sources'];
    final parsedSources = sources is List
        ? sources.whereType<Map<String, dynamic>>().map((source) {
            return BrieSource(
              title: source['title'] as String? ?? 'Source',
              url: source['url'] as String? ?? '',
              provider: source['provider'] as String?,
            );
          }).toList()
        : <BrieSource>[];

    final safety = decoded['safety'] as Map<String, dynamic>?;
    final isSafe = safety?['is_safe'] as bool? ?? true;
    final violations = (safety?['violations'] as List?)
            ?.whereType<String>()
            .toList() ??
        [];

    return BrieApiReply(
      reply: reply.trim(),
      sources: parsedSources,
      conversationId: decoded['conversationId'] as String?,
      route: decoded['route'] as String?,
      isSafe: isSafe,
      violations: violations,
    );
  }

  Stream<String> sendMessageStream({
    required String message,
    required String modeKey,
    String? conversationId,
    List<BrieProjectChunk> projectChunks = const [],
    List<BrieMessage> conversationHistory = const [],
  }) async* {
    final token = await _ensureSessionToken();
    final uri = Uri.parse('$baseUrl/v1/chat/stream');

    final historyPayload = conversationHistory.length > 10
        ? conversationHistory.sublist(conversationHistory.length - 10)
        : conversationHistory;

    final request = http.Request('POST', uri);
    request.headers.addAll({
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    });
    request.body = jsonEncode({
      'message': message,
      'mode': modeKey,
      if (conversationId != null) 'conversationId': conversationId,
      if (projectChunks.isNotEmpty)
        'projectContext': {
          'chunks': projectChunks.map((chunk) => chunk.toJson()).toList(),
        },
      if (historyPayload.isNotEmpty)
        'conversationHistory': historyPayload.map((msg) => {
              'role': msg.role == BrieRole.user ? 'user' : 'assistant',
              'content': msg.text,
            }).toList(),
      'maxTokens': 160,
      'temperature': 0.2,
    });

    final streamedResponse = await _client.send(request).timeout(const Duration(seconds: 30));
    final stream = streamedResponse.stream.transform(utf8.decoder);

    String buffer = '';
    await for (final chunk in stream) {
      buffer += chunk;
      final lines = buffer.split('\n');
      buffer = lines.removeLast();

      for (final line in lines) {
        if (line.startsWith('data: ')) {
          final data = line.substring(6).trim();
          if (data == '[DONE]') return;
          try {
            final parsed = jsonDecode(data);
            if (parsed is Map<String, dynamic>) {
              final token = parsed['token'] as String?;
              if (token != null) yield token;
            }
          } catch (_) {}
        }
      }
    }
  }

  Future<Map<String, dynamic>> loadBackendStatus() async {
    final response = await _client
        .get(Uri.parse('$baseUrl/health'))
        .timeout(const Duration(seconds: 12));
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw BrieApiException('Backend status check failed.');
    }
    return _decodeObject(response.body);
  }

  void dispose() {
    _client.close();
  }

  Future<String> _ensureSessionToken() async {
    final existing = await _storageService.loadApiToken();
    if (existing != null && existing.isNotEmpty) {
      return existing;
    }

    final deviceId = await _storageService.loadOrCreateDeviceId();
    final response = await _client
        .post(
          Uri.parse('$baseUrl/v1/sessions/anonymous'),
          headers: const {'Content-Type': 'application/json'},
          body: jsonEncode({'deviceId': deviceId}),
        )
        .timeout(const Duration(seconds: 12));
    final decoded = _decodeObject(response.body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final error = decoded['error'];
      if (error is Map<String, dynamic>) {
        throw BrieApiException(
            error['message'] as String? ?? 'Session failed.');
      }
      throw BrieApiException('Could not create BRIE session.');
    }
    final token = decoded['accessToken'] as String?;
    if (token == null || token.isEmpty) {
      throw BrieApiException('BRIE session response did not include a token.');
    }
    await _storageService.saveApiToken(token);
    return token;
  }

  Map<String, dynamic> _decodeObject(String body) {
    final decoded = jsonDecode(body);
    if (decoded is Map<String, dynamic>) {
      return decoded;
    }
    throw BrieApiException('BRIE returned an invalid response.');
  }
}

class BrieApiException implements Exception {
  BrieApiException(this.message);

  final String message;

  @override
  String toString() => message;
}
