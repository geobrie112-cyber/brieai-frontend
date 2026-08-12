enum BrieIntent {
  greeting,
  studyHelp,
  solveQuestion,
  explainTopic,
  summarizeText,
  businessHelp,
  codeHelp,
  creativeHelp,
  pdfHelp,
  unknown
}

class BrieIntentDetector {
  static BrieIntent detect({
    required String message,
    required String modeKey,
  }) {
    final msg = message.toLowerCase();

    // Key-phrase detection
    if (msg.contains("hello") || msg.contains("hi ") || msg.contains("hey")) {
      return BrieIntent.greeting;
    }

    if (msg.contains("solve") ||
        msg.contains("calculate") ||
        msg.contains("answer") ||
        msg.contains("question")) {
      return BrieIntent.solveQuestion;
    }

    if (msg.contains("explain") ||
        msg.contains("teach") ||
        msg.contains("understand") ||
        msg.contains("what is")) {
      return BrieIntent.explainTopic;
    }

    if (msg.contains("summarize") ||
        msg.contains("summary") ||
        msg.contains("shorten")) {
      return BrieIntent.summarizeText;
    }

    // Mode-based preference
    switch (modeKey) {
      case 'study':
        return BrieIntent.studyHelp;
      case 'business':
        return BrieIntent.businessHelp;
      case 'code':
        return BrieIntent.codeHelp;
      case 'creative':
        return BrieIntent.creativeHelp;
      case 'pdf':
        return BrieIntent.pdfHelp;
      default:
        return BrieIntent.unknown;
    }
  }
}
