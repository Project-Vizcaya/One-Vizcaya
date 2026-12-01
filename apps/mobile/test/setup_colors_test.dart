// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// The setup screen in every town colour, light and dark (mobile review 22):
// Bagabag, Kasibu, Villaverde and Aritao were white on a light town colour.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/constants/app_constants.dart';
import 'package:one_vizcaya/core/theme/app_colors.dart';
import 'package:one_vizcaya/core/utils/color_utils.dart';
import 'package:one_vizcaya/presentation/screens/setup_screen.dart';

void main() {
  final cases = {
    Brightness.light: (AppColors.background, AppColors.surface),
    Brightness.dark: (AppColors.darkBackground, AppColors.darkSurfaceHigh),
  };

  test('town accent reads on the tinted page and inside the fields', () {
    AppConstants.municipalityThemes.forEach((town, t) {
      final colour = t['appBarColor'] as Color;
      cases.forEach((brightness, surfaces) {
        final (background, field) = surfaces;
        final page = Color.lerp(background, colour, 0.05)!;
        final accent = setupAccent(colour, page, brightness);
        expect(
          ColorUtils.contrast(accent, page),
          greaterThanOrEqualTo(4.5),
          reason: '$town $brightness on page',
        );
        expect(
          ColorUtils.contrast(accent, field),
          greaterThanOrEqualTo(4.5),
          reason: '$town $brightness in field',
        );
        expect(
          ColorUtils.contrast(ColorUtils.readableTextOn(accent), accent),
          greaterThanOrEqualTo(4.5),
          reason: '$town $brightness checkbox tick',
        );
      });
    });
  });
}
