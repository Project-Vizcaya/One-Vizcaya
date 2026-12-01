// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Saved reports on the phone (mobile review items 5 and 18): a report the
// server refused for good is "Not sent" with Call / Edit / Delete, and
// deleting always asks first, saying how many unsent reports will be lost.
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/data/services/offline_queue_service.dart';
import 'package:one_vizcaya/data/services/report_submitter.dart';
import 'package:one_vizcaya/presentation/screens/report_problem_screen.dart';
import 'package:one_vizcaya/presentation/widgets/queued_reports_sheet.dart';
import 'package:shared_preferences/shared_preferences.dart';

Map<String, dynamic> _item(String id, {int attempts = 0}) => {
      'queueId': 'q$id',
      'reportId': id,
      'userId': 'u1',
      'category': 'Infrastructure & Roads',
      'description': 'Pothole $id on the barangay road',
      'location': 'Purok 1',
      'municipality': 'Bambang',
      'attempts': attempts,
    };

Widget _sheetHost(List<Map<String, dynamic>> queue) => MaterialApp(
      routes: {
        '/report': (c) => Scaffold(
              body: Text('REPORT FORM ${(ModalRoute.of(c)!.settings.arguments as Map)['editQueueItem']['reportId']}'),
            ),
      },
      home: Scaffold(body: QueuedReportsSheet(queue: queue)),
    );

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
        const MethodChannel('PonnamKarthik/fluttertoast'), (_) async => true);
  });

  group('queue: Not sent', () {
    test('a permanent refusal marks the report Not sent at once', () async {
      final q = OfflineQueueService();
      await q.enqueue(_item('r1'));
      await q.enqueue(_item('r2'));
      await q.recordFailedAttempt('qr1', 'permission-denied', permanent: true);
      await q.recordFailedAttempt('qr2', 'some glitch');
      final list = await q.getQueue();
      expect(OfflineQueueService.isNotSent(list[0]), isTrue);
      expect(OfflineQueueService.isNotSent(list[1]), isFalse);
      expect(OfflineQueueService.notSentCount.value, 1);
    });

    test('rules refusals are permanent; network trouble is not', () {
      expect(ReportSubmitter.isPermanentError(
          FirebaseException(plugin: 'cloud_firestore', code: 'permission-denied')), isTrue);
      expect(ReportSubmitter.isPermanentError(
          FirebaseException(plugin: 'cloud_firestore', code: 'unavailable')), isFalse);
    });

    test('discard removes only that report', () async {
      final q = OfflineQueueService();
      await q.enqueue(_item('r1'));
      await q.enqueue(_item('r2'));
      await q.discard('qr1');
      expect((await q.getQueue()).map((x) => x['reportId']), ['r2']);
    });
  });

  group('saved reports sheet', () {
    testWidgets('Not sent shows Call, Edit and Delete; waiting ones do not', (t) async {
      await t.pumpWidget(_sheetHost([_item('r1', attempts: 5), _item('r2')]));
      expect(find.text('Not sent'), findsOneWidget);
      expect(find.text('Waiting to send'), findsOneWidget);
      expect(find.text('Pending'), findsNothing);
      expect(find.text('Call'), findsOneWidget);
      expect(find.text('Edit'), findsOneWidget);
      expect(find.text('Delete'), findsOneWidget);
    });

    testWidgets('Call offers numbers and never dials by itself', (t) async {
      await t.pumpWidget(_sheetHost([_item('r1', attempts: 5)]));
      await t.tap(find.text('Call'));
      await t.pumpAndSettle();
      expect(find.text('Who do you want to call?'), findsOneWidget);
      expect(find.textContaining('09171227150'), findsOneWidget);
      expect(find.text('911'), findsOneWidget);
      expect(find.textContaining('Nothing is dialled until you press Call'), findsOneWidget);
    });

    testWidgets('Edit reopens the form with that report', (t) async {
      await t.pumpWidget(_sheetHost([_item('r1', attempts: 5)]));
      await t.tap(find.text('Edit'));
      await t.pumpAndSettle();
      expect(find.text('REPORT FORM r1'), findsOneWidget);
    });

    testWidgets('Clear asks first and says how many unsent reports go', (t) async {
      final q = OfflineQueueService();
      await q.enqueue(_item('r1'));
      await q.enqueue(_item('r2'));
      await t.pumpWidget(_sheetHost(await q.getQueue()));
      await t.tap(find.text('Delete all saved reports'));
      await t.pumpAndSettle();
      expect(find.text('Delete 2 unsent reports?'), findsOneWidget);
      await t.tap(find.text('Cancel'));
      await t.pumpAndSettle();
      expect(OfflineQueueService.count.value, 2);

      await t.tap(find.text('Delete all saved reports'));
      await t.pumpAndSettle();
      await t.tap(find.widgetWithText(FilledButton, 'Delete'));
      await t.pumpAndSettle();
      expect(OfflineQueueService.count.value, 0);
    });

    testWidgets('deleting one report asks first', (t) async {
      final q = OfflineQueueService();
      await q.enqueue(_item('r1', attempts: 5));
      await q.enqueue(_item('r2'));
      await t.pumpWidget(_sheetHost(await q.getQueue()));
      await t.tap(find.widgetWithText(TextButton, 'Delete'));
      await t.pumpAndSettle();
      expect(find.text('Delete this unsent report?'), findsOneWidget);
      await t.tap(find.widgetWithText(FilledButton, 'Delete'));
      await t.pumpAndSettle();
      expect((await q.getQueue()).map((x) => x['reportId']), ['r2']);
    });
  });

  testWidgets('Edit fills the form with the unsent report', (t) async {
    t.view.physicalSize = const Size(390, 6000);
    t.view.devicePixelRatio = 1.0;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(
      onGenerateRoute: (_) => MaterialPageRoute(
        settings: RouteSettings(arguments: {'editQueueItem': _item('r9', attempts: 5)}),
        builder: (_) => const ReportProblemScreen(),
      ),
    ));
    await t.pump(const Duration(seconds: 1));
    expect(find.textContaining('editing a report that was not sent'), findsOneWidget);
    expect(find.text('Pothole r9 on the barangay road'), findsOneWidget);
    expect(find.text('Purok 1'), findsOneWidget);
    expect(find.text('Severity: Medium'), findsOneWidget);
  });
}
