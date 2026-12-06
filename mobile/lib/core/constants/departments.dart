import 'package:flutter/material.dart';

/// The clinic's departments (same list as frontend/src/data/departments.js).
/// The names must match the doctorDepartment values stored on doctors.
class Department {
  final String name;
  final IconData icon;
  final String blurb;

  const Department(this.name, this.icon, this.blurb);
}

const departments = <Department>[
  Department('Pediatrics', Icons.child_care_rounded, 'Babies, children and teens'),
  Department('Orthopedics', Icons.accessibility_new_rounded, 'Bones, joints and sports injuries'),
  Department('Cardiology', Icons.monitor_heart_rounded, 'Heart health and blood pressure'),
  Department('Neurology', Icons.psychology_rounded, 'Brain, nerves, migraines and sleep'),
  Department('Oncology', Icons.biotech_rounded, 'Cancer screening and treatment'),
  Department('Radiology', Icons.document_scanner_rounded, 'X-ray, ultrasound, CT and MRI'),
  Department('Physical Therapy', Icons.directions_walk_rounded, 'Recovery, mobility and rehab'),
  Department('Dermatology', Icons.face_retouching_natural_rounded, 'Skin, hair and nail conditions'),
  Department('ENT', Icons.hearing_rounded, 'Ear, nose and throat'),
];

IconData departmentIcon(String name) => departments
    .firstWhere((d) => d.name == name,
        orElse: () => const Department('', Icons.medical_services_rounded, ''))
    .icon;
