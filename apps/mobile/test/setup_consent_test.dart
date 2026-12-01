// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/presentation/widgets/setup_consent.dart';

void main() {
  const consent = 'I agree to the Privacy Policy (RA 10173).';

  Future<List<int>> pumpTile(WidgetTester tester, {required bool value}) async {
    final calls = <int>[]; // 1 = ticked, 0 = unticked, 2 = policy opened
    var current = value;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => ConsentTile(
              value: current,
              accent: const Color(0xFF207F20),
              onChanged: (v) => setState(() {
                current = v;
                calls.add(v ? 1 : 0);
              }),
              onOpenPolicy: () => calls.add(2),
            ),
          ),
        ),
      ),
    );
    return calls;
  }

  testWidgets('tapping the consent text ticks the box', (tester) async {
    final calls = await pumpTile(tester, value: false);
    await tester.tap(find.text(consent));
    await tester.pump();
    expect(calls, [1]);
    expect(
      tester.widget<CheckboxListTile>(find.byType(CheckboxListTile)).value,
      isTrue,
    );
  });

  testWidgets('box and text are one checkbox for a screen reader', (
    tester,
  ) async {
    final handle = tester.ensureSemantics();
    await pumpTile(tester, value: false);
    expect(
      tester.getSemantics(find.text(consent)),
      isSemantics(
        label: consent,
        hasCheckedState: true,
        isChecked: false,
        hasTapAction: true,
      ),
    );
    handle.dispose();
  });

  testWidgets('reading the policy does not tick the box', (tester) async {
    final calls = await pumpTile(tester, value: false);
    await tester.tap(find.text('Read the Privacy Policy'));
    await tester.pump();
    expect(calls, [2]);
  });

  test('the disabled button says what is missing, in screen order', () {
    expect(setupMissing(hasName: false, hasTown: false, agreed: false), [
      'setupNeedName',
      'setupNeedTown',
      'setupNeedConsent',
    ]);
    expect(setupMissing(hasName: true, hasTown: true, agreed: false), [
      'setupNeedConsent',
    ]);
    expect(setupMissing(hasName: true, hasTown: true, agreed: true), isEmpty);
  });

  testWidgets('the note lists each missing step', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: SetupMissingNote(
            missing: ['setupNeedTown', 'setupNeedConsent'],
          ),
        ),
      ),
    );
    expect(find.text('To continue:'), findsOneWidget);
    expect(find.text('•  Choose your municipality'), findsOneWidget);
    expect(
      find.text('•  Tick the box to agree to the Privacy Policy'),
      findsOneWidget,
    );
    expect(find.text('•  Enter your full name'), findsNothing);
  });
}
