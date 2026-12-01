// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// Pure-Dart unit tests for the report QR payload parser. No Firebase needed.
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/presentation/screens/qr_scanner_screen.dart';
import 'package:one_vizcaya/presentation/widgets/report_status_card.dart';

void main() {
  group('parseReportQr', () {
    test('parses a valid One Vizcaya report deep link', () {
      final result = parseReportQr(
          'onevizcaya://status?reportId=abc123&owner=uid9&category=Flood&status=solved');
      expect(result, isNotNull);
      expect(result!['reportId'], 'abc123');
      expect(result['owner'], 'uid9');
      expect(result['status'], 'solved');
    });

    test('trims surrounding whitespace', () {
      final result = parseReportQr('  onevizcaya://status?reportId=xyz  ');
      expect(result?['reportId'], 'xyz');
    });

    test('rejects a non-One-Vizcaya URL', () {
      expect(parseReportQr('https://example.com?reportId=abc'), isNull);
    });

    test('rejects the right scheme but wrong host', () {
      expect(parseReportQr('onevizcaya://profile?reportId=abc'), isNull);
    });

    test('rejects a payload with no reportId', () {
      expect(parseReportQr('onevizcaya://status?owner=uid9'), isNull);
    });

    test('rejects an empty reportId', () {
      expect(parseReportQr('onevizcaya://status?reportId='), isNull);
    });

    test('rejects arbitrary garbage', () {
      expect(parseReportQr('hello world'), isNull);
    });
  });

  group('reportQrPayload (item 15)', () {
    test('holds only the report and incident IDs', () {
      final payload = reportQrPayload('abc123', 'NV-BAM-20261130-A1B2C3');
      final parsed = parseReportQr(payload)!;
      expect(parsed.keys.toSet(), {'reportId', 'incidentId'});
      expect(parsed['reportId'], 'abc123');
      expect(parsed['incidentId'], 'NV-BAM-20261130-A1B2C3');
      expect(payload, isNot(contains('owner')));
      expect(payload, isNot(contains('gps')));
    });

    test('before the incident ID is assigned, only the report ID', () {
      expect(parseReportQr(reportQrPayload('abc123', null))!.keys, ['reportId']);
    });
  });
}
