// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/theme/app_colors.dart';
import 'package:one_vizcaya/core/utils/color_utils.dart';
import 'package:one_vizcaya/presentation/screens/login_screen.dart';
import 'package:one_vizcaya/presentation/state/municipality_state.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  testWidgets(
    'the button says "Send code" and the helper sits under the field',
    (tester) async {
      await tester.pumpWidget(const MaterialApp(home: LoginScreen()));
      await tester.pumpAndSettle();

      expect(find.text('Send code'), findsOneWidget);
      expect(find.text('Log in'), findsNothing);
      // The field's own helper text, so it sits right under the box.
      expect(
        find.descendant(
          of: find.byType(TextFormField),
          matching: find.text("We'll text a 6-digit code to this number."),
        ),
        findsOneWidget,
      );
    },
  );

  for (final dark in [false, true]) {
    testWidgets('text and button colours reach 4.5:1 (dark: $dark)', (
      tester,
    ) async {
      final bg = dark ? AppColors.darkBackground : AppColors.background;
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData(
            colorScheme: ColorScheme.fromSeed(
              seedColor: const Color(0xFF4CAF50),
              brightness: dark ? Brightness.dark : Brightness.light,
            ),
            scaffoldBackgroundColor: bg,
          ),
          home: const LoginScreen(),
        ),
      );
      await tester.pumpAndSettle();

      Color textColor(String text) =>
          tester.widget<Text>(find.text(text)).style!.color!;
      for (final text in ['One Vizcaya', 'Isang Boses. Isang Vizcaya.']) {
        expect(
          ColorUtils.contrast(textColor(text), bg),
          greaterThanOrEqualTo(4.5),
          reason: text,
        );
      }

      ButtonStyle buttonStyle() => tester
          .widget<ElevatedButton>(
            find.widgetWithText(ElevatedButton, 'Send code'),
          )
          .style!;
      double buttonContrast() {
        final s = buttonStyle();
        return ColorUtils.contrast(
          s.foregroundColor!.resolve({})!,
          s.backgroundColor!.resolve({})!,
        );
      }

      expect(buttonContrast(), greaterThanOrEqualTo(4.5), reason: 'empty');
      await tester.enterText(find.byType(TextFormField), '0917 123 4567');
      await tester.pump();
      expect(buttonContrast(), greaterThanOrEqualTo(4.5), reason: 'valid');
    });
  }

  testWidgets('the language switch shows sign-in in Tagalog and Ilocano', (
    tester,
  ) async {
    SharedPreferences.setMockInitialValues({});
    addTearDown(() => oneVizcayaState.setLanguage('English'));
    await tester.pumpWidget(const MaterialApp(home: LoginScreen()));
    await tester.pumpAndSettle();

    await tester.tap(find.text('English'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Tagalog').last);
    await tester.pumpAndSettle();
    expect(find.text('Ipadala ang code'), findsOneWidget);
    expect(find.text('Numero ng mobile'), findsOneWidget);
    expect(oneVizcayaState.language.value, 'Tagalog');

    await tester.tap(find.text('Tagalog'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Ilocano').last);
    await tester.pumpAndSettle();
    expect(find.text('Ipatulod ti code'), findsOneWidget);
  });
}
