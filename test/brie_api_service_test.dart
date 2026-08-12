import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:brieai/services/brie_api_service.dart';
import 'package:brieai/services/brie_storage_service.dart';

void main() {
  test('creates anonymous session and sends authenticated chat', () async {
    SharedPreferences.setMockInitialValues({});
    final requests = <http.Request>[];
    final client = MockClient((request) async {
      requests.add(request);
      if (request.url.path == '/v1/sessions/anonymous') {
        return http.Response(
          jsonEncode({'accessToken': 'test-token'}),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      if (request.url.path == '/v1/chat') {
        expect(request.headers['Authorization'], 'Bearer test-token');
        return http.Response(
          jsonEncode({
            'reply': 'Hello from BRIE',
            'sources': [],
            'conversationId': 'conversation-1',
            'route': 'direct',
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      }
      return http.Response('{}', 404);
    });

    final service = BrieApiService(
      client: client,
      storageService: BrieStorageService(),
      baseUrl: 'https://brie.local',
    );
    addTearDown(service.dispose);

    final reply = await service.sendMessage(
      message: 'hello',
      modeKey: 'general',
    );

    expect(reply.reply, 'Hello from BRIE');
    expect(reply.conversationId, 'conversation-1');
    expect(requests.map((request) => request.url.path), [
      '/v1/sessions/anonymous',
      '/v1/chat',
    ]);
  });
}
