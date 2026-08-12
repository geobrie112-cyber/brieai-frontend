class BrieLocalBrain {
  String reply({
    required String userMessage,
    required String modeKey,
  }) {
    // TODO: Connect a real AI backend (e.g., OpenAI, Gemini, or custom API) here.
    // For now, return demo responses based on the selected mode.

    switch (modeKey) {
      case 'study':
        return """I will teach this step by step:

1. Understand the question: Analyzing the core concept of "$userMessage".
2. Identify key idea/formula: We'll focus on the fundamental principles involved.
3. Work step by step: Breaking down the process into manageable parts.
4. Final answer: Synthesis of all steps into a clear conclusion.
5. Practice: Try applying this to a similar problem to reinforce learning.

Does this help you understand the topic better?""";

      case 'business':
        return """Here is a business-focused perspective on "$userMessage":

1. Business Idea: Refining the core value proposition.
2. Target Customer: Identifying who needs this solution most.
3. Offer: Crafting a compelling package for your market.
4. Marketing Message: How to communicate the benefits effectively.
5. Action Plan: Concrete next steps to launch or grow.

What part of this plan would you like to dive deeper into?""";

      case 'code':
        return """I've analyzed your code/request regarding "$userMessage":

1. Explain the error: It seems like a common logic or syntax pattern.
2. Locate the issue: The focus should be on the specific block handling this data.
3. Suggest fixed code: 
   ```
   // Example fix
   void main() {
     print('Solution implemented for: $userMessage');
   }
   ```
4. Testing steps: Verify the output against expected edge cases.

Would you like me to explain any specific part of this code?""";

      case 'creative':
        return """Let's get creative with "$userMessage":

1. Ideas: Multiple angles to approach this concept.
2. Captions: "Think smarter. Create faster with BRIE AI. ✨"
3. Scripts: A quick outline for a video or presentation.
4. Names: Catchy and memorable branding options.
5. Prompts: Specific instructions to generate even better content.

Which of these creative directions should we explore first?""";

      case 'pdf':
        return "PDF upload will be added next. For now, paste text from a document and BRIE will help summarize or explain it. Regarding your text: I can see you are asking about '$userMessage'. How can I help you analyze it?";

      case 'general':
      default:
        return "As your BRIE AI assistant, I've processed your request: '$userMessage'. I'm here to help you think smarter and create faster. Is there anything specific you'd like to explore further?";
    }
  }
}
