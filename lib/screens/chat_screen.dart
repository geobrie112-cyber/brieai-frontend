import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../models/brie_message.dart';
import '../models/brie_mode.dart';
import '../models/brie_project_context.dart';
import '../services/brie_storage_service.dart';
import '../services/brie_api_service.dart';
import '../services/brie_project_index_service.dart';
import '../widgets/brie_message_bubble.dart';
import '../widgets/brie_input_bar.dart';
import '../widgets/brie_thinking_bubble.dart';

class ChatScreen extends StatefulWidget {
  final BrieMode initialMode;
  final BrieIndexedProject project;
  final VoidCallback? onMessagesChanged;

  const ChatScreen({
    super.key,
    required this.initialMode,
    this.project = BrieIndexedProject.empty,
    this.onMessagesChanged,
  });

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final List<BrieMessage> _messages = [];
  final TextEditingController _controller = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  final BrieStorageService _storageService = BrieStorageService();
  final BrieApiService _apiService = BrieApiService();
  final BrieProjectIndexService _projectIndexService =
      BrieProjectIndexService();
  late BrieMode _currentMode;
  bool _isThinking = false;
  String? _conversationId;
  String? _lastFailedText;
  String? _statusText;
  bool _streamingEnabled = true;
  String _streamingBuffer = '';

  @override
  void initState() {
    super.initState();
    _currentMode = widget.initialMode;
    _loadMessages();
    _loadSettings();
  }

  @override
  void didUpdateWidget(covariant ChatScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.initialMode.key != widget.initialMode.key) {
      setState(() {
        _currentMode = widget.initialMode;
      });
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    _scrollController.dispose();
    _apiService.dispose();
    super.dispose();
  }

  Future<void> _loadMessages() async {
    final messages = await _storageService.loadMessages();
    if (!mounted) return;
    setState(() {
      _messages.addAll(messages);
    });
    _scrollToBottom();
  }

  Future<void> _loadSettings() async {
    final streaming = await _storageService.loadStreamingEnabled();
    if (!mounted) return;
    setState(() {
      _streamingEnabled = streaming;
    });
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _sendMessage([String? presetText]) async {
    final text = (presetText ?? _controller.text).trim();
    if (text.isEmpty) return;

    _controller.clear();

    final userMessage = BrieMessage(
      role: BrieRole.user,
      text: text,
      createdAt: DateTime.now(),
    );

    setState(() {
      _messages.add(userMessage);
      _isThinking = true;
    });
    _scrollToBottom();

    await _storageService.saveMessages(_messages);
    widget.onMessagesChanged?.call();

    String aiReplyText;
    try {
      setState(() {
        _statusText = 'Connecting...';
      });
      final relevantChunks = widget.project.hasContext
          ? _projectIndexService.search(widget.project, text)
          : <BrieProjectChunk>[];

      if (_streamingEnabled) {
        aiReplyText = await _sendStreamingMessage(text, relevantChunks);
      } else {
        final reply = await _apiService.sendMessage(
          message: text,
          modeKey: _currentMode.key,
          conversationId: _conversationId,
          projectChunks: relevantChunks,
          conversationHistory: _messages,
        );
        _conversationId = reply.conversationId ?? _conversationId;
        aiReplyText = reply.asDisplayText();
      }
      _lastFailedText = null;
    } catch (error) {
      _lastFailedText = text;
      aiReplyText = 'Request failed.\n\nDetails: $error';
    }

    final aiMessage = BrieMessage(
      role: BrieRole.assistant,
      text: aiReplyText,
      createdAt: DateTime.now(),
    );

    if (mounted) {
      setState(() {
        _isThinking = false;
        _statusText = null;
        _messages.add(aiMessage);
        _streamingBuffer = '';
      });
      _scrollToBottom();
      await _storageService.saveMessages(_messages);
      widget.onMessagesChanged?.call();
    }
  }

  Future<String> _sendStreamingMessage(
      String text, List<BrieProjectChunk> relevantChunks) async {
    final buffer = StringBuffer();
    await for (final token in _apiService.sendMessageStream(
      message: text,
      modeKey: _currentMode.key,
      conversationId: _conversationId,
      projectChunks: relevantChunks,
      conversationHistory: _messages,
    )) {
      buffer.write(token);
      setState(() {
        _streamingBuffer = buffer.toString();
      });
      _scrollToBottom();
    }
    return buffer.toString();
  }

  void _clearChat() async {
    setState(() {
      _messages.clear();
    });
    await _storageService.clearMessages();
    widget.onMessagesChanged?.call();
  }

  void _retryLastFailed() {
    final failed = _lastFailedText;
    if (failed != null) {
      _sendMessage(failed);
    }
  }

  void _copyMessage(String text) {
    Clipboard.setData(ClipboardData(text: text));
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Copied to clipboard'),
        duration: Duration(seconds: 1),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(
        title: DropdownButtonHideUnderline(
          child: DropdownButton<BrieMode>(
            value: _currentMode,
            isDense: true,
            items: [
              for (final mode in BrieMode.allModes)
                DropdownMenuItem(
                  value: mode,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(mode.icon, size: 16),
                      const SizedBox(width: 8),
                      Text(mode.title),
                    ],
                  ),
                ),
            ],
            onChanged: (mode) {
              if (mode == null) return;
              setState(() {
                _currentMode = mode;
              });
              _storageService.saveSelectedMode(mode.key);
            },
          ),
        ),
        actions: [
          if (widget.project.hasContext)
            Tooltip(
              message: '${widget.project.name} indexed',
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: Icon(Icons.folder_open_rounded,
                    size: 20, color: theme.colorScheme.onSurfaceVariant),
              ),
            ),
          IconButton(
            icon: const Icon(Icons.delete_outline_rounded, size: 20),
            onPressed: () {
              showDialog(
                context: context,
                builder: (context) => AlertDialog(
                  title: const Text('Clear chat?'),
                  content: const Text('Delete all messages in this conversation.'),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: const Text('Cancel'),
                    ),
                    FilledButton(
                      onPressed: () {
                        _clearChat();
                        Navigator.pop(context);
                      },
                      style: FilledButton.styleFrom(
                        backgroundColor: theme.colorScheme.error,
                      ),
                      child: const Text('Clear'),
                    ),
                  ],
                ),
              );
            },
          ),
        ],
      ),
      body: Column(
        children: [
          if (_statusText != null)
            LinearProgressIndicator(
              minHeight: 2,
              color: theme.colorScheme.primary,
            ),
          if (_lastFailedText != null && !_isThinking)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
              color: theme.colorScheme.errorContainer,
              child: Row(
                children: [
                  Icon(Icons.error_outline_rounded,
                      size: 16, color: theme.colorScheme.onErrorContainer),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Last request failed',
                      style: TextStyle(
                        color: theme.colorScheme.onErrorContainer,
                        fontSize: 13,
                      ),
                    ),
                  ),
                  TextButton(
                    onPressed: _retryLastFailed,
                    child: const Text('Retry'),
                  ),
                  TextButton(
                    onPressed: () => setState(() => _lastFailedText = null),
                    child: const Text('Dismiss'),
                  ),
                ],
              ),
            ),
          Expanded(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 820),
                child: _messages.isEmpty && !_isThinking
                    ? _buildEmptyState()
                    : ListView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                        itemCount:
                            _messages.length + (_isThinking ? 1 : 0),
                        itemBuilder: (context, index) {
                          if (index == _messages.length) {
                            if (_streamingBuffer.isNotEmpty) {
                              return BrieMessageBubble(
                                message: BrieMessage(
                                  role: BrieRole.assistant,
                                  text: _streamingBuffer,
                                  createdAt: DateTime.now(),
                                ),
                                isStreaming: true,
                              );
                            }
                            return const BrieThinkingBubble();
                          }
                          return BrieMessageBubble(
                            message: _messages[index],
                            onCopy: () =>
                                _copyMessage(_messages[index].text),
                          );
                        },
                      ),
              ),
            ),
          ),
          Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 820),
              child: BrieInputBar(
                controller: _controller,
                onSend: () => _sendMessage(),
                enabled: !_isThinking,
                hintText: 'Message BRIE in ${_currentMode.title}',
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    final theme = Theme.of(context);
    final suggestions = [
      'Help me study',
      'Explain Flutter',
      'Make a plan',
      'Fix my code',
    ];

    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(
              color: theme.colorScheme.primary,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(
              Icons.auto_awesome_rounded,
              color: theme.colorScheme.onPrimary,
              size: 32,
            ),
          ),
          const SizedBox(height: 24),
          Text(
            'How can I help?',
            textAlign: TextAlign.center,
            style: theme.textTheme.headlineSmall?.copyWith(
              fontWeight: FontWeight.w700,
              letterSpacing: -0.3,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Ask anything or pick a suggestion below.',
            textAlign: TextAlign.center,
            style: theme.textTheme.bodyMedium?.copyWith(
              color: theme.colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 24),
          Wrap(
            alignment: WrapAlignment.center,
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final suggestion in suggestions)
                OutlinedButton(
                  onPressed: () => _sendMessage(suggestion),
                  child: Text(suggestion),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
