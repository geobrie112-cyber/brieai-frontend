import 'brie_intent_detector.dart';
import 'brie_knowledge_base.dart';

class BrieResponseBuilder {
  static String build({
    required String userMessage,
    required String modeKey,
    required BrieIntent intent,
  }) {
    if (intent == BrieIntent.greeting) {
      return "Hello! I am BRIE AI. ${BrieKnowledgeBase.tagline}\n\n${BrieKnowledgeBase.identity}\n\nHow can I help you today?";
    }

    switch (modeKey) {
      case 'study':
        return _buildStudyResponse(userMessage);
      case 'business':
        return _buildBusinessResponse(userMessage);
      case 'code':
        return _buildCodeResponse(userMessage);
      case 'creative':
        return _buildCreativeResponse(userMessage);
      case 'pdf':
        return _buildPdfResponse(userMessage);
      default:
        return _buildGeneralResponse(userMessage);
    }
  }

  static String _buildStudyResponse(String message) {
    return """I will help you step by step.

**What the question is asking:** 
Analyzing your request about "$message" to identify the core problem.

**Key idea:** 
The fundamental concept involved here is focused on building a deep understanding of the topic.

**Step-by-step method:**
1. Identify the given information and the goal.
2. Select the appropriate formula or logical framework.
3. Execute the steps logically.
4. Verify the result.

**Final guidance:** 
Understanding the principles is more important than just getting the answer.

**Practice tip:** 
Try explaining this concept to someone else to solidify your knowledge.""";
  }

  static String _buildBusinessResponse(String message) {
    return """Here is your business structured response:

**Business idea:** 
Developing a strategy for "$message" that stands out in the market.

**Target customer:** 
The specific group of people who face the problem you are solving.

**Offer:** 
A unique value proposition that makes your solution irresistible.

**Marketing message:** 
"Think smarter. Create faster. Achieve more with this solution."

**Next action:** 
Validate your assumptions by talking to at least five potential customers.""";
  }

  static String _buildCodeResponse(String message) {
    return """Code Helper analysis for "$message":

**What the issue may be:** 
Potential logical error, syntax mistake, or unhandled edge case in the code.

**Where to check:** 
Inspect the specific function handling the data input and the error boundary.

**Suggested fix:** 
```dart
// Example of a robust implementation
void handleRequest(dynamic input) {
  if (input == null) return;
  // Your fix here
  print("Processing: \$input");
}
```

**Testing step:** 
Run the updated code with both valid and invalid inputs to ensure stability.""";
  }

  static String _buildCreativeResponse(String message) {
    return """Creative direction for "$message":

**Idea direction:** 
Exploring a futuristic and minimal aesthetic for this concept.

**Content options:** 
Catchy slogans, short-form video scripts, or high-impact social media posts.

**Best version:** 
"BRIE AI: Your intelligence, amplified."

**How to improve it:** 
Inject more brand personality and use stronger action verbs.""";
  }

  static String _buildPdfResponse(String message) {
    return """PDF Assistant is ready.

**Notice:** PDF upload support will be added later. For now, please paste the text you want me to analyze.

**Capabilities:** 
BRIE can summarize, explain, extract questions, and create notes from your document text.

Regarding your query "$message": Paste the document content here, and I will help you process it immediately.""";
  }

  static String _buildGeneralResponse(String message) {
    return "As BRIE AI, I've processed your request: \"$message\". I am designed to help with study, business, coding, and creativity. Would you like to select a specific mode for more specialized assistance?";
  }
}
