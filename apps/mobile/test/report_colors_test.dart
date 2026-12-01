// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Status and priority colours in the report flow reach 4.5:1 as text where
// they are drawn: on a wash of their own colour (chips, banners) or on the
// page, in light and dark mode (mobile review item 25).
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/theme/app_colors.dart';
import 'package:one_vizcaya/core/utils/color_utils.dart';
import 'package:one_vizcaya/domain/enums/report_priority.dart';

void main() {
  final colours = <String, Color>{
    for (final p in ReportPriority.values) 'priority ${p.name}': p.color,
    'status ongoing': Colors.orange.shade700,
    'status solved': Colors.green.shade700,
    'status reported': Colors.blue.shade700,
    'success': AppColors.success,
    'warning': AppColors.warning,
    'send-later choice': const Color(0xFF5C6BC0),
  };
  const surfaces = {
    'light': Colors.white,
    'light page': AppColors.background,
    'dark': AppColors.darkSurface,
    'dark high': AppColors.darkSurfaceHigh,
  };

  for (final c in colours.entries) {
    for (final s in surfaces.entries) {
      for (final alpha in [0.07, 0.1, 0.15, 0.22]) {
        test('${c.key} on its own ${alpha * 100}% wash over ${s.key}', () {
          final bg = Color.alphaBlend(c.value.withValues(alpha: alpha), s.value);
          final fg = ColorUtils.onOwnTint(c.value, s.value, alpha);
          expect(ColorUtils.contrast(fg, bg), greaterThanOrEqualTo(4.5));
        });
      }
    }
    for (final b in Brightness.values) {
      test('${c.key} as text on the page, ${b.name}', () {
        final fg = ColorUtils.readableAccent(c.value, b);
        final page = b == Brightness.dark ? AppColors.darkSurfaceHigh : AppColors.background;
        expect(ColorUtils.contrast(fg, page), greaterThanOrEqualTo(4.5));
      });
    }
  }
}
