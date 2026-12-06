import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:intl/intl.dart';

import '../../../../core/utils/dates.dart';
import '../../../../core/utils/validators.dart';
import '../../../auth/data/user_model.dart';

/// The text controllers for a walk-in patient's details (front desk booking).
/// Owned by the booking screen, which disposes them.
class WalkInControllers {
  final firstName = TextEditingController();
  final lastName = TextEditingController();
  final email = TextEditingController();
  final phone = TextEditingController();
  final nic = TextEditingController();
  final dob = TextEditingController(); // shows "7 Mar 1992"
  String? dobIso; // "1992-03-07", what is sent
  String? gender;

  /// The patient as the booking request needs it. If an account exists with
  /// this email, the server links the visit to it.
  UserModel toPatient() => UserModel(
        id: '',
        firstName: firstName.text.trim(),
        lastName: lastName.text.trim(),
        email: email.text.trim(),
        phone: phone.text.trim(),
        role: 'Patient',
        nic: nic.text.trim(),
        dob: dobIso,
        gender: gender ?? '',
      );

  void dispose() {
    for (final c in [firstName, lastName, email, phone, nic, dob]) {
      c.dispose();
    }
  }
}

/// Form fields for a walk-in patient. Same rules as patient sign-up.
class WalkInFields extends StatefulWidget {
  const WalkInFields({super.key, required this.controllers});

  final WalkInControllers controllers;

  @override
  State<WalkInFields> createState() => _WalkInFieldsState();
}

class _WalkInFieldsState extends State<WalkInFields> {
  WalkInControllers get c => widget.controllers;

  Future<void> _pickDob() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: c.dobIso != null ? Dates.parse(c.dobIso!) : DateTime(now.year - 30),
      firstDate: DateTime(1900),
      lastDate: now,
      helpText: 'Date of birth',
    );
    if (picked == null) return;
    setState(() {
      c.dobIso = Dates.iso(picked);
      c.dob.text = DateFormat('d MMM yyyy').format(picked);
    });
  }

  @override
  Widget build(BuildContext context) {
    const gap = SizedBox(height: 12);
    final digits = FilteringTextInputFormatter.digitsOnly;

    return Column(
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: TextFormField(
                controller: c.firstName,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'First name'),
                validator: Validators.name,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: TextFormField(
                controller: c.lastName,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'Last name'),
                validator: Validators.name,
              ),
            ),
          ],
        ),
        gap,
        TextFormField(
          controller: c.phone,
          keyboardType: TextInputType.phone,
          inputFormatters: [digits, LengthLimitingTextInputFormatter(10)],
          decoration: const InputDecoration(labelText: 'Mobile number', prefixText: '+91  '),
          validator: Validators.phone,
        ),
        gap,
        TextFormField(
          controller: c.email,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(
            labelText: 'Email',
            helperText: "Links the visit to the patient's account if they have one",
          ),
          validator: Validators.email,
        ),
        gap,
        TextFormField(
          controller: c.nic,
          keyboardType: TextInputType.number,
          inputFormatters: [digits, LengthLimitingTextInputFormatter(12)],
          decoration: const InputDecoration(labelText: 'Aadhaar / NIC number'),
          validator: Validators.nic,
        ),
        gap,
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: TextFormField(
                controller: c.dob,
                readOnly: true,
                onTap: _pickDob,
                decoration: const InputDecoration(
                  labelText: 'Birth date',
                  suffixIcon: Icon(Icons.calendar_today_rounded, size: 20),
                ),
                validator: (_) => c.dobIso == null ? 'Required' : null,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: DropdownButtonFormField<String>(
                initialValue: c.gender,
                decoration: const InputDecoration(labelText: 'Gender'),
                items: const [
                  DropdownMenuItem(value: 'Male', child: Text('Male')),
                  DropdownMenuItem(value: 'Female', child: Text('Female')),
                  DropdownMenuItem(value: 'Others', child: Text('Other')),
                ],
                onChanged: (v) => setState(() => c.gender = v),
                validator: (v) => v == null ? 'Required' : null,
              ),
            ),
          ],
        ),
      ],
    );
  }
}
