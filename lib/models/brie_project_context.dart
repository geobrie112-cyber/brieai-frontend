class BrieProjectChunk {
  const BrieProjectChunk({
    required this.filePath,
    required this.language,
    required this.startLine,
    required this.endLine,
    required this.content,
    this.score = 0,
  });

  final String filePath;
  final String language;
  final int startLine;
  final int endLine;
  final String content;
  final double score;

  Map<String, dynamic> toJson() {
    return {
      'filePath': filePath,
      'language': language,
      'startLine': startLine,
      'endLine': endLine,
      'content': content,
      'score': score,
    };
  }

  BrieProjectChunk copyWith({double? score}) {
    return BrieProjectChunk(
      filePath: filePath,
      language: language,
      startLine: startLine,
      endLine: endLine,
      content: content,
      score: score ?? this.score,
    );
  }
}

class BrieIndexedProject {
  const BrieIndexedProject({
    required this.name,
    required this.framework,
    required this.primaryLanguage,
    required this.indexedFiles,
    required this.chunks,
  });

  final String name;
  final String framework;
  final String primaryLanguage;
  final int indexedFiles;
  final List<BrieProjectChunk> chunks;

  bool get hasContext => chunks.isNotEmpty;

  Map<String, dynamic> toContextJson(List<BrieProjectChunk> relevantChunks) {
    return {
      'projectName': name,
      'framework': framework,
      'primaryLanguage': primaryLanguage,
      'chunks': relevantChunks.map((chunk) => chunk.toJson()).toList(),
    };
  }

  static const empty = BrieIndexedProject(
    name: 'No project',
    framework: 'Unknown',
    primaryLanguage: 'Unknown',
    indexedFiles: 0,
    chunks: [],
  );
}
