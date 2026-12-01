// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'dart:async';
import 'dart:typed_data';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:path_provider/path_provider.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import 'dart:io';
import '../../domain/models/problem_report.dart';
import '../../domain/enums/report_status.dart';
import '../../core/utils/toast_utils.dart';
import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_colors.dart';
import '../../core/utils/color_utils.dart';
import '../../features/reports/presentation/widgets/hub_progress_view.dart';

class ReportStatusCard extends StatefulWidget {
  final ProblemReport report;
  final Color lguColor;

  const ReportStatusCard({
    super.key,
    required this.report,
    required this.lguColor,
  });

  @override
  State<ReportStatusCard> createState() => _ReportStatusCardState();
}

class _ReportStatusCardState extends State<ReportStatusCard>
    with SingleTickerProviderStateMixin {
  bool _feedbackSubmitted = false;
  bool _checkingFeedback = false;

  // POLISH 1 — pulse animation controller
  late AnimationController _pulseController;
  late Animation<double> _pulseOpacity;

  @override
  void initState() {
    super.initState();
    if (widget.report.status == ReportStatus.solved) {
      _checkFeedbackStatus();
    }

    // Pulse animation for current active step (started in
    // didChangeDependencies, which can read the OS motion setting).
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 1),
    );
    _pulseOpacity = Tween<double>(begin: 0.6, end: 1.0).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Respect the OS "Remove animations" setting: an endlessly pulsing step is
    // exactly what people with vestibular or attention conditions turn off.
    if (MediaQuery.of(context).disableAnimations) {
      _pulseController
        ..stop()
        ..value = 1.0;
    } else if (!_pulseController.isAnimating) {
      _pulseController.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  Future<void> _checkFeedbackStatus() async {
    setState(() => _checkingFeedback = true);
    try {
      final user = FirebaseAuth.instance.currentUser;
      if (user == null) {
        if (mounted) setState(() => _checkingFeedback = false);
        return;
      }
      final doc = await FirebaseFirestore.instance
          .collection('users')
          .doc(widget.report.userId ?? user.uid)
          .collection('reports')
          .doc(widget.report.id)
          .collection('feedback')
          .doc(user.uid)
          .get();
      if (mounted) {
        setState(() {
          _feedbackSubmitted = doc.exists;
          _checkingFeedback = false;
        });
      }
    } catch (_) {
      if (mounted) setState(() => _checkingFeedback = false);
    }
  }

  String _formatDate(DateTime date) {
    return '${date.month}/${date.day}/${date.year}';
  }

  IconData _getStatusIcon(ReportStatus status) {
    switch (status) {
      case ReportStatus.reported:
        return Icons.flag;
      case ReportStatus.acknowledged:
        return Icons.thumb_up_alt_outlined;
      case ReportStatus.underReview:
        return Icons.rate_review;
      case ReportStatus.ongoing:
        return Icons.construction;
      case ReportStatus.solved:
        return Icons.check_circle;
      case ReportStatus.archived:
        return Icons.archive;
      case ReportStatus.closed:
        return Icons.do_not_disturb_on_outlined;
    }
  }

  Color _getStatusColor(ReportStatus status) {
    switch (status) {
      case ReportStatus.reported:
        return Colors.blue.shade700;
      case ReportStatus.acknowledged:
        return Colors.teal.shade700;
      case ReportStatus.underReview:
        return Colors.purple.shade700;
      case ReportStatus.ongoing:
        return Colors.orange.shade700;
      case ReportStatus.solved:
        return Colors.green.shade700;
      case ReportStatus.archived:
        return Colors.grey.shade600;
      case ReportStatus.closed:
        return Colors.blueGrey.shade600;
    }
  }

  String _getStatusText(ReportStatus status) {
    switch (status) {
      case ReportStatus.reported:
        return 'Reported';
      case ReportStatus.acknowledged:
        return 'Acknowledged';
      case ReportStatus.underReview:
        return 'Under Review';
      case ReportStatus.ongoing:
        return 'Ongoing Process';
      case ReportStatus.solved:
        return 'Problem Solved';
      case ReportStatus.archived:
        return 'Archived';
      case ReportStatus.closed:
        return 'Closed — no action taken';
    }
  }

  // ── POLISH 1: Animated Step Tracker ─────────────────────────────────────
  int _currentStep(ReportStatus status) {
    switch (status) {
      case ReportStatus.reported:
        return 0;
      case ReportStatus.acknowledged:
        return 1;
      case ReportStatus.underReview:
        return 2;
      case ReportStatus.ongoing:
        return 3;
      case ReportStatus.solved:
      case ReportStatus.archived:
        return 4;
      // Never drawn: a closed report shows _buildClosedNotice instead.
      case ReportStatus.closed:
        return 0;
    }
  }

  // Shown to the reporter when their report was closed without action. It
  // names the category only: the admin's free-text reason may hold internal
  // notes, so it is not displayed here.
  Widget _buildClosedNotice() {
    final r = widget.report;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.blueGrey.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.blueGrey.withValues(alpha: 0.35)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Closed without action: ${ProblemReport.dispositionLabel(r.disposition)}',
            style: TextStyle(
              fontWeight: FontWeight.w700,
              fontSize: 13,
              color: Colors.blueGrey.shade700,
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'The LGU reviewed this report and closed it without action. If you '
            'believe this is a mistake, contact your LGU or file a new report '
            'with more detail.',
            style: TextStyle(fontSize: 12, height: 1.35),
          ),
        ],
      ),
    );
  }

  Widget _buildStepTracker() {
    final step = _currentStep(widget.report.status);
    // Terminal state: the report is resolved, so the final node is completed,
    // not "in progress". Without this, the last (Resolved) circle stays as a
    // pulsing active outline and never shows its checkmark.
    final isResolved = widget.report.status == ReportStatus.solved ||
        widget.report.status == ReportStatus.archived;
    const stepLabels = ['Reported', 'Acknowledged', 'Under Review', 'In Progress', 'Resolved'];
    // Done/current steps in the shared success green at 4.5:1 (green.shade600
    // was 3:1 as text); later steps' labels in the muted text colour.
    final activeColor = ColorUtils.readableAccentOf(context, AppColors.success);
    const greyColor = Color(0xFFBDBDBD);
    final mutedLabel = Theme.of(context).colorScheme.onSurfaceVariant;
    const size = 20.0;

    // Responsive stepper. Five labels side by side need ~420 logical px, so on
    // phones they were being clipped. Each step is now an equal-width cell
    // (circle centred, connector halves either side), so the circles fit any
    // width; the labels row only appears when there is room for it, and
    // otherwise one clear line states the current step. Screen readers get a
    // single summary instead of five fragments.
    final current = step.clamp(0, stepLabels.length - 1);
    final summary = isResolved
        ? 'Resolved'
        : 'Step ${current + 1} of ${stepLabels.length} · ${stepLabels[current]}';

    Color nodeColor(int i) {
      final done = step > i || (isResolved && step == i);
      return done || (step == i && !isResolved) ? activeColor : mutedLabel;
    }

    Widget node(int i) {
      final isDone = step > i || (isResolved && step == i);
      final isActive = step == i && !isResolved;
      Widget circle = AnimatedContainer(
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOut,
        width: size,
        height: size,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: isDone ? activeColor : Colors.transparent,
          border: isDone
              ? null
              : Border.all(color: isActive ? activeColor : greyColor, width: 1.5),
        ),
        child: isDone ? const Icon(Icons.check, size: 12, color: Colors.white) : null,
      );
      if (isActive) {
        circle = AnimatedBuilder(
          animation: _pulseOpacity,
          builder: (_, child) => Opacity(opacity: _pulseOpacity.value, child: child),
          child: circle,
        );
      }
      Widget half(bool show, bool done) => Expanded(
            child: Container(
              height: 2,
              color: show ? (done ? activeColor : greyColor) : Colors.transparent,
            ),
          );
      // Left half joins step i-1 -> i; right half joins step i -> i+1.
      return Expanded(
        child: Row(children: [
          half(i > 0, step >= i),
          circle,
          half(i < stepLabels.length - 1, step > i),
        ]),
      );
    }

    return Semantics(
      label: 'Report progress: $summary',
      excludeSemantics: true,
      child: LayoutBuilder(builder: (context, c) {
        final scale = MediaQuery.textScalerOf(context).scale(1);
        final roomForLabels = c.maxWidth >= 420 * scale;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(children: List.generate(stepLabels.length, node)),
            const SizedBox(height: 6),
            if (roomForLabels)
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: List.generate(
                  stepLabels.length,
                  (i) => Expanded(
                    child: Text(
                      stepLabels[i],
                      textAlign: TextAlign.center,
                      maxLines: 2,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: nodeColor(i),
                      ),
                    ),
                  ),
                ),
              )
            else
              Text(
                summary,
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: activeColor,
                ),
              ),
          ],
        );
      }),
    );
  }

  // ── POLISH 2: Premium Feedback Star Rating Sheet ─────────────────────────
  void _showRatingSheet() {
    int selectedRating = 0;
    int? tappedStar; // triggers scale animation
    final commentController = TextEditingController();
    bool submitting = false;
    bool showThanks = false;

    String _ratingLabel(int rating) {
      switch (rating) {
        case 1:
          return 'Poor — Not resolved';
        case 2:
          return 'Fair — Partially resolved';
        case 3:
          return 'Good — Mostly resolved';
        case 4:
          return 'Very Good — Well handled';
        case 5:
          return 'Excellent! — Fully resolved';
        default:
          return '';
      }
    }

    Color _starColor(int rating) {
      if (rating <= 2) return Colors.orange.shade300;
      if (rating == 3) return Colors.amber;
      return Colors.green;
    }

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            // The theme's surface, so the sheet is dark in dark mode (it was
            // always white, with light text on it in dark mode).
            final sheetTheme = Theme.of(ctx);
            final muted = sheetTheme.colorScheme.onSurfaceVariant;
            if (showThanks) {
              return Container(
                decoration: BoxDecoration(
                  color: sheetTheme.colorScheme.surface,
                  borderRadius:
                      const BorderRadius.vertical(top: Radius.circular(24)),
                ),
                padding: EdgeInsets.fromLTRB(24, 32, 24, MediaQuery.of(ctx).padding.bottom + 48),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.check_circle,
                        color: ColorUtils.readableAccentOf(ctx, AppColors.success),
                        size: 64),
                    const SizedBox(height: 16),
                    const Text(
                      'Thank you!',
                      style:
                          TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Your feedback has been submitted.',
                      style: TextStyle(fontSize: 14, color: muted),
                    ),
                  ],
                ),
              );
            }

            return Container(
              decoration: BoxDecoration(
                color: sheetTheme.colorScheme.surface,
                borderRadius:
                    const BorderRadius.vertical(top: Radius.circular(24)),
              ),
              padding: EdgeInsets.only(
                bottom: MediaQuery.of(ctx).viewInsets.bottom +
                    MediaQuery.of(ctx).padding.bottom + 16,
                left: 24,
                right: 24,
                top: 16,
              ),
              child: SingleChildScrollView(
               child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Container(
                      width: 40,
                      height: 4,
                      decoration: BoxDecoration(
                        color: sheetTheme.dividerColor,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    'How was this resolved?',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 20),
                  // Star rating row with animated scale + color
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(5, (index) {
                      final starIndex = index + 1;
                      final isFilled = starIndex <= selectedRating;
                      final color = selectedRating > 0
                          ? _starColor(selectedRating)
                          : Colors.amber;
                      // A 48 dp button per star that a screen reader names
                      // ("Rate 3 of 5 stars") and marks when chosen.
                      return Semantics(
                        button: true,
                        inMutuallyExclusiveGroup: true,
                        selected: selectedRating == starIndex,
                        label: AppStrings.get('rpRateStar')
                            .replaceAll('{n}', '$starIndex'),
                        excludeSemantics: true,
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () {
                            setSheetState(() {
                              selectedRating = starIndex;
                              tappedStar = starIndex;
                            });
                            // Reset tappedStar after animation
                            Future.delayed(
                                const Duration(milliseconds: 150), () {
                              if (ctx.mounted) {
                                setSheetState(() => tappedStar = null);
                              }
                            });
                          },
                          child: SizedBox(
                            width: 48,
                            height: 48,
                            child: Center(
                              child: AnimatedScale(
                                scale: tappedStar == starIndex ? 1.3 : 1.0,
                                duration: const Duration(milliseconds: 150),
                                child: Icon(
                                  isFilled ? Icons.star : Icons.star_border,
                                  color: isFilled ? color : muted,
                                  size: 36,
                                ),
                              ),
                            ),
                          ),
                        ),
                      );
                    }),
                  ),
                  const SizedBox(height: 8),
                  // Rating label with AnimatedSwitcher fade
                  SizedBox(
                    height: 24,
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 200),
                      child: Text(
                        _ratingLabel(selectedRating),
                        key: ValueKey(selectedRating),
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w500,
                          color: selectedRating > 0
                              ? ColorUtils.readableAccentOf(
                                  ctx, _starColor(selectedRating))
                              : Colors.transparent,
                        ),
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: commentController,
                    maxLines: 3,
                    decoration: InputDecoration(
                      hintText: 'Additional comments (optional)',
                      filled: true,
                      fillColor:
                          sheetTheme.colorScheme.surfaceContainerHighest,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(14),
                        borderSide: BorderSide.none,
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  // Animated submit button — grey when no rating, green when rated
                  SizedBox(
                    height: 48,
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 300),
                      decoration: BoxDecoration(
                        color: selectedRating > 0
                            ? const Color(0xFF4CAF50)
                            : sheetTheme.colorScheme.surfaceContainerHighest,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: ElevatedButton(
                        onPressed: (submitting || selectedRating == 0)
                            ? null
                            : () async {
                                final user =
                                    FirebaseAuth.instance.currentUser;
                                if (user == null) return;
                                setSheetState(() => submitting = true);
                                try {
                                  // Write feedback co-located with the report
                                  // at users/{owner}/reports/{id}/feedback/{uid}
                                  // so it matches the security rules and admins
                                  // can read it. (In My Reports the owner is the
                                  // signed-in user.)
                                  await FirebaseFirestore.instance
                                      .collection('users')
                                      .doc(widget.report.userId ?? user.uid)
                                      .collection('reports')
                                      .doc(widget.report.id)
                                      .collection('feedback')
                                      .doc(user.uid)
                                      .set({
                                    'rating': selectedRating,
                                    'comment':
                                        commentController.text.trim(),
                                    'submittedAt':
                                        FieldValue.serverTimestamp(),
                                    'municipality':
                                        widget.report.municipality,
                                  });
                                  // Show thank-you state for 1.5s then close
                                  setSheetState(() {
                                    submitting = false;
                                    showThanks = true;
                                  });
                                  Future.delayed(
                                      const Duration(milliseconds: 1500), () {
                                    if (ctx.mounted && Navigator.of(ctx).canPop()) {
                                      Navigator.of(ctx).pop();
                                    }
                                    if (mounted) {
                                      setState(
                                          () => _feedbackSubmitted = true);
                                    }
                                  });
                                } catch (e) {
                                  setSheetState(() => submitting = false);
                                  ToastUtils.showError(
                                      'Failed to submit feedback. Try again.');
                                }
                              },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.transparent,
                          shadowColor: Colors.transparent,
                          foregroundColor: Colors.white,
                          disabledBackgroundColor: Colors.transparent,
                          disabledForegroundColor: muted,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14),
                          ),
                          elevation: 0,
                        ),
                        child: submitting
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : const Text('Submit',
                                style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600)),
                      ),
                    ),
                  ),
                ],
               ),
              ),
            );
          },
        );
      },
    ).whenComplete(commentController.dispose);
  }

  // ── POLISH 3: Production-quality Photo Viewer ────────────────────────────
  void _openImageViewer(BuildContext context, String url) {
    bool zoomHintVisible = true;
    bool hintTimerStarted = false;

    showDialog(
      context: context,
      barrierColor: Colors.black87,
      builder: (dialogCtx) {
        return StatefulBuilder(
          builder: (sCtx, setDialogState) {
            // Start zoom-hint timer once on first build
            if (!hintTimerStarted) {
              hintTimerStarted = true;
              Future.delayed(const Duration(seconds: 2), () {
                if (sCtx.mounted) {
                  setDialogState(() => zoomHintVisible = false);
                }
              });
            }

            return Dialog(
              backgroundColor: Colors.black,
              insetPadding: EdgeInsets.zero,
              child: Stack(
                children: [
                  // Full-screen image with swipe-down-to-dismiss
                  SizedBox(
                    width: double.infinity,
                    height: double.infinity,
                    child: GestureDetector(
                      onVerticalDragEnd: (details) {
                        if (details.primaryVelocity != null &&
                            details.primaryVelocity! > 300) {
                          Navigator.of(sCtx).pop();
                        }
                      },
                      child: Hero(
                        tag: 'report_photo_${widget.report.id}',
                        child: InteractiveViewer(
                          minScale: 0.8,
                          maxScale: 5.0,
                          child: Image.network(
                            url,
                            fit: BoxFit.contain,
                            loadingBuilder: (_, child, progress) {
                              if (progress == null) return child;
                              return const Center(
                                child: CircularProgressIndicator(
                                    color: Colors.white),
                              );
                            },
                            errorBuilder: (_, __, ___) => const Center(
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(Icons.broken_image,
                                      size: 64, color: Colors.white54),
                                  SizedBox(height: 12),
                                  Text(
                                    'Image could not be loaded',
                                    style: TextStyle(
                                        color: Colors.white54, fontSize: 14),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  // Floating close button — top right
                  Positioned(
                    top: 40,
                    right: 16,
                    child: CircleAvatar(
                      backgroundColor: Colors.white24,
                      child: IconButton(
                        tooltip: 'Close',
                        icon: const Icon(Icons.close,
                            color: Colors.white, size: 20),
                        onPressed: () => Navigator.of(sCtx).pop(),
                      ),
                    ),
                  ),
                  // Pinch-to-zoom hint — fades out after 2s
                  Positioned(
                    bottom: 32,
                    left: 0,
                    right: 0,
                    child: AnimatedOpacity(
                      opacity: zoomHintVisible ? 1.0 : 0.0,
                      duration: const Duration(milliseconds: 500),
                      child: const Center(
                        child: Text(
                          'Pinch to zoom',
                          style: TextStyle(
                            color: Colors.white70,
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  // ── FEATURE 4: Share report ──────────────────────────────────────────────
  Future<void> _shareReport() async {
    final text =
        'Track my report on One Vizcaya: onevizcaya://status?reportId=${widget.report.id}';
    final uri = Uri(
      scheme: 'sms',
      queryParameters: {'body': text},
    );
    try {
      await launchUrl(uri);
    } catch (_) {
      ToastUtils.showInfo('Could not open share app.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final statusColor = _getStatusColor(widget.report.status);
    final statusText = _getStatusText(widget.report.status);
    final statusIcon = _getStatusIcon(widget.report.status);
    // Priority and status text sit on a wash of their own colour; adjusted
    // to 4.5:1 there (Medium orange, Low green and Ongoing orange were not).
    final surface = Theme.of(context).colorScheme.surface;
    final priorityColor =
        ColorUtils.onOwnTint(widget.report.priority.color, surface, 0.15);
    final statusInk = ColorUtils.onOwnTint(statusColor, surface, 0.1);
    // Contrast-adjusted municipality accent so a dark LGU colour stays legible
    // as foreground text/icons on dark surfaces (dark mode).
    final accent = ColorUtils.readableAccentOf(context, widget.lguColor);

    return Card(
      margin: const EdgeInsets.symmetric(vertical: 8.0, horizontal: 8.0),
      child: Column(
        children: [
          // Priority banner at the top of the card
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
            decoration: BoxDecoration(
              color: widget.report.priority.color.withAlpha((255 * 0.15).round()),
              borderRadius: const BorderRadius.only(
                topLeft: Radius.circular(12),
                topRight: Radius.circular(12),
              ),
            ),
            child: Row(
              children: [
                Icon(widget.report.priority.icon,
                    size: 14, color: priorityColor),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    '${widget.report.priority.displayName} Priority',
                    style: TextStyle(
                      color: priorityColor,
                      fontWeight: FontWeight.bold,
                      fontSize: 12,
                    ),
                  ),
                ),
                Text(
                  'Score: ${widget.report.priorityScore}',
                  style: TextStyle(color: priorityColor, fontSize: 12),
                ),
                if (widget.report.duplicateCount > 0) ...[
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color:
                          priorityColor.withAlpha((255 * 0.2).round()),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      '${widget.report.duplicateCount} similar',
                      style: TextStyle(
                          color: priorityColor,
                          fontSize: 12,
                          fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ],
            ),
          ),
          // Main card content
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Category, then its status on its own line: a long status
                // ("Closed — no action taken") no longer fights the category
                // for one line, and reading order is what-then-status.
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.only(top: 12),
                        child: Text(
                          widget.report.category.displayName,
                          style: Theme.of(context)
                              .textTheme
                              .bodyLarge
                              ?.copyWith(
                                fontWeight: FontWeight.bold,
                                color: accent,
                              ),
                        ),
                      ),
                    ),
                    // 48 dp target with a ripple and a screen-reader name
                    // (was a bare 20 px icon in a GestureDetector).
                    IconButton(
                      onPressed: _shareReport,
                      tooltip: 'Share report',
                      icon: Icon(Icons.share_outlined,
                          size: 20, color: Colors.grey.shade700),
                    ),
                  ],
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: statusColor.withAlpha((255 * 0.1).round()),
                    borderRadius: BorderRadius.circular(20.0),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(statusIcon, color: statusInk, size: 16),
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(
                          statusText,
                          style: TextStyle(
                            color: statusInk,
                            fontWeight: FontWeight.bold,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                // POLISH 1: Animated step tracker
                // A report closed without action is never walked through the
                // stepper (which ends at "Resolved"); say plainly what happened.
                widget.report.status == ReportStatus.closed
                    ? _buildClosedNotice()
                    : _buildStepTracker(),
                // PDRRMO Command Hub progress, when the Hub has sent any.
                if (widget.report.hub != null) ...[
                  const SizedBox(height: 10),
                  HubProgressView(hub: widget.report.hub!, accent: accent),
                ],
                if (widget.report.incidentId != null) ...[
                  const SizedBox(height: 6),
                  IncidentIdLine(incidentId: widget.report.incidentId!),
                ],
                const SizedBox(height: 8),
                const Divider(),
                const SizedBox(height: 8),
                // POLISH 3: Photo thumbnail with Hero tag
                if (widget.report.imageUrl != null &&
                    widget.report.imageUrl!.isNotEmpty) ...[
                  if (widget.report.photoSource != null)
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 3),
                      margin: const EdgeInsets.only(bottom: 6),
                      decoration: BoxDecoration(
                        color: (widget.report.photoSource == 'camera'
                                ? AppColors.success
                                : AppColors.warning)
                            .withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            widget.report.photoSource == 'camera'
                                ? Icons.photo_camera
                                : Icons.photo_library,
                            size: 13,
                            color: ColorUtils.onOwnTint(
                                widget.report.photoSource == 'camera'
                                    ? AppColors.success
                                    : AppColors.warning,
                                surface,
                                0.12),
                          ),
                          const SizedBox(width: 5),
                          Text(
                            widget.report.photoSource == 'camera'
                                ? 'Live camera · GPS-stamped'
                                : 'From gallery · unverified',
                            style: TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.w600,
                              color: ColorUtils.onOwnTint(
                                  widget.report.photoSource == 'camera'
                                      ? AppColors.success
                                      : AppColors.warning,
                                  surface,
                                  0.12),
                            ),
                          ),
                        ],
                      ),
                    ),
                  Semantics(
                    button: true,
                    label: AppStrings.get('rpOpenPhoto'),
                    child: GestureDetector(
                    onTap: () =>
                        _openImageViewer(context, widget.report.imageUrl!),
                    child: Hero(
                      tag: 'report_photo_${widget.report.id}',
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: Image.network(
                          widget.report.imageUrl!,
                          width: 100,
                          height: 100,
                          fit: BoxFit.cover,
                          loadingBuilder: (_, child, progress) {
                            if (progress == null) return child;
                            return Container(
                              width: 100,
                              height: 100,
                              color: Colors.grey.shade200,
                              child: const Center(
                                  child: CircularProgressIndicator(
                                      strokeWidth: 2)),
                            );
                          },
                          errorBuilder: (_, __, ___) => Container(
                            width: 100,
                            height: 100,
                            color: Colors.grey.shade200,
                            child: const Icon(Icons.broken_image,
                                color: Colors.grey),
                          ),
                        ),
                      ),
                    ),
                  ),
                  ),
                  const SizedBox(height: 10),
                ],
                Text(
                  widget.report.description,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    const Icon(Icons.location_on,
                        size: 16, color: Colors.grey),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        widget.report.location,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    const Icon(Icons.calendar_today,
                        size: 16, color: Colors.grey),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Reported on: ${_formatDate(widget.report.reportedAt)}',
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                    ),
                  ],
                ),
                if (widget.report.latitude != null &&
                    widget.report.longitude != null) ...[
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      const Icon(Icons.map,
                          size: 16, color: Colors.grey),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Coordinates: ${widget.report.latitude!.toStringAsFixed(4)}, ${widget.report.longitude!.toStringAsFixed(4)}',
                          style: Theme.of(context)
                              .textTheme
                              .bodySmall
                              ?.copyWith(
                                  color: Theme.of(context)
                                      .colorScheme
                                      .onSurfaceVariant),
                          overflow: TextOverflow.ellipsis,
                          maxLines: 1,
                        ),
                      ),
                    ],
                  ),
                ],
                const SizedBox(height: 12),
                // Bottom row: Rate Resolution + QR. Wraps rather than
                // overflowing a narrow phone or large text.
                Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: 8,
                  runSpacing: 4,
                  children: [
                    // POLISH 2: Rate Resolution / already-rated display
                    if (widget.report.status == ReportStatus.solved &&
                        !_checkingFeedback)
                      _feedbackSubmitted
                          ? Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.check_circle,
                                    size: 14,
                                    color: ColorUtils.readableAccentOf(
                                        context, AppColors.success)),
                                const SizedBox(width: 4),
                                Text(
                                  'Feedback submitted',
                                  style: TextStyle(
                                      fontSize: 12,
                                      color: ColorUtils.readableAccentOf(
                                          context, AppColors.success)),
                                ),
                              ],
                            )
                          : TextButton.icon(
                              icon: const Icon(Icons.star_outline, size: 16),
                              label: const Text('Rate Resolution',
                                  style: TextStyle(fontSize: 12)),
                              onPressed: _showRatingSheet,
                              style: TextButton.styleFrom(
                                foregroundColor: ColorUtils.readableAccentOf(
                                    context, AppColors.warning),
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 8, vertical: 4),
                                minimumSize: const Size(48, 48),
                              ),
                            )
                    else
                      const SizedBox.shrink(),
                    Align(
                      alignment: Alignment.centerRight,
                      child: OutlinedButton.icon(
                        icon: const Icon(Icons.qr_code, size: 16),
                        label: const Text('Show QR',
                            style: TextStyle(fontSize: 12)),
                        onPressed: widget.report.id.isEmpty ? null : () => _showReportQr(context),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: accent,
                          side: BorderSide(color: accent),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 6),
                          minimumSize: const Size(48, 48),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(8),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // The QR holds the report's IDs and nothing else: no account ID, no
  // location, no description (anyone who scans or is sent the picture sees
  // what it holds). The incident ID is what LGU staff look reports up by;
  // the report ID lets the resident's own app find it.
  String _buildQrPayload() =>
      reportQrPayload(widget.report.id, widget.report.incidentId);

  void _showReportQr(BuildContext context) {
    final qrValue = _buildQrPayload();
    final qrKey = GlobalKey();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Theme.of(context).colorScheme.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Container(
        padding: EdgeInsets.only(
          left: 24, right: 24, top: 24,
          bottom: MediaQuery.of(ctx).padding.bottom + 24,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
              'Report QR Code',
              style:
                  TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
            ),
            const SizedBox(height: 16),
            // Wrapped in RepaintBoundary + white padding so it can be captured
            // as a clean, scannable image for saving/sharing.
            RepaintBoundary(
              key: qrKey,
              child: Container(
                color: Colors.white,
                padding: const EdgeInsets.all(16),
                child: QrImageView(
                  data: qrValue,
                  size: 200,
                  backgroundColor: Colors.white,
                ),
              ),
            ),
            const SizedBox(height: 12),
            if (widget.report.incidentId != null)
              SelectableText(
                widget.report.incidentId!,
                style: const TextStyle(
                    fontWeight: FontWeight.w700, fontSize: 15),
                textAlign: TextAlign.center,
              ),
            Text(
              '${widget.report.category.displayName} • ${_getStatusText(widget.report.status)}',
              style: const TextStyle(
                  fontWeight: FontWeight.w600, fontSize: 13),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 4),
            Text(
              'Show to LGU staff, or share/print to track this report',
              style: TextStyle(
                  color: Theme.of(ctx).colorScheme.onSurfaceVariant,
                  fontSize: 12),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => _shareQrImage(qrKey),
                    icon: const Icon(Icons.share, size: 18),
                    label: const Text('Share'),
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: ElevatedButton.icon(
                    onPressed: () => _saveQrImage(qrKey),
                    icon: const Icon(Icons.download, size: 18),
                    label: const Text('Save Image'),
                    style: ElevatedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(vertical: 12),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // Render the QR RepaintBoundary to PNG bytes for save/share.
  Future<Uint8List?> _captureQr(GlobalKey key) async {
    try {
      final boundary =
          key.currentContext?.findRenderObject() as RenderRepaintBoundary?;
      if (boundary == null) return null;
      final image = await boundary.toImage(pixelRatio: 3.0);
      final byteData =
          await image.toByteData(format: ui.ImageByteFormat.png);
      return byteData?.buffer.asUint8List();
    } catch (_) {
      return null;
    }
  }

  Future<File?> _writeTempPng(Uint8List bytes) async {
    try {
      final dir = await getTemporaryDirectory();
      final file = File(
          '${dir.path}/onevizcaya_report_${widget.report.id}.png');
      await file.writeAsBytes(bytes);
      return file;
    } catch (_) {
      return null;
    }
  }

  Future<void> _shareQrImage(GlobalKey key) async {
    final bytes = await _captureQr(key);
    if (bytes == null) {
      ToastUtils.showError('Could not generate QR image.');
      return;
    }
    final file = await _writeTempPng(bytes);
    if (file == null) {
      ToastUtils.showError('Could not prepare QR image.');
      return;
    }
    await SharePlus.instance.share(
      ShareParams(
        files: [XFile(file.path, mimeType: 'image/png')],
        text:
            'One Vizcaya report — ${widget.report.category.displayName} (${_getStatusText(widget.report.status)})',
      ),
    );
  }

  Future<void> _saveQrImage(GlobalKey key) async {
    final bytes = await _captureQr(key);
    if (bytes == null) {
      ToastUtils.showError('Could not generate QR image.');
      return;
    }
    final file = await _writeTempPng(bytes);
    if (file == null) {
      ToastUtils.showError('Could not save QR image.');
      return;
    }
    // Surface the saved file via the share sheet's "Save to Files/Photos"
    // option — avoids platform-specific gallery permissions.
    await SharePlus.instance.share(
      ShareParams(
        files: [XFile(file.path, mimeType: 'image/png')],
        text: 'One Vizcaya report QR',
      ),
    );
    ToastUtils.showInfo('Use "Save to Files" or "Save Image" to keep the QR.');
  }
}

/// `onevizcaya://status?reportId=…[&incidentId=…]`: only the IDs.
String reportQrPayload(String reportId, String? incidentId) => Uri(
      scheme: 'onevizcaya',
      host: 'status',
      queryParameters: {
        'reportId': reportId,
        if (incidentId != null && incidentId.isNotEmpty) 'incidentId': incidentId,
      },
    ).toString();
