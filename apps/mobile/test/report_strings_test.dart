// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

// The report flow in English, Tagalog and Ilocano (mobile review item 20):
// categories, severities, form messages, errors, success and status text.
import 'package:flutter_test/flutter_test.dart';
import 'package:one_vizcaya/core/l10n/app_strings.dart';
import 'package:one_vizcaya/domain/enums/report_category.dart';
import 'package:one_vizcaya/domain/enums/report_priority.dart';

const _reportFlowKeys = [
    'rpSendHow', 'rpModeOnline', 'rpModeOnlineSub', 'rpModeOffline', 'rpModeOfflineSub',
    'rpSmsUnavailable', 'rpSmsAvailable', 'rpSmsAlsoExplain', 'rpSmsAlsoButton',
    'rpSmsOpenFailed', 'rpCooldown', 'rpSignInToReport', 'rpUploadingPhoto',
    'rpSendFailed', 'rpSavedTitle', 'rpSavedBody', 'rpDroppedBody', 'rpSentTitle',
    'rpSentBody', 'rpReferenceLabel', 'rpReferencePending', 'rpPriorityIs',
    'rpPriorityRaised', 'rpGoMyReports', 'rpDone', 'rpLandmarkLabel', 'rpLandmarkHint',
    'rpWhereMissing', 'rpGpsAdded', 'rpGpsFailed', 'rpGpsAttached', 'rpSeverity',
    'rpBannerSavedOne', 'rpBannerSavedMany', 'rpBannerNotSentOne',
    'rpBannerNotSentMany', 'rpQueueTitle', 'rpQueueEmpty', 'rpQueueWaiting',
    'rpQueueNotSent', 'rpQueueNotSentHelp', 'rpCall', 'rpEdit', 'rpDelete', 'rpCallWho',
    'rpCallNote', 'rpDialerFailed', 'rpDeleteOneTitle', 'rpClearTitleOne',
    'rpClearTitleMany', 'rpDeleteBody', 'rpClearAll', 'rpEditingNote', 'rpPhotoStamped',
    'rpPhotoWithGps', 'rpPhotoNoGps', 'rpPhotoFromGallery', 'rpPhotoFailed',
    'rpPhotoProcessFailed', 'rpPickCategory', 'rpDescEmpty', 'rpDescTooShort',
    'rpRateStar', 'rpOpenPhoto', 'rpSearchLabel', 'rpTier_critical', 'rpTier_high',
    'rpTier_medium', 'rpTier_low', 'rpCategoryTitle', 'rpRequired',
    'rpPickCategoryInline', 'rpSearchHint', 'rpClearSearch', 'rpNoMatch',
    'rpNoMatchHelp', 'rpReportUnderOthers', 'rpMatchOne', 'rpMatchMany',
    'rpChangeCategory', 'rpChange', 'rpResidencyTitle', 'rpResidencyBody',
    'rpResidencyBanner', 'rpLater', 'rpVerifyNow', 'rpVerify', 'rpIdentityNote',
    'rpPhotoSheetTitle', 'rpPhotoCameraNote', 'rpPhotoGalleryNote', 'rpEvidenceTime',
    'rpQueuedSentOne', 'rpQueuedSentMany', 'rpStatus_reported', 'rpStatus_acknowledged',
    'rpStatus_underReview', 'rpStatus_ongoing', 'rpStatus_solved', 'rpStatus_archived',
    'rpStatus_closed', 'rpStep_reported', 'rpStep_acknowledged', 'rpStep_underReview',
    'rpStep_ongoing', 'rpStep_solved', 'rpProgressStep', 'rpProgressA11y',
    'rpClosedHeading', 'rpClosedBody', 'rpDisposition_false_report',
    'rpDisposition_duplicate', 'rpDisposition_incomplete', 'rpDisposition_unverifiable',
    'rpPriorityBanner', 'rpReportedOn', 'rpPhotoTagCamera', 'rpPhotoTagGallery',
    'rpRateResolution', 'rpFeedbackDone', 'rpShowQr', 'rpRateTitle', 'rpRating1',
    'rpRating2', 'rpRating3', 'rpRating4', 'rpRating5', 'rpRateComment', 'rpRateSubmit',
    'rpThanks', 'rpFeedbackSent', 'rpFeedbackFailed', 'rpQrTitle', 'rpQrHelp',
    'rpShare', 'rpSaveImage',
];

void main() {
  tearDown(() => oneVizcayaStateLang = 'English');

  test('every report-flow string exists in all three languages', () {
    for (final lang in ['English', 'Tagalog', 'Ilocano']) {
      for (final key in _reportFlowKeys) {
        final v = AppStrings.get(key, lang: lang);
        expect(v, isNot(key), reason: '$key missing in $lang');
        expect(v.trim(), isNotEmpty);
      }
    }
  });

  test('Tagalog and Ilocano are not just the English copied over', () {
    for (final key in _reportFlowKeys) {
      final en = AppStrings.get(key, lang: 'English');
      for (final lang in ['Tagalog', 'Ilocano']) {
        if (const ['rpModeOnlineSub', 'rpStatus_archived', 'rpVerify'].contains(key)) continue;
        expect(AppStrings.get(key, lang: lang), isNot(en), reason: '$key in $lang');
      }
    }
  });

  test('categories and severities show in the app language; records keep English', () {
    oneVizcayaStateLang = 'Tagalog';
    for (final c in ReportCategory.values) {
      expect(c.label, isNot(c.displayName), reason: c.name);
      expect(c.example, isNot(c.description), reason: c.name);
    }
    expect(ReportCategory.floodingOrSevereDrainageIssue.label, contains('Baha'));
    expect(ReportPriority.high.label, 'Mataas');
    // The stored value is unchanged (Firestore, console and Hub match on it).
    expect(ReportCategory.floodingOrSevereDrainageIssue.displayName,
        'Flooding / Severe Drainage Issue');
    oneVizcayaStateLang = 'Ilocano';
    expect(ReportCategory.floodingOrSevereDrainageIssue.label, contains('Layus'));
  });
}
