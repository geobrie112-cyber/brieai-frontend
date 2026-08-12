class BrieKnowledgeBase {
  static const String identity =
      "BRIE AI is a free intelligent assistant for study, business, coding, creativity, and document help.";
  static const String tagline = "Think smarter. Create faster.";

  static const Map<String, String> modeRules = {
    'study':
        "Follow a pedagogical approach: Explain the goal, provide key concepts, offer a step-by-step method, and give a practice tip.",
    'business':
        "Focus on market viability: Define the idea, identify the target customer, craft the offer, suggest marketing, and outline next steps.",
    'code':
        "Technical focus: Identify potential issues, suggest specific check areas, provide fixed code, and explain testing steps.",
    'creative':
        "Inspiration focus: Provide idea directions, content options, select the best version, and suggest improvements.",
    'pdf':
        "Document focus: Inform that upload is coming soon. Focus on summarizing, explaining, and extracting notes from pasted text.",
  };

  static const List<String> supportedModes = [
    "Ask BRIE",
    "Study Mode",
    "PDF Assistant",
    "Business Mode",
    "Code Helper",
    "Creative Mode"
  ];
}
