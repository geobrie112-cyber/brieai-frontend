import '../models/brie_project_context.dart';

class BrieProjectIndexService {
  static const List<String> excludedSegments = [
    'build/',
    '.dart_tool/',
    '.git/',
    'node_modules/',
    'android/.gradle/',
    '.idea/',
    'coverage/',
  ];

  static final RegExp _blockedFilePattern = RegExp(
    r'\.(env|keystore|jks|p12|pfx|png|jpg|jpeg|gif|webp|ico|zip|gz|7z|exe|dll|so|dylib)$',
    caseSensitive: false,
  );

  BrieIndexedProject indexPastedProject({
    required String projectName,
    required String pastedText,
  }) {
    final files = _parseFiles(pastedText);
    final chunks = <BrieProjectChunk>[];
    final indexedPaths = <String>{};

    for (final entry in files.entries) {
      final path = _normalizePath(entry.key);
      final content = entry.value;
      if (path == null ||
          _shouldExclude(path) ||
          content.contains('\u0000') ||
          content.trim().isEmpty) {
        continue;
      }
      indexedPaths.add(path);
      chunks.addAll(_chunkFile(path, content));
    }

    return BrieIndexedProject(
      name: projectName.trim().isEmpty ? 'Pasted project' : projectName.trim(),
      framework: _detectFramework(indexedPaths),
      primaryLanguage: _detectPrimaryLanguage(chunks),
      indexedFiles: indexedPaths.length,
      chunks: chunks,
    );
  }

  List<BrieProjectChunk> search(
    BrieIndexedProject project,
    String query, {
    int limit = 8,
  }) {
    final queryTokens = _tokens(query);
    if (queryTokens.isEmpty) {
      return project.chunks.take(limit).toList();
    }

    final scored = project.chunks.map((chunk) {
      final contentTokens = _tokens('${chunk.filePath} ${chunk.content}');
      final overlap =
          queryTokens.where((token) => contentTokens.contains(token)).length;
      final score = overlap / contentTokens.length.clamp(1, 999999);
      return chunk.copyWith(score: score);
    }).where((chunk) {
      return chunk.score > 0;
    }).toList()
      ..sort((a, b) => b.score.compareTo(a.score));

    return scored.take(limit).toList();
  }

  Map<String, String> _parseFiles(String pastedText) {
    final lines = pastedText.split(RegExp(r'\r?\n'));
    final files = <String, StringBuffer>{};
    var currentPath = 'pasted_code.txt';

    for (final line in lines) {
      final marker = _pathFromMarker(line);
      if (marker != null) {
        currentPath = marker;
        files.putIfAbsent(currentPath, StringBuffer.new);
        continue;
      }
      files.putIfAbsent(currentPath, StringBuffer.new).writeln(line);
    }

    return {
      for (final entry in files.entries) entry.key: entry.value.toString(),
    };
  }

  String? _pathFromMarker(String line) {
    final trimmed = line.trim();
    final patterns = [
      RegExp(r'^---\s*path:\s*(.+)$', caseSensitive: false),
      RegExp(r'^//\s*path:\s*(.+)$', caseSensitive: false),
      RegExp(r'^#\s*path:\s*(.+)$', caseSensitive: false),
      RegExp(r'^file:\s*(.+)$', caseSensitive: false),
    ];
    for (final pattern in patterns) {
      final match = pattern.firstMatch(trimmed);
      if (match != null) {
        return match.group(1)?.trim();
      }
    }
    return null;
  }

  List<BrieProjectChunk> _chunkFile(String path, String content) {
    final lines = content.split(RegExp(r'\r?\n'));
    final language = _detectLanguage(path);
    const chunkSize = 80;
    const overlap = 12;
    final chunks = <BrieProjectChunk>[];

    for (var start = 0; start < lines.length; start += chunkSize - overlap) {
      final slice = lines.skip(start).take(chunkSize).toList();
      final text = slice.join('\n').trimRight();
      if (text.trim().isEmpty) continue;
      chunks.add(
        BrieProjectChunk(
          filePath: path,
          language: language,
          startLine: start + 1,
          endLine: start + slice.length,
          content: text.length > 6000 ? text.substring(0, 6000) : text,
        ),
      );
    }
    return chunks;
  }

  String? _normalizePath(String path) {
    final cleaned = path.replaceAll('\\', '/').replaceFirst(RegExp(r'^/+'), '');
    if (cleaned.isEmpty || cleaned.contains('..')) {
      return null;
    }
    return cleaned.length > 240 ? cleaned.substring(0, 240) : cleaned;
  }

  bool _shouldExclude(String path) {
    final lower = path.toLowerCase();
    if (excludedSegments.any(lower.contains)) {
      return true;
    }
    return _blockedFilePattern.hasMatch(lower);
  }

  String _detectLanguage(String path) {
    final lower = path.toLowerCase();
    if (lower.endsWith('.dart')) return 'Dart';
    if (lower.endsWith('.py')) return 'Python';
    if (lower.endsWith('.js')) return 'JavaScript';
    if (lower.endsWith('.ts')) return 'TypeScript';
    if (lower.endsWith('.html')) return 'HTML';
    if (lower.endsWith('.css')) return 'CSS';
    if (lower.endsWith('.java')) return 'Java';
    if (lower.endsWith('.kt')) return 'Kotlin';
    if (lower.endsWith('.c')) return 'C';
    if (lower.endsWith('.cpp') ||
        lower.endsWith('.cc') ||
        lower.endsWith('.h')) {
      return 'C++';
    }
    if (lower.endsWith('.cs')) return 'C#';
    if (lower.endsWith('.sql')) return 'SQL';
    if (lower.endsWith('.json')) return 'JSON';
    return 'Text';
  }

  String _detectFramework(Set<String> paths) {
    final joined = paths.join('\n').toLowerCase();
    if (joined.contains('pubspec.yaml') || joined.contains('.dart')) {
      return 'Flutter/Dart';
    }
    if (joined.contains('package.json')) return 'JavaScript/Node';
    if (joined.contains('requirements.txt') ||
        joined.contains('pyproject.toml')) {
      return 'Python';
    }
    if (joined.contains('build.gradle') || joined.contains('.kt')) {
      return 'Android/Kotlin';
    }
    return 'Unknown';
  }

  String _detectPrimaryLanguage(List<BrieProjectChunk> chunks) {
    final counts = <String, int>{};
    for (final chunk in chunks) {
      counts[chunk.language] = (counts[chunk.language] ?? 0) + 1;
    }
    if (counts.isEmpty) return 'Unknown';
    return counts.entries.reduce((a, b) => a.value >= b.value ? a : b).key;
  }

  Set<String> _tokens(String value) {
    return value
        .toLowerCase()
        .replaceAll(RegExp(r'[^a-z0-9_]+'), ' ')
        .split(RegExp(r'\s+'))
        .where((token) => token.length > 2)
        .toSet();
  }
}
