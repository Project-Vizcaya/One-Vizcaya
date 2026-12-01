// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:image_picker/image_picker.dart';
import 'dart:io';

import '../../core/constants/app_constants.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_colors.dart';
import '../../core/utils/toast_utils.dart';
import '../../domain/enums/report_category.dart';
import '../../domain/enums/report_priority.dart';
import '../../data/services/geolocator_service.dart';
import '../../data/services/geo_stamp_service.dart';
import '../../data/services/offline_queue_service.dart';
import '../../data/services/report_cooldown.dart';
import '../../data/services/report_submitter.dart';
import '../../core/utils/connectivity_probe.dart';
import '../state/municipality_state.dart';
import '../../core/utils/color_utils.dart';
import '../widgets/call_first_strip.dart';
import '../widgets/report_outcome_dialog.dart';

class ReportProblemScreen extends StatefulWidget {
  const ReportProblemScreen({super.key, this.locationService});

  /// Replaces the device GPS in widget tests.
  @visibleForTesting
  final GeolocatorService? locationService;

  /// The SMS text: what staff need, plus the reference shared with the
  /// report saved in the app so the two are linked, not handled twice.
  @visibleForTesting
  static String smsBodyFor(Map<String, dynamic> item) {
    final lat = item['latitude'], lng = item['longitude'];
    final barangay = item['barangay'] as String?;
    return [
      'One Vizcaya report. Ref: ${item['reportId']}',
      'Town: ${item['municipality']}',
      if (barangay != null && barangay.isNotEmpty) 'Barangay: $barangay',
      'Category: ${item['category']}',
      'Location: ${item['location']}',
      if (lat is num && lng is num)
        'GPS: ${lat.toStringAsFixed(5)}, ${lng.toStringAsFixed(5)}',
      'Details: ${item['description']}',
      'The same report (same Ref) is saved in the app and will also arrive '
          'online. Please treat them as one.',
    ].join('\n');
  }

  /// What the toast says after a photo is attached: it mentions GPS only
  /// when a GPS point was actually recorded with the photo.
  @visibleForTesting
  static String photoToastKey(
      {required bool camera, required bool stamped, required bool hasGps}) {
    if (!camera) return 'rpPhotoFromGallery';
    if (stamped) return 'rpPhotoStamped';
    return hasGps ? 'rpPhotoWithGps' : 'rpPhotoNoGps';
  }

  @override
  _ReportProblemScreenState createState() => _ReportProblemScreenState();
}

class _ReportProblemScreenState extends State<ReportProblemScreen> {
  // Description length policy: a citizen must write enough to be actionable
  // (min) but is kept concise so emergency reports don't create long queues
  // (soft max). Characters typed beyond the max are shown struck-through in
  // red so the reporter can trim before submitting.
  static const int _descMin = 30;
  static const int _descMax = 75;

  final _formKey = GlobalKey<FormState>();
  ReportCategory? _selectedCategory;
  bool _categoryError = false;
  final _descriptionController =
      _LimitHighlightTextEditingController(limit: _descMax);
  final _locationController = TextEditingController();
  // Proxy reporting (P3): filing for a resident without a smartphone.
  bool _forSomeoneElse = false;
  final _proxyName = TextEditingController();
  final _proxyContact = TextEditingController();
  final _proxyRelationship = TextEditingController();
  String? _selectedBarangay;
  bool _isOffline = false;
  bool _isGettingLocation = false;
  bool _isSubmitting = false;
  // GPS point attached with "Attach GPS". Kept apart from the typed
  // landmark: attaching GPS never overwrites what the resident wrote.
  double? _gpsLat;
  double? _gpsLng;

  late final GeolocatorService _geolocatorService =
      widget.locationService ?? GeolocatorService();
  final ImagePicker _imagePicker = ImagePicker();

  File? _selectedImage;
  // Metadata captured when photo is taken
  DateTime? _photoTimestamp;
  double? _photoLatitude;
  double? _photoLongitude;
  // 'camera' (live capture, GPS-stamped) or 'gallery' (unverified) — lets
  // admins instantly trust the evidence.
  String? _photoSource;
  // The picker's (and the GPS stamp's) copies are the app's own temporary
  // files and are deleted when no longer needed. A photo reopened from a
  // saved report is that report's copy: not temporary.
  bool _photoIsTemp = false;

  // A "Not sent" report reopened with Edit (Home → saved reports).
  Map<String, dynamic>? _editing;
  bool _readArgs = false;

  // Residency gate (Option 3). Default 'grandfathered' so existing users (no
  // status field) are never blocked; only a confirmed 'unverified' status gates.
  String _residencyStatus = 'grandfathered';
  bool get _residencyBlocked => _residencyStatus == 'unverified';

  @override
  void initState() {
    super.initState();
    _loadResidency();
    // Start in offline mode when there is genuinely no connection, instead of
    // letting the reporter submit "online" into a dead network.
    ConnectivityProbe.isOnline().then((online) {
      if (mounted && !online) setState(() => _isOffline = true);
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_readArgs) return;
    _readArgs = true;
    final args = ModalRoute.of(context)?.settings.arguments;
    if (args is Map && args['editQueueItem'] is Map) {
      _prefill(Map<String, dynamic>.from(args['editQueueItem'] as Map));
    }
  }

  /// Fills the form from a saved report that could not be sent (Edit).
  void _prefill(Map<String, dynamic> item) {
    _editing = item;
    _selectedCategory =
        ReportCategory.fromString(item['category'] as String? ?? '');
    _descriptionController.text = item['description'] as String? ?? '';
    _locationController.text = item['location'] as String? ?? '';
    _selectedBarangay = item['barangay'] as String?;
    _gpsLat = (item['latitude'] as num?)?.toDouble();
    _gpsLng = (item['longitude'] as num?)?.toDouble();
    final photo = item['photoPath'] as String?;
    if (photo != null && File(photo).existsSync()) {
      _selectedImage = File(photo);
      _photoIsTemp = false;
      _photoSource = item['photoSource'] as String?;
      _photoTimestamp =
          DateTime.tryParse(item['photoTimestamp'] as String? ?? '');
      _photoLatitude = (item['photoLatitude'] as num?)?.toDouble();
      _photoLongitude = (item['photoLongitude'] as num?)?.toDouble();
    }
    final onBehalf = item['onBehalfOf'];
    if (onBehalf is Map) {
      _forSomeoneElse = true;
      _proxyName.text = '${onBehalf['name'] ?? ''}';
      _proxyContact.text = '${onBehalf['contact'] ?? ''}';
      _proxyRelationship.text = '${onBehalf['relationship'] ?? ''}';
    }
  }

  /// After an edited report was sent or saved again: the old saved copy and
  /// its photo go (enqueue already replaced it when the report id matches).
  Future<void> _dropEditedOriginal(Map<String, dynamic> item) async {
    final old = _editing;
    if (old == null) return;
    _editing = null;
    if (old['photoPath'] != item['photoPath']) {
      await OfflineQueueService.deletePhoto(old);
    }
    if (old['queueId'] != item['queueId']) {
      await OfflineQueueService().remove(old['queueId'] as String);
    }
  }

  /// Deletes the picker's temporary copy of the current photo, if it is one.
  void _discardTempPhoto() {
    final f = _photoIsTemp ? _selectedImage : null;
    _photoIsTemp = false;
    if (f == null) return;
    try {
      if (f.existsSync()) f.deleteSync();
    } catch (_) {/* best effort */}
  }

  Future<void> _loadResidency() async {
    try {
      final uid = FirebaseAuth.instance.currentUser?.uid;
      if (uid == null) return;
      final doc =
          await FirebaseFirestore.instance.collection('users').doc(uid).get();
      final s = doc.data()?['residencyStatus'] as String?;
      if (mounted && s != null) setState(() => _residencyStatus = s);
    } catch (_) {}
  }

  void _promptVerifyResidency() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape:
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        icon: const Icon(Icons.verified_user_outlined,
            color: Color(0xFF2E7D32), size: 40),
        title: const Text('Verify your residency first'),
        content: const Text(
            'Only verified Nueva Vizcaya residents can submit reports. Verify '
            'your residency once and you can report from anywhere.'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Later')),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.of(context).pushNamed('/verify-residency');
            },
            style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF2E7D32),
                foregroundColor: Colors.white),
            child: const Text('Verify now'),
          ),
        ],
      ),
    );
  }

  Future<void> _getLocation() async {
    setState(() => _isGettingLocation = true);
    final position = await _geolocatorService.getCurrentLocation();
    if (!mounted) return;
    if (position != null) {
      HapticFeedback.lightImpact();
      setState(() {
        _gpsLat = position.latitude;
        _gpsLng = position.longitude;
        _isGettingLocation = false;
      });
      ToastUtils.showSuccess(AppStrings.get('rpGpsAdded'));
    } else {
      setState(() => _isGettingLocation = false);
      // GPS is optional (a landmark or barangay is enough), so this is true.
      ToastUtils.showError(AppStrings.get('rpGpsFailed'));
    }
  }

  Future<void> _submitReport() async {
    if (_residencyBlocked) {
      _promptVerifyResidency();
      return;
    }
    if (_selectedCategory == null) {
      setState(() => _categoryError = true);
      ToastUtils.showError(AppStrings.get('rpPickCategory'));
      return;
    }
    if (!(_formKey.currentState?.validate() ?? false)) return;
    if (_isSubmitting) return;

    // Set submitting flag before first await to prevent double-tap race
    setState(() => _isSubmitting = true);

    // The pause between reports applies only to a report SENT now. A report
    // saved on the phone (no signal) is one report waiting for a connection:
    // it is never held back and never counted as a repeat.
    if (!_isOffline) {
      final wait = await ReportCooldown.remaining();
      if (wait > Duration.zero) {
        if (mounted) setState(() => _isSubmitting = false);
        ToastUtils.showInfo(AppStrings.get('rpCooldown')
            .replaceAll('{min}', '${(wait.inSeconds / 60).ceil()}'));
        return;
      }
    }

    _formKey.currentState?.save();

    final municipalityReportingTo = oneVizcayaState.selectedMunicipality.value;

    // Every report must be tied to the verified, signed-in user — anonymous
    // submission has been removed (government data-integrity requirement).
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) {
      if (mounted) setState(() => _isSubmitting = false);
      ToastUtils.showError(AppStrings.get('rpSignInToReport'));
      return;
    }

    // One item for both paths. Its reportId is fixed BEFORE the first attempt,
    // so a retry — or Firestore's own offline sync — can never create the
    // report twice.
    final item = await _buildQueueItem(user, municipalityReportingTo);

    if (_isOffline) {
      // ONE report: saved on the phone and sent automatically once there is
      // signal. SMS is never sent on its own; see _finishSaved.
      await OfflineQueueService().enqueue(item);
      await _dropEditedOriginal(item);
      // In case the connection is actually back already.
      QueueFlusher.instance.flush();
      await _finishSaved(item);
    } else {
      await _sendOnlineReport(municipalityReportingTo, item);
    }
  }

  /// The report is saved on the phone. Says so, then resets the form and
  /// leaves the screen however the dialog is closed.
  ///
  /// SMS: only where the town has a confirmed number, and only if the
  /// resident chooses "Also text it" here. The text carries the same
  /// reference (the report id) as the saved report, so staff who receive
  /// both handle them as one; the dialog says so.
  Future<void> _finishSaved(Map<String, dynamic> item,
      {bool connectionDropped = false}) async {
    _clearForm();
    if (!mounted) return;
    final municipality = item['municipality'] as String? ?? '';
    final sms = AppConstants.smsHotlineFor(municipality);
    final next = await showReportOutcomeDialog(
      context,
      sent: false,
      municipality: municipality,
      connectionDropped: connectionDropped,
      smsHotline: sms,
    );
    if (next == ReportFlowNext.textIt && sms != null) {
      await _sendSmsReport(sms, item);
    }
    if (!mounted) return;
    leaveReportScreen(context, next);
  }

  /// Builds the report as a queue item. A photo is compressed (EXIF stripped)
  /// into the app's own storage now, so a report that ends up queued keeps it.
  Future<Map<String, dynamic>> _buildQueueItem(
      User user, String municipality) async {
    final queueId = OfflineQueueService.newId();
    String? photoPath;
    if (_selectedImage != null) {
      photoPath = await ReportSubmitter.persistPhoto(_selectedImage!, queueId);
      if (photoPath == null) {
        ToastUtils.showError(AppStrings.get('rpPhotoProcessFailed'));
      }
    }
    return <String, dynamic>{
      'queueId': queueId,
      // An edited report keeps its id, so its saved copy is replaced.
      'reportId': (_editing?['reportId'] as String?) ??
          ReportSubmitter.newReportId(user.uid),
      'userId': user.uid,
      'userPhone': user.phoneNumber,
      'category': _selectedCategory?.displayName ?? '',
      'description': _descriptionController.text,
      'location': _locationText(),
      'municipality': municipality,
      'barangay': _selectedBarangay,
      'latitude': _gpsLat,
      'longitude': _gpsLng,
      'photoPath': photoPath,
      'photoSource': _photoSource,
      'photoLatitude': _photoLatitude,
      'photoLongitude': _photoLongitude,
      'photoTimestamp': _photoTimestamp?.toIso8601String(),
      'reportedAt': DateTime.now().toIso8601String(),
      if (_forSomeoneElse)
        'onBehalfOf': {
          'name': _proxyName.text.trim(),
          'contact': _proxyContact.text.trim(),
          'relationship': _proxyRelationship.text.trim(),
        },
    };
  }

  // The report's location line: the typed landmark, or, when none was typed,
  // the barangay or the GPS point. GPS is never required.
  String _locationText() {
    final typed = _locationController.text.trim();
    if (typed.isNotEmpty) return typed;
    if (_selectedBarangay != null) return 'Brgy. $_selectedBarangay';
    if (_gpsLat != null && _gpsLng != null) {
      return 'GPS: ${_gpsLat!.toStringAsFixed(5)}, ${_gpsLng!.toStringAsFixed(5)}';
    }
    return '';
  }

  // Officials and CERTIFIED residents may file for someone else; the rules
  // enforce it, this only explains a refusal before the user fills it in.
  Future<void> _toggleForSomeoneElse(bool on) async {
    if (!on) {
      setState(() => _forSomeoneElse = false);
      return;
    }
    final uid = FirebaseAuth.instance.currentUser?.uid;
    if (uid == null) return;
    try {
      final p = (await FirebaseFirestore.instance.collection('users').doc(uid).get()).data() ?? {};
      final role = p['role'] as String? ?? 'citizen';
      final isAdmin = role != 'citizen' && role.isNotEmpty;
      if (!isAdmin && p['residencyStatus'] != 'certified') {
        ToastUtils.showError(AppStrings.get('proxyNotAllowed'));
        return;
      }
    } catch (_) {
      // Offline: let them fill it in; the rules decide on delivery.
    }
    if (mounted) setState(() => _forSomeoneElse = true);
  }

  Widget _proxySection() {
    final muted = Theme.of(context).colorScheme.onSurfaceVariant;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 12),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          value: _forSomeoneElse,
          onChanged: _isSubmitting ? null : _toggleForSomeoneElse,
          title: Text(AppStrings.get('proxyToggle'),
              style: const TextStyle(fontWeight: FontWeight.w600)),
          subtitle: Text(AppStrings.get('proxyHint'),
              style: TextStyle(fontSize: 12, color: muted)),
        ),
        if (_forSomeoneElse) ...[
          TextFormField(
            controller: _proxyName,
            maxLength: 80,
            textCapitalization: TextCapitalization.words,
            decoration: InputDecoration(labelText: AppStrings.get('proxyName')),
            validator: (v) => _forSomeoneElse && (v ?? '').trim().length < 2
                ? AppStrings.get('proxyName')
                : null,
          ),
          TextFormField(
            controller: _proxyContact,
            maxLength: 40,
            decoration: InputDecoration(labelText: AppStrings.get('proxyContact')),
          ),
          TextFormField(
            controller: _proxyRelationship,
            maxLength: 40,
            decoration: InputDecoration(labelText: AppStrings.get('proxyRelationship')),
          ),
        ],
      ],
    );
  }

  Future<void> _sendSmsReport(String number, Map<String, dynamic> item) async {
    final smsUri = Uri(
      scheme: 'sms',
      path: number,
      queryParameters: {'body': ReportProblemScreen.smsBodyFor(item)},
    );
    try {
      if (!await launchUrl(smsUri)) {
        ToastUtils.showError(AppStrings.get('rpSmsOpenFailed'));
      }
    } catch (_) {
      ToastUtils.showError(AppStrings.get('rpSmsOpenFailed'));
    }
  }

  Future<void> _sendOnlineReport(
      String municipality, Map<String, dynamic> item) async {
    try {
      if (item['photoPath'] != null) {
        ToastUtils.showInfo(AppStrings.get('rpUploadingPhoto'));
      }
      // Same pipeline a queued report uses: photo, triage, receipt.
      final result = await ReportSubmitter.deliver(item, queued: false);
      await ReportCooldown.markSent();
      await _dropEditedOriginal(item);

      HapticFeedback.mediumImpact();
      _clearForm();
      if (!mounted) return;

      final priorityNote = result == null
          ? null
          : (result.duplicateCount > 0
                  ? AppStrings.get('rpPriorityRaised')
                      .replaceAll('{n}', '${result.duplicateCount}')
                  : AppStrings.get('rpPriorityIs'))
              .replaceAll('{priority}', result.priority.displayName);
      final next = await showReportOutcomeDialog(
        context,
        sent: true,
        municipality: municipality,
        priorityNote: priorityNote,
        // The incident ID is stamped by the server a moment after the
        // report arrives; the dialog shows it as soon as it is there.
        incidentId: FirebaseFirestore.instance
            .collection('users')
            .doc(item['userId'] as String)
            .collection('reports')
            .doc(item['reportId'] as String)
            .snapshots()
            .map((d) => d.data()?['incidentId'] as String?),
      );
      if (!mounted) return;
      leaveReportScreen(context, next);
    } catch (e) {
      if (ReportSubmitter.isNetworkError(e)) {
        // Not lost: keep it and send it automatically when the connection
        // returns. The fixed reportId means that if this attempt did reach
        // the server (or syncs later on its own), nothing is duplicated.
        await OfflineQueueService().enqueue(item);
        await _dropEditedOriginal(item);
        await _finishSaved(item, connectionDropped: true);
        return;
      }
      // The form stays open for another try, which makes a fresh copy of
      // the photo; this attempt's copy would otherwise be left behind.
      await OfflineQueueService.deletePhoto(item);
      if (mounted) setState(() => _isSubmitting = false);
      ToastUtils.showError(AppStrings.get('rpSendFailed'));
    }
  }

  void _clearForm() {
    _discardTempPhoto();
    _locationController.clear();
    _descriptionController.clear();
    if (!mounted) return;
    setState(() {
      _selectedCategory = null;
      _selectedBarangay = null;
      _categoryError = false;
      _gpsLat = null;
      _gpsLng = null;
      _selectedImage = null;
      _photoTimestamp = null;
      _photoLatitude = null;
      _photoLongitude = null;
      _photoSource = null;
      _isSubmitting = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final dynamicTheme = oneVizcayaState.activeTheme;
    // Raw accent is used for FILLED backgrounds (app bar, submit button) that
    // carry white text. For every foreground use (icons, labels, borders) we
    // use a contrast-adjusted variant so a dark municipality colour (e.g.
    // Bambang maroon, Bayombong dark green) stays legible in dark mode.
    final rawLguColor = dynamicTheme['appBarColor'] as Color;
    final primaryLguColor = ColorUtils.readableAccentOf(context, rawLguColor);
    final activeMunicipalityName = oneVizcayaState.selectedMunicipality.value;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: rawLguColor,
        foregroundColor: ColorUtils.readableTextOn(rawLguColor),
        title: Text(
          '${AppStrings.get('reportProblem')} ${AppStrings.get('prepositionTo')} $activeMunicipalityName',
        ),
      ),
      body: Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            maxWidth: AppConstants.kContentMaxWidth,
          ),
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(16.0),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // Call first, post later (PDRRMO): calling and SOS come
                  // before the form.
                  const CallFirstStrip(),
                  const SizedBox(height: 16),
                  if (_editing != null) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.info.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                            color: AppColors.info.withValues(alpha: 0.4)),
                      ),
                      child: Text(
                        AppStrings.get('rpEditingNote'),
                        style: const TextStyle(fontSize: 13, height: 1.35),
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],
                  if (_residencyBlocked) ...[
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        color: Colors.orange.shade50,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: Colors.orange.shade300),
                      ),
                      child: Row(
                        children: [
                          Icon(Icons.verified_user_outlined,
                              color: Colors.orange.shade800),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              'Verify your Nueva Vizcaya residency to submit '
                              'reports. Tap to verify — then you can report '
                              'from anywhere.',
                              style: TextStyle(
                                  fontSize: 12.5,
                                  height: 1.4,
                                  color: Colors.orange.shade900),
                            ),
                          ),
                          TextButton(
                            onPressed: () => Navigator.of(context)
                                .pushNamed('/verify-residency'),
                            child: const Text('Verify'),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],
                  _SubmissionOptionsCard(
                    isOffline: _isOffline,
                    municipality: activeMunicipalityName,
                    primaryColor: primaryLguColor,
                    onOfflineChanged: (v) => setState(() => _isOffline = v),
                  ),
                  const SizedBox(height: 24),
                  // What it is first: the category (its severity follows
                  // from it), then who it is for.
                  _CategoryTreeSelector(
                    primaryColor: primaryLguColor,
                    selectedCategory: _selectedCategory,
                    hasError: _categoryError,
                    onCategorySelected: (c) => setState(() {
                      _selectedCategory = c;
                      _categoryError = false;
                    }),
                    onReset: () => setState(() {
                      _selectedCategory = null;
                      _categoryError = false;
                    }),
                  ),
                  // Proxy reporting (P3)
                  _proxySection(),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _locationController,
                    decoration: InputDecoration(
                      labelText: AppStrings.get('rpLandmarkLabel'),
                      prefixIcon: Icon(
                        Icons.location_on,
                        color: primaryLguColor,
                      ),
                      hintText: AppStrings.get('rpLandmarkHint')
                          .replaceAll('{town}', activeMunicipalityName),
                      focusedBorder: OutlineInputBorder(
                        borderSide: BorderSide(
                          color: primaryLguColor,
                          width: 2,
                        ),
                      ),
                      labelStyle: TextStyle(color: primaryLguColor),
                    ),
                    // Where it is: a landmark, a barangay or GPS. Any one is
                    // enough; GPS is never required (indoors, or with
                    // location turned off, residents can still report).
                    validator: (value) => (value ?? '').trim().isEmpty &&
                            _selectedBarangay == null &&
                            _gpsLat == null
                        ? AppStrings.get('rpWhereMissing')
                        : null,
                  ),
                  const SizedBox(height: 16),
                  OutlinedButton.icon(
                    icon: _isGettingLocation
                        ? const SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : const Icon(Icons.gps_fixed),
                    label: Text(
                      _gpsLat != null
                          ? AppStrings.get('rpGpsAttached')
                          : AppStrings.get('attachPreciseLocation'),
                    ),
                    // GPS works without internet, so it stays available when
                    // the report is being saved to send later.
                    onPressed: _isGettingLocation ? null : _getLocation,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: _gpsLat != null
                          ? ColorUtils.readableAccentOf(
                              context, AppColors.success)
                          : primaryLguColor,
                      side: BorderSide(
                        color: _gpsLat != null
                            ? ColorUtils.readableAccentOf(
                                context, AppColors.success)
                            : primaryLguColor,
                      ),
                    ),
                  ),
                  if (_gpsLat != null && _gpsLng != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 6, left: 4),
                      child: Text(
                        'GPS: ${_gpsLat!.toStringAsFixed(5)}, '
                        '${_gpsLng!.toStringAsFixed(5)}',
                        style: TextStyle(
                          fontSize: 12,
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ),
                  const SizedBox(height: 16),
                  _BarangayDropdown(
                    municipality: oneVizcayaState.selectedMunicipality.value,
                    selectedBarangay: _selectedBarangay,
                    primaryColor: primaryLguColor,
                    onChanged: (val) => setState(() => _selectedBarangay = val),
                  ),
                  const SizedBox(height: 16),
                  TextFormField(
                    controller: _descriptionController,
                    decoration: InputDecoration(
                      labelText: AppStrings.get('briefDescription'),
                      prefixIcon: Icon(
                        Icons.description,
                        color: primaryLguColor,
                        semanticLabel: 'Brief description',
                      ),
                      hintText: AppStrings.get('descriptionHint'),
                      focusedBorder: OutlineInputBorder(
                        borderSide: BorderSide(
                          color: primaryLguColor,
                          width: 2,
                        ),
                      ),
                      labelStyle: TextStyle(color: primaryLguColor),
                    ),
                    maxLines: 4,
                    // No hard cap: we let the reporter type past the max so the
                    // overflow can be shown struck-through in red, then block
                    // submission in the validator.
                    buildCounter:
                        (
                          context, {
                          required currentLength,
                          required isFocused,
                          maxLength,
                        }) {
                          final tooShort = currentLength < _descMin;
                          final tooLong = currentLength > _descMax;
                          return Text(
                            tooShort
                                ? '$currentLength / $_descMin min'
                                : '$currentLength / $_descMax max',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: (tooShort || tooLong)
                                  ? FontWeight.w600
                                  : FontWeight.normal,
                              color: (tooShort || tooLong)
                                  ? Colors.red.shade400
                                  : Colors.grey.shade600,
                            ),
                          );
                        },
                    onChanged: (_) => setState(() {}),
                    validator: (value) {
                      final raw = value ?? '';
                      final trimmed = raw.trim();
                      if (trimmed.isEmpty) {
                        return 'Please enter a description';
                      }
                      // Measure in grapheme clusters to match the counter and the
                      // red strike-through highlighter (which also use .characters),
                      // so emoji/accented input can't give a contradictory result.
                      if (trimmed.characters.length < _descMin) {
                        return 'Description must be at least $_descMin characters';
                      }
                      if (raw.characters.length > _descMax) {
                        return 'Description must be $_descMax characters or fewer '
                            '(remove the text in red)';
                      }
                      return null;
                    },
                  ),
                  const SizedBox(height: 16),
                  OutlinedButton.icon(
                    icon: const Icon(
                      Icons.camera_alt,
                      semanticLabel: 'Attach photo evidence',
                    ),
                    label: Text(
                      _selectedImage != null
                          ? AppStrings.get('photoAttached')
                          : AppStrings.get('attachPhoto'),
                    ),
                    // The camera and gallery work without internet; the
                    // photo is kept with a report saved to send later.
                    onPressed: () => _showImagePickerOptions(),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: _selectedImage != null
                          ? Colors.green
                          : primaryLguColor,
                      side: BorderSide(
                        color: _selectedImage != null
                            ? Colors.green
                            : primaryLguColor,
                      ),
                    ),
                  ),
                  if (_selectedImage != null) ...[
                    const SizedBox(height: 12),
                    Stack(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(12),
                          child: Image.file(
                            _selectedImage!,
                            height: MediaQuery.of(context).size.height * 0.22,
                            width: double.infinity,
                            fit: BoxFit.cover,
                          ),
                        ),
                        // 48 dp tap area around the small visual circle, so
                        // an unsteady hand removes the photo, not misses it.
                        Positioned(
                          top: 0,
                          right: 0,
                          child: GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onTap: () => setState(() {
                              _discardTempPhoto();
                              _selectedImage = null;
                              _photoTimestamp = null;
                              _photoLatitude = null;
                              _photoLongitude = null;
                              _photoSource = null;
                            }),
                            child: SizedBox(
                              width: 48,
                              height: 48,
                              child: Center(
                            child: Container(
                              padding: const EdgeInsets.all(4),
                              decoration: const BoxDecoration(
                                color: Colors.black54,
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.close,
                                color: Colors.white,
                                size: 18,
                                semanticLabel: 'Remove photo',
                              ),
                            ),
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (_photoTimestamp != null) ...[
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.green.shade50,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: Colors.green.shade200),
                        ),
                        child: Row(
                          children: [
                            ExcludeSemantics(
                              child: Icon(
                                Icons.verified,
                                size: 14,
                                color: Colors.green.shade700,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                'Evidence timestamp: '
                                '${_photoTimestamp!.day}/${_photoTimestamp!.month}/${_photoTimestamp!.year} '
                                '${_photoTimestamp!.hour.toString().padLeft(2, '0')}:'
                                '${_photoTimestamp!.minute.toString().padLeft(2, '0')}'
                                '${(_photoLatitude != null && _photoLongitude != null) ? '\nGPS: ${_photoLatitude!.toStringAsFixed(5)}, ${_photoLongitude!.toStringAsFixed(5)}' : ''}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.green.shade700,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ],
                  const SizedBox(height: 24),
                  SizedBox(
                    height: 52,
                    child: ElevatedButton(
                      onPressed: _isSubmitting ? null : _submitReport,
                      style: ElevatedButton.styleFrom(
                        // A shade of the town colour white text passes on.
                        backgroundColor: ColorUtils.readableAccent(
                            rawLguColor, Brightness.light),
                        foregroundColor: Colors.white,
                      ),
                      child: _isSubmitting
                          ? Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                ),
                                SizedBox(width: 12),
                                Text(AppStrings.get('submitting')),
                              ],
                            )
                          : Text(AppStrings.get('submit')),
                    ),
                  ),
                  const SizedBox(height: 48),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    _discardTempPhoto();
    _descriptionController.dispose();
    _locationController.dispose();
    _proxyName.dispose();
    _proxyContact.dispose();
    _proxyRelationship.dispose();
    super.dispose();
  }

  void _showImagePickerOptions() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (context) => Align(
        alignment: Alignment.bottomCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(
            maxWidth: AppConstants.kContentMaxWidth,
          ),
          child: Container(
            decoration: const BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
            ),
            padding: EdgeInsets.fromLTRB(
              20,
              10,
              20,
              MediaQuery.of(context).padding.bottom + 20,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade300,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                const SizedBox(height: 20),
                const Text(
                  'Attach Photo Evidence',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 8),
                Text(
                  'Camera photos include a verified timestamp and GPS location.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant),
                ),
                const SizedBox(height: 4),
                Text(
                  'Gallery photos do not include a timestamp or GPS.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant),
                ),
                const SizedBox(height: 20),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _imagePickerOption(
                      icon: Icons.camera_alt_rounded,
                      label: AppStrings.get('photoCamera'),
                      sublabel: AppStrings.get('timestamped'),
                      onTap: () {
                        Navigator.pop(context);
                        _pickImage(ImageSource.camera);
                      },
                    ),
                    _imagePickerOption(
                      icon: Icons.photo_library_rounded,
                      label: AppStrings.get('photoGallery'),
                      sublabel: AppStrings.get('noTimestamp'),
                      onTap: () {
                        Navigator.pop(context);
                        _pickImage(ImageSource.gallery);
                      },
                    ),
                  ],
                ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _imagePickerOption({
    required IconData icon,
    required String label,
    required String sublabel,
    required VoidCallback onTap,
  }) {
    return Semantics(
      button: true,
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.all(8),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: const Color(0xFFE8F5E9),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Icon(icon, size: 32, color: const Color(0xFF4CAF50)),
          ),
          const SizedBox(height: 8),
          Text(label, style: const TextStyle(fontWeight: FontWeight.w500)),
          Text(
            sublabel,
            // grey.shade700: grey.shade500 on white was ~2.6:1, below 4.5:1.
            style: TextStyle(fontSize: 12, color: Colors.grey.shade700),
          ),
        ],
      ),
          ),
        ),
      ),
    );
  }

  // ─── Two-step category tree selector ──────────────────────────────────────

  Future<void> _pickImage(ImageSource source) async {
    try {
      final captureTime = DateTime.now();

      final pickedFile = await _imagePicker.pickImage(
        source: source,
        maxWidth: 1200,
        maxHeight: 1200,
        imageQuality: 85,
      );

      if (pickedFile != null) {
        // Capture metadata at time of photo
        double? lat;
        double? lng;
        if (source == ImageSource.camera) {
          // Try to attach current GPS to the evidence record
          final pos = await _geolocatorService.getCurrentLocation();
          if (!mounted) return;
          if (pos != null) {
            lat = pos.latitude;
            lng = pos.longitude;
          }
        }

        File imageFile = File(pickedFile.path);

        // Bake a GPS Map Camera-style stamp into a live capture so the evidence
        // is self-describing (place, coordinates, time, Google-Maps QR).
        bool stamped = false;
        if (source == ImageSource.camera && lat != null && lng != null) {
          final muni = oneVizcayaState.selectedMunicipality.value;
          final place = [
            if (_selectedBarangay != null && _selectedBarangay!.isNotEmpty)
              'Brgy. $_selectedBarangay',
            if (muni.isNotEmpty) muni,
            'Nueva Vizcaya, PH',
          ].join(', ');
          final stampedBytes = await GeoStampService.stamp(
            imageBytes: await imageFile.readAsBytes(),
            lat: lat,
            lng: lng,
            placeLine: place,
            takenAt: captureTime,
          );
          if (stampedBytes != null) {
            final out = File('${pickedFile.path}_stamped.png');
            await out.writeAsBytes(stampedBytes);
            // The unstamped original is not used any more.
            try {
              await File(pickedFile.path).delete();
            } catch (_) {}
            imageFile = out;
            stamped = true;
          }
        }

        if (!mounted) return;
        setState(() {
          _discardTempPhoto(); // the photo this one replaces
          _photoIsTemp = true;
          _selectedImage = imageFile;
          // Kept for gallery photos too: the report shows "From gallery ·
          // unverified" so staff know the photo has no verified time/place.
          _photoSource = source == ImageSource.camera ? 'camera' : 'gallery';
          if (source == ImageSource.camera) {
            _photoTimestamp = captureTime;
            _photoLatitude = lat;
            _photoLongitude = lng;
          } else {
            _photoTimestamp = null;
            _photoLatitude = null;
            _photoLongitude = null;
          }
        });
        ToastUtils.showSuccess(AppStrings.get(ReportProblemScreen.photoToastKey(
          camera: source == ImageSource.camera,
          stamped: stamped,
          hasGps: lat != null && lng != null,
        )));
      }
    } catch (_) {
      ToastUtils.showError(AppStrings.get('rpPhotoFailed'));
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// SUBMISSION OPTIONS CARD
// Replaces the two confusing SwitchListTiles with clear segmented selectors
// so users instantly see: (1) online vs SMS and (2) named vs anonymous.
// ═══════════════════════════════════════════════════════════════════════════

class _SubmissionOptionsCard extends StatelessWidget {
  final bool isOffline;
  final String municipality;
  final Color primaryColor;
  final ValueChanged<bool> onOfflineChanged;

  const _SubmissionOptionsCard({
    required this.isOffline,
    required this.municipality,
    required this.primaryColor,
    required this.onOfflineChanged,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: isDark ? theme.colorScheme.surface : Colors.grey.shade50,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
            color: isDark ? theme.dividerColor : Colors.grey.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // ── How to send ────────────────────────────────────────────────
          _sectionLabel(context, AppStrings.get('rpSendHow')),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _ModeOption(
                  icon: Icons.wifi_rounded,
                  label: AppStrings.get('rpModeOnline'),
                  subtitle: AppStrings.get('rpModeOnlineSub'),
                  selected: !isOffline,
                  selectedColor: primaryColor,
                  onTap: () => onOfflineChanged(false),
                  semanticHint: AppStrings.get('rpModeOnlineSub'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _ModeOption(
                  icon: Icons.save_alt_rounded,
                  label: AppStrings.get('rpModeOffline'),
                  subtitle: AppStrings.get('rpModeOfflineSub'),
                  selected: isOffline,
                  selectedColor: const Color(0xFF5C6BC0),
                  onTap: () => onOfflineChanged(true),
                  semanticHint: AppStrings.get('rpModeOfflineSub'),
                ),
              ),
            ],
          ),
          // SMS is offered only where the town has a confirmed number
          // (AppConstants.smsHotlineFor); otherwise say why it isn't there.
          if (isOffline) ...[
            const SizedBox(height: 8),
            Text(
              AppStrings.get(AppConstants.smsHotlineFor(municipality) == null
                      ? 'rpSmsUnavailable'
                      : 'rpSmsAvailable')
                  .replaceAll('{town}', municipality),
              style: TextStyle(
                fontSize: 12,
                height: 1.35,
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ],
          const SizedBox(height: 14),

          // ── Identity ──────────────────────────────────────────────────
          // Every report is tied to the verified submitter for accountability
          // and follow-up (anonymous reporting has been removed at the LGU's
          // request — government data-integrity requirement).
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: primaryColor.withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: primaryColor.withValues(alpha: 0.2)),
            ),
            child: Row(
              children: [
                Icon(Icons.verified_user_outlined,
                    size: 18, color: primaryColor),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Submitted under your verified account so the LGU can '
                    'follow up and keep records accountable.',
                    style: TextStyle(
                      fontSize: 12,
                      height: 1.35,
                      color: Theme.of(context).brightness == Brightness.dark
                          ? const Color(0xFFA8ADB5)
                          : const Color(0xFF555555),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // ── Supplementary-channel notice (PDRRMO letter §7 and §11) ──────
          // PDRRMO asked that the app "complement, rather than replace,
          // established emergency mechanisms such as the Provincial EOC/OpCen,
          // MDRRMOs, emergency hotlines, radio communications, 911" and that it
          // "not create an expectation of 24/7 emergency response". It has to
          // say so at the point of reporting, not only in project docs.
          const SizedBox(height: 12),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF3A2E12) : const Color(0xFFFFF8E1),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: isDark ? const Color(0xFF6B5420) : const Color(0xFFFFE082),
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(
                  Icons.info_outline_rounded,
                  size: 18,
                  color: isDark ? const Color(0xFFE0B65C) : const Color(0xFF8D6E00),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        AppStrings.get('notReplacementTitle'),
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w700,
                          color: isDark
                              ? const Color(0xFFE0B65C)
                              : const Color(0xFF8D6E00),
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        AppStrings.get('notReplacementBody'),
                        style: TextStyle(
                          fontSize: 12,
                          height: 1.35,
                          color: isDark
                              ? const Color(0xFFCBB683)
                              : const Color(0xFF6B5420),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _sectionLabel(BuildContext context, String text) => Text(
    text,
    style: TextStyle(
      fontSize: 12,
      fontWeight: FontWeight.w600,
      color: Theme.of(context).brightness == Brightness.dark
          ? const Color(0xFFA8ADB5)
          : const Color(0xFF555555),
      letterSpacing: 0.2,
    ),
  );
}

class _ModeOption extends StatelessWidget {
  final IconData icon;
  final String label;
  final String subtitle;
  final bool selected;
  final Color selectedColor;
  final VoidCallback onTap;
  final String semanticHint;

  const _ModeOption({
    required this.icon,
    required this.label,
    required this.subtitle,
    required this.selected,
    required this.selectedColor,
    required this.onTap,
    required this.semanticHint,
  });

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    return Semantics(
      button: true,
      selected: selected,
      hint: semanticHint,
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          curve: Curves.easeOut,
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
          decoration: BoxDecoration(
            color: selected
                ? selectedColor.withValues(alpha: isDark ? 0.22 : 0.1)
                : (isDark ? theme.colorScheme.surfaceContainerHighest : Colors.white),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: selected
                  ? selectedColor
                  : (isDark ? theme.dividerColor : Colors.grey.shade300),
              width: selected ? 2 : 1,
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                icon,
                size: 20,
                color: selected
                    ? selectedColor
                    : (isDark ? const Color(0xFFA8ADB5) : Colors.grey.shade500),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w700,
                        color: selected
                            ? selectedColor
                            : (isDark
                                ? theme.colorScheme.onSurface
                                : const Color(0xFF333333)),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: TextStyle(
                        fontSize: 12,
                        color: selected
                            ? selectedColor.withValues(alpha: isDark ? 0.9 : 0.75)
                            : (isDark ? const Color(0xFFA8ADB5) : Colors.grey.shade500),
                      ),
                    ),
                  ],
                ),
              ),
              if (selected)
                Icon(
                  Icons.check_circle_rounded,
                  size: 15,
                  color: selectedColor,
                ),
            ],
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// BARANGAY DROPDOWN
// Shows barangays for the user's currently selected municipality.
// Falls back to a text field if no data exists for that municipality.
// ═══════════════════════════════════════════════════════════════════════════

class _BarangayDropdown extends StatelessWidget {
  final String municipality;
  final String? selectedBarangay;
  final Color primaryColor;
  final ValueChanged<String?> onChanged;

  const _BarangayDropdown({
    required this.municipality,
    required this.selectedBarangay,
    required this.primaryColor,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    final barangays = AppConstants.municipalityBarangays[municipality] ?? [];

    if (barangays.isEmpty) {
      // Fallback: free-text field for unknown municipalities
      return TextFormField(
        initialValue: selectedBarangay,
        onChanged: (val) => onChanged(val.trim().isEmpty ? null : val.trim()),
        decoration: InputDecoration(
          labelText: 'Barangay (optional)',
          hintText: 'Enter your barangay name',
          prefixIcon: Icon(Icons.location_city_outlined, color: primaryColor),
          focusedBorder: OutlineInputBorder(
            borderSide: BorderSide(color: primaryColor, width: 2),
          ),
          enabledBorder: OutlineInputBorder(
            borderSide: BorderSide(color: primaryColor.withValues(alpha: 0.4)),
          ),
          labelStyle: TextStyle(color: primaryColor),
        ),
      );
    }

    // Ensure the current selection is still valid for this municipality
    final validSelection = barangays.contains(selectedBarangay)
        ? selectedBarangay
        : null;

    return DropdownButtonFormField<String>(
      value: validSelection,
      isExpanded: true,
      dropdownColor: Theme.of(context).colorScheme.surface,
      hint: Text(
        '${AppStrings.get('barangay')} (${AppStrings.get('optional')})',
      ),
      decoration: InputDecoration(
        labelText:
            '${AppStrings.get('barangay')} (${AppStrings.get('optional')})',
        prefixIcon: Icon(
          Icons.location_city_outlined,
          color: primaryColor,
          semanticLabel: 'Barangay',
        ),
        focusedBorder: OutlineInputBorder(
          borderSide: BorderSide(color: primaryColor, width: 2),
        ),
        enabledBorder: OutlineInputBorder(
          borderSide: BorderSide(color: primaryColor.withValues(alpha: 0.4)),
        ),
        labelStyle: TextStyle(color: primaryColor),
      ),
      items: [
        // "None" option to clear the selection
        DropdownMenuItem<String>(
          value: null,
          child: Text(
            AppStrings.get('noneOption'),
            style: const TextStyle(
              color: Colors.grey,
              fontStyle: FontStyle.italic,
            ),
          ),
        ),
        ...barangays.map(
          (b) => DropdownMenuItem<String>(value: b, child: Text(b)),
        ),
      ],
      onChanged: onChanged,
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// CATEGORY SELECTOR
// Category first: search, or browse every category grouped by severity. The
// severity follows from the category and is shown once one is picked.
// ═══════════════════════════════════════════════════════════════════════════

class _CategoryTreeSelector extends StatefulWidget {
  final Color primaryColor;
  final ReportCategory? selectedCategory;
  final bool hasError;
  final ValueChanged<ReportCategory> onCategorySelected;
  final VoidCallback onReset;

  const _CategoryTreeSelector({
    required this.primaryColor,
    required this.selectedCategory,
    required this.hasError,
    required this.onCategorySelected,
    required this.onReset,
  });

  @override
  State<_CategoryTreeSelector> createState() => _CategoryTreeSelectorState();
}

class _CategoryTreeSelectorState extends State<_CategoryTreeSelector> {
  final TextEditingController _searchCtrl = TextEditingController();
  String _query = '';

  static const _priorityOrder = [
    ReportPriority.critical,
    ReportPriority.high,
    ReportPriority.medium,
    ReportPriority.low,
  ];

  static const _prioritySubtitles = {
    ReportPriority.critical: 'Life, safety & major disasters',
    ReportPriority.high: 'Urgent infrastructure & order',
    ReportPriority.medium: 'Roads, utilities & environment',
    ReportPriority.low: 'Community & general concerns',
  };

  List<ReportCategory> _categoriesFor(ReportPriority p) =>
      ReportCategory.values.where((c) => c.basePriority == p).toList();

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    // ── A category is chosen → show it with its severity ──────────────────
    if (widget.selectedCategory != null) {
      return _buildSummary(context);
    }

    final query = _query.trim().toLowerCase();
    final searching = query.isNotEmpty;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section label
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Row(
            children: [
              Icon(Icons.category, size: 16, color: widget.primaryColor),
              const SizedBox(width: 6),
              Flexible(
                child: Text(
                  'Select Problem Category',
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                    color: widget.primaryColor,
                  ),
                ),
              ),
              if (widget.hasError) ...[
                const SizedBox(width: 8),
                const Text(
                  '* Required',
                  style: TextStyle(fontSize: 12, color: Colors.red),
                ),
              ],
            ],
          ),
        ),

        // ── Search: type what you're reporting (e.g. "traffic") ───────────
        _buildSearchField(),
        const SizedBox(height: 10),

        if (searching)
          _buildSearchResults(query)
        else
          // ── Browse: every category, grouped by severity ────────────────
          for (final p in _priorityOrder) ...[
            _buildPriorityHeader(p),
            const SizedBox(height: 6),
            ..._categoriesFor(p).map(
              (c) => _CategoryCard(
                category: c,
                onTap: () => widget.onCategorySelected(c),
              ),
            ),
            const SizedBox(height: 8),
          ],

        if (widget.hasError)
          Padding(
            padding: const EdgeInsets.only(top: 6, left: 4),
            child: Text(
              'Please pick a category (search or browse) to continue.',
              style: TextStyle(fontSize: 12, color: Colors.red.shade700),
            ),
          ),
      ],
    );
  }

  // ── Search field: filters all categories by name or example text ──────────
  Widget _buildSearchField() {
    return TextField(
      controller: _searchCtrl,
      onChanged: (v) => setState(() => _query = v),
      textInputAction: TextInputAction.search,
      decoration: InputDecoration(
        isDense: true,
        hintText: 'Search e.g. "traffic", "flood", "streetlight"…',
        hintStyle: TextStyle(fontSize: 13, color: Theme.of(context).colorScheme.onSurfaceVariant),
        prefixIcon: Icon(Icons.search, size: 20, color: widget.primaryColor),
        suffixIcon: _query.isNotEmpty
            ? IconButton(
                icon: const Icon(Icons.close, size: 18),
                tooltip: 'Clear search',
                onPressed: () {
                  _searchCtrl.clear();
                  setState(() => _query = '');
                },
              )
            : null,
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: widget.primaryColor, width: 2),
        ),
      ),
    );
  }

  // ── Flat, cross-tier results for the current query ────────────────────────
  Widget _buildSearchResults(String query) {
    final matches = ReportCategory.values
        .where((c) =>
            c.displayName.toLowerCase().contains(query) ||
            c.description.toLowerCase().contains(query))
        .toList();

    if (matches.isEmpty) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.grey.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.grey.shade200),
        ),
        child: Column(
          children: [
            Text(
              'No categories match "$query".',
              style: TextStyle(fontSize: 13, color: Colors.grey.shade600),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 4),
            Text(
              "Report it under “Others” and describe it — the LGU will route it.",
              style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 10),
            OutlinedButton.icon(
              onPressed: () => widget.onCategorySelected(ReportCategory.others),
              icon: const Icon(Icons.help_outline, size: 18),
              label: const Text('Report under "Others"'),
              style: OutlinedButton.styleFrom(
                foregroundColor: widget.primaryColor,
                side: BorderSide(color: widget.primaryColor.withValues(alpha: 0.5)),
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(10)),
              ),
            ),
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(bottom: 6, left: 2),
          child: Text(
            '${matches.length} match${matches.length == 1 ? '' : 'es'}',
            style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant),
          ),
        ),
        ...matches.map(
          (c) => _CategoryCard(
            category: c,
            onTap: () => widget.onCategorySelected(c),
          ),
        ),
      ],
    );
  }

  // ── Severity heading above its categories (wraps; never a fixed height,
  //    so large system text can't overflow it) ────────────────────────────
  Widget _buildPriorityHeader(ReportPriority p) {
    return Semantics(
      header: true,
      child: Padding(
        padding: const EdgeInsets.only(top: 4, left: 2),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(p.icon, size: 16, color: p.color),
            const SizedBox(width: 6),
            Expanded(
              child: Text.rich(
                TextSpan(children: [
                  TextSpan(
                    text: p.displayName,
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: p.color,
                    ),
                  ),
                  TextSpan(
                    text: ' · ${_prioritySubtitles[p]!}',
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                ]),
                style: const TextStyle(fontSize: 13),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── Summary breadcrumb after full selection ───────────────────────────────
  Widget _buildSummary(BuildContext context) {
    final p = widget.selectedCategory!.basePriority;
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Breadcrumb row
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            color: p.color.withValues(alpha: 0.07),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: p.color.withValues(alpha: 0.35)),
          ),
          child: Row(
            children: [
              // The category, then the severity that follows from it.
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      widget.selectedCategory!.displayName,
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: isDark
                            ? theme.colorScheme.onSurface
                            : const Color(0xFF1A1A1A),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Row(
                      children: [
                        Icon(p.icon, size: 14, color: p.color),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            AppStrings.get('rpSeverity')
                                .replaceAll('{priority}', p.displayName),
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w700,
                              color: p.color,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              // The chip stays small; its tap area is 48 dp tall.
              Semantics(
                button: true,
                label: 'Change category',
                excludeSemantics: true,
                child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: widget.onReset,
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: isDark
                        ? theme.colorScheme.surfaceContainerHighest
                        : Colors.grey.shade200,
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    'Change',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: isDark
                          ? const Color(0xFFA8ADB5)
                          : Colors.grey.shade700,
                    ),
                  ),
                ),
                ),
              ),
              ),
            ],
          ),
        ),
        // Description hint
        Padding(
          padding: const EdgeInsets.only(top: 8, left: 4, right: 4),
          child: Text(
            widget.selectedCategory!.description,
            style: TextStyle(
              fontSize: 12,
              color: Colors.grey.shade600,
              fontStyle: FontStyle.italic,
              height: 1.5,
            ),
          ),
        ),
      ],
    );
  }
}

// ── Category card inside priority tier ───────────────────────────────────────
class _CategoryCard extends StatelessWidget {
  final ReportCategory category;
  final VoidCallback onTap;

  const _CategoryCard({required this.category, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final p = category.basePriority;
    final theme = Theme.of(context);
    final isDark = theme.brightness == Brightness.dark;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Material(
        color: isDark ? theme.colorScheme.surfaceContainerHighest : Colors.white,
        borderRadius: BorderRadius.circular(12),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(12),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                  color: isDark ? theme.dividerColor : Colors.grey.shade200),
              boxShadow: isDark
                  ? null
                  : [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.03),
                        blurRadius: 4,
                        offset: const Offset(0, 2),
                      ),
                    ],
            ),
            child: Row(
              children: [
                Icon(p.icon, size: 18, color: p.color),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        category.displayName,
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: isDark
                              ? theme.colorScheme.onSurface
                              : const Color(0xFF1A1A1A),
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        category.description,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: 12,
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                          height: 1.4,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Icon(
                  Icons.arrow_forward_ios,
                  size: 13,
                  color: Colors.grey.shade400,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// A text controller that renders any characters typed beyond [limit] in red
/// with a strike-through, so the user can see they have exceeded the allowed
/// length without being hard-blocked from typing (submission is still gated by
/// the field's validator).
class _LimitHighlightTextEditingController extends TextEditingController {
  final int limit;
  _LimitHighlightTextEditingController({required this.limit});

  @override
  TextSpan buildTextSpan({
    required BuildContext context,
    TextStyle? style,
    required bool withComposing,
  }) {
    final str = text;
    // While an IME composing region is active, defer to the default rendering
    // so the composing underline isn't broken; the overflow highlight reappears
    // once composing commits.
    final composing = value.composing;
    if (str.characters.length <= limit ||
        (withComposing && composing.isValid && !composing.isCollapsed)) {
      return super.buildTextSpan(
        context: context,
        style: style,
        withComposing: withComposing,
      );
    }
    // Split on grapheme clusters so emoji/accented input isn't cut mid-glyph.
    final allowed = str.characters.take(limit).toString();
    final overflow = str.characters.skip(limit).toString();
    return TextSpan(
      style: style,
      children: [
        TextSpan(text: allowed),
        TextSpan(
          text: overflow,
          style: (style ?? const TextStyle()).copyWith(
            color: Colors.red.shade600,
            decoration: TextDecoration.lineThrough,
            decorationColor: Colors.red.shade600,
            decorationThickness: 2,
          ),
        ),
      ],
    );
  }
}
