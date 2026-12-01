// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/presentation/widgets/sign_in_help_sheet.dart';

void main() {
  testWidgets('Help explains sign-in, a missing SMS and the hotline', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: TextButton(
              onPressed: () => showSignInHelp(context),
              child: const Text('Help'),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('Help'));
    await tester.pumpAndSettle();

    expect(find.text('How sign-in works'), findsOneWidget);
    expect(find.text('No SMS yet?'), findsOneWidget);
    expect(find.text('Call PDRRMO · 0917 122 7150'), findsOneWidget);
  });
}
