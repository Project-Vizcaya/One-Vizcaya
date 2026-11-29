// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import '../models/problem_report.dart';
import '../enums/handling_level.dart';

abstract class ReportRepository {
  /// Writes a report and its acknowledgement receipt.
  ///
  /// [docId]: a document id chosen before the first attempt, so a retry (or
  /// Firestore's own offline sync) writes the SAME report instead of a second
  /// one. [originalReportedAt]: for a report filed while offline, the time the
  /// citizen actually filed it (otherwise the server time is used).
  Future<String> submitReport(ProblemReport report, String userId,
      {String? docId, DateTime? originalReportedAt});
  Stream<List<ProblemReport>> getUserReports(
    String userId,
    String municipality,
  );

  /// Admin: Get ALL reports across ALL users for a specific municipality
  Stream<List<ProblemReport>> getAllMunicipalityReports(String municipality);

  // Reports within a single barangay of a municipality — used to scope a
  // Barangay admin's dashboard to their own barangay.
  Stream<List<ProblemReport>> getBarangayReports(
    String municipality,
    String barangay,
  );

  /// Provincial Admin: Get ALL reports across ALL municipalities
  Stream<List<ProblemReport>> getAllProvincialReports();

  /// Admin: Update the status of a report (requires the userId who owns it)
  /// 'solved' needs [resolutionNote] (10-1000 chars) and is accepted by
  /// firestore.rules only from 'ongoing' (lifecycle, P3).
  Future<void> updateReportStatus(String userId, String reportId, String newStatus,
      {String? resolutionNote});

  /// Admin: Escalate a report to provincial level
  Future<void> escalateToProvince(String userId, String reportId);

  /// Admin: Transfer a report to a specific administrative tier
  /// (Barangay, Municipal, Provincial, or Region II).
  Future<void> transferToLevel(
      String userId, String reportId, HandlingLevel level);

  /// Provincial Admin: Permanently delete a report
  /// Deletes a report through the deleteReportWithReason Cloud Function,
  /// which checks the caller, requires [reason] (5+ characters) and records
  /// who deleted it. Direct client deletes are refused by firestore.rules.
  Future<void> deleteReport(String userId, String reportId, String reason);

  /// Admin: Flag or unflag a report as suspicious
  Future<void> flagReport(String userId, String reportId, bool isFlagged);

  /// Closes a report WITHOUT action (PDRRMO §8), recording the disposition,
  /// a reason, the acting admin and the server time. [disposition] is one of
  /// false_report | duplicate | incomplete | unverifiable.
  Future<void> closeWithDisposition(String userId, String reportId,
      String disposition, String reason, {String? duplicateOf});

  /// Re-opens a closed report into the queue, attributed to the acting admin.
  Future<void> reopenReport(String userId, String reportId);

  /// Records that a report was referred to a named office (P2), stamped with
  /// the acting admin and the server time; audited by auditReportReferral.
  /// [officeType] is a key of ReportReferral.officeTypes.
  Future<void> referToOffice(String userId, String reportId,
      {required String officeType,
      required String officeName,
      String contact = '',
      String note = ''});
}
