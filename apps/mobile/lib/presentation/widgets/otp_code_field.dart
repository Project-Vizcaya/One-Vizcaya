// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../core/l10n/app_strings.dart';
import '../../core/theme/app_colors.dart';
import '../../core/utils/color_utils.dart';

/// The 6-digit SMS code box on the verification screen.
///
/// It has a visible label, offers the phone's SMS-code autofill
/// (oneTimeCode), and keeps only digits before limiting to six, so a pasted
/// "123 456" or "123-456" becomes "123456" instead of "123 45".
class OtpCodeField extends StatelessWidget {
  final TextEditingController controller;
  final ValueChanged<String>? onChanged;
  final ValueChanged<String>? onSubmitted;

  const OtpCodeField({
    super.key,
    required this.controller,
    this.onChanged,
    this.onSubmitted,
  });

  /// Digits only first, then the first six.
  static final List<TextInputFormatter> inputFormatters = [
    FilteringTextInputFormatter.digitsOnly,
    LengthLimitingTextInputFormatter(6),
  ];

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return TextField(
      controller: controller,
      onChanged: onChanged,
      onSubmitted: onSubmitted,
      autofillHints: const [AutofillHints.oneTimeCode],
      keyboardType: TextInputType.number,
      textInputAction: TextInputAction.done,
      inputFormatters: inputFormatters,
      textAlign: TextAlign.center,
      style: const TextStyle(
        fontSize: 28,
        letterSpacing: 10,
        fontWeight: FontWeight.bold,
      ),
      decoration: InputDecoration(
        labelText: AppStrings.get('otpLabel'),
        floatingLabelBehavior: FloatingLabelBehavior.always,
        hintText: '• • • • • •',
        hintStyle: TextStyle(
          color: theme.colorScheme.onSurfaceVariant,
          fontSize: 24,
          letterSpacing: 8,
        ),
        filled: true,
        fillColor: theme.cardColor,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 20,
          vertical: 18,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.fieldBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.fieldBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide(
            color: ColorUtils.readableAccentOf(context, AppColors.success),
            width: 2,
          ),
        ),
      ),
    );
  }
}
