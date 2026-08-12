import 'package:flutter/material.dart';

class BrieMode {
  final String title;
  final String subtitle;
  final IconData icon;
  final String key;

  const BrieMode({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.key,
  });

  static const List<BrieMode> allModes = [
    BrieMode(
      title: 'General Assistant',
      subtitle: 'General assistant for any task',
      icon: Icons.auto_awesome,
      key: 'general',
    ),
    BrieMode(
      title: 'Coding Assistant',
      subtitle: 'Explain, fix, refactor, and test code',
      icon: Icons.code,
      key: 'code',
    ),
    BrieMode(
      title: 'Engineering Tutor',
      subtitle: 'Systems, architecture, debugging, and tradeoffs',
      icon: Icons.engineering,
      key: 'tutor',
    ),
    BrieMode(
      title: 'Study Mode',
      subtitle: 'Step-by-step learning help',
      icon: Icons.school,
      key: 'study',
    ),
    BrieMode(
      title: 'Business Mode',
      subtitle: 'Ideas, plans and marketing',
      icon: Icons.business_center,
      key: 'business',
    ),
    BrieMode(
      title: 'Creative Mode',
      subtitle: 'Captions, scripts and ideas',
      icon: Icons.brush,
      key: 'creative',
    ),
    BrieMode(
      title: 'Document Assistant',
      subtitle: 'Summarize and explain documents',
      icon: Icons.description,
      key: 'document',
    ),
    BrieMode(
      title: 'Web Research',
      subtitle: 'Retrieve current public information',
      icon: Icons.travel_explore,
      key: 'research',
    ),
  ];

  static BrieMode byKey(String key) {
    return allModes.firstWhere(
      (mode) => mode.key == key,
      orElse: () => allModes.first,
    );
  }
}
