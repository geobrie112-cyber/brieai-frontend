enum BrieRole { user, assistant }

class BrieMessage {
  final BrieRole role;
  final String text;
  final DateTime createdAt;

  BrieMessage({
    required this.role,
    required this.text,
    required this.createdAt,
  });

  Map<String, dynamic> toJson() {
    return {
      'role': role.index,
      'text': text,
      'createdAt': createdAt.toIso8601String(),
    };
  }

  factory BrieMessage.fromJson(Map<String, dynamic> json) {
    final roleIndex = json['role'] is int ? json['role'] as int : 0;
    final safeRole = roleIndex >= 0 && roleIndex < BrieRole.values.length
        ? BrieRole.values[roleIndex]
        : BrieRole.user;
    final createdAtText = json['createdAt'] as String?;
    return BrieMessage(
      role: safeRole,
      text: json['text'] as String? ?? '',
      createdAt: createdAtText == null
          ? DateTime.now()
          : DateTime.tryParse(createdAtText) ?? DateTime.now(),
    );
  }
}
