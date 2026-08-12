import 'brie_intent_detector.dart';
import 'brie_response_builder.dart';

class BrieBrainEngine {
  // TODO: connect BRIE Brain to a real AI model.
  // TODO: add document understanding.
  // TODO: add local knowledge packs.
  // TODO: add memory and personalization.
  // TODO: add backend brain API later.

  String generateReply({
    required String userMessage,
    required String modeKey,
  }) {
    // 1. Detect Intent
    final intent = BrieIntentDetector.detect(
      message: userMessage,
      modeKey: modeKey,
    );

    // 2. Build structured response
    return BrieResponseBuilder.build(
      userMessage: userMessage,
      modeKey: modeKey,
      intent: intent,
    );
  }
}
