import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:brieai/app/brie_ai_app.dart';

void main() {
  testWidgets('Brie AI App smoke test', (WidgetTester tester) async {
    SharedPreferences.setMockInitialValues({});

    // Build our app and trigger a frame.
    await tester.pumpWidget(const BrieAIApp());
    await tester.pumpAndSettle();

    expect(find.text('General Assistant'), findsWidgets);
    expect(find.text('Developer'), findsWidgets);
    expect(find.text('Projects'), findsWidgets);
  });
}
