# MediSync: market fit and roadmap

## Who else does this?

Clinic software is a crowded, mature market. In India there are dozens of products for small
clinics, usually priced from about ₹700 to ₹8,000 per month per clinic. Examples include Practo
Ray, Eka Care, MyClinicPartner, EasyClinic and many regional vendors. A low-cost, government-backed
cloud option was also reported in 2026. Globally, the equivalents are tools like Cliniko, Jane
and SimplePractice, plus open-source systems such as OpenEMR and Bahmni.

**What that means for MediSync:** it won't beat established products on breadth. Its realistic
positions are:

1. **A portfolio project** that shows real-world engineering: security, scheduling, medical-records
   privacy, analytics and deployment. This is its main job today.
2. **A light, white-label system** for a single small clinic that wants its own branded booking
   site, without per-appointment fees or a marketplace that also lists competing clinics.
3. **A base to customise** for a specialty (physiotherapy, dental, dermatology) where generic tools fit poorly.

## How it compares with what clinics expect

| Expectation | MediSync today | Gap |
|---|---|---|
| Online booking with real time slots | ✅ Per-doctor schedules, leave days, no double-booking | Online payment or deposit for bookings |
| Doctor's daily view and patient history | ✅ Today screen, history panel, copy last prescription, follow-ups due | Vitals trends over time; lab reports |
| Digital prescriptions | ✅ Printable, with registration number, generic-name reminder | Drug-interaction and allergy cross-checks; e-signature |
| Role-based access and audit trail | ✅ 4 roles, least privilege, audit log | Two-factor login for staff; session timeout |
| Analytics | ✅ Trends, no-show rate, utilisation, busiest hours | Revenue (needs billing) |
| Reminders (SMS / WhatsApp) | ❌ | **Highest-value next feature**: cuts no-shows |
| Billing, invoices, GST | ❌ | Needed before a clinic can drop its current tool |
| ABDM / ABHA integration | ❌ | Needed for government schemes and insurance in India |
| Data-protection duties (DPDP) | Partly: consent is recorded, access is restricted | Patient data export and deletion requests, breach process, privacy policy |
| Backups, uptime, support | Depends on hosting | Paid hosting with point-in-time backups |

## Keeping it light for small clinics

- **Web first, installable:** a Progressive Web App (PWA) works on any phone without an app store. The planned Flutter app can come later and reuse the same API.
- **No extra infrastructure:** one Node server and one database. Avoid microservices, Kubernetes or Redis until there are multiple clinics.
- **Few clicks for staff:** every new feature should remove a step, not add one. The test is "does the receptionist or doctor save time?"
- **Works on cheap hardware and slow internet:** small pages, no heavy chart or UI libraries, server-side pagination.

## Suggested roadmap

**Next (highest impact, small effort)**
1. WhatsApp or SMS reminders 24 hours before a visit, with a confirm or cancel link. This directly attacks the no-show rate shown in Analytics.
2. Walk-in token queue: "You are number 7, about 25 minutes", shown on a waiting-room screen.
3. Prescription templates per doctor, such as "Viral fever" or "Hypertension follow-up".
4. Patient data export and deletion requests (DPDP).

**Then**
5. Billing: consultation fees, receipts, GST invoices, daily cash summary.
6. Lab reports: upload a PDF or image to the visit, stored privately with expiring links.
7. Vitals charts over time (BP, sugar, weight) on the patient history.
8. Two-factor login for staff; automatic logout after inactivity.

**Later**
9. ABDM: verify or create ABHA IDs, link records (milestones M1–M3, needs NHA sandbox certification).
10. Flutter mobile app (patients, doctors, staff) on the same API.
11. Multi-clinic support (a "tenant" per clinic) if it becomes a product for several clinics.
12. Teleconsultation (video), following India's Telemedicine Practice Guidelines.

## Sources

- Clinic software pricing in India: [Cufront comparison](https://www.cufront.com/blog/best-clinic-management-software-small-clinics-india), [EasyClinic cost guide](https://www.easyclinic.io/clinic-management-software-price-india/), [MyClinicPartner](https://myclinicpartner.com/), [OneCity pricing guide](https://onecity.co.in/blog/hospital-management-software-cost-india/)
- ABDM integration: [Nirmitee: milestones M1–M4](https://nirmitee.io/blog/abdm-integration-milestones-m1-m2-m3-m4-multi-software-guide/), [Nirmitee: does your platform need certification?](https://nirmitee.io/blog/does-your-platform-need-abdm-certification-non-hims-guide/), [Accucia: ABDM and DPDP for hospitals](https://www.accucia.com/blog/abdm-and-dpdp-act-for-hospitals-what-your-hms-must-build)
- Prescription rules (NMC): [Medical Dialogues: generic names](https://medicaldialogues.in/news/health/doctors/doctors-should-write-generic-non-proprietary-pharmacological-names-only-nmc-prescription-guidelines-93737), [NMC RMP Regulations 2022 draft (PRS)](https://PRSINDIA.org/files/parliamentry-announcement/2022-06-22/NMC%20RMP%20REGULATIONS%202022%20Draft%20Final%20YM.pdf)
- DPDP Rules 2025 and healthcare: [KPMG](https://kpmg.com/in/en/insights/2025/12/the-privacy-prescription-impact-of-dpdp-act-and-rules-in-healthcare-and-life-sciences-sector.html), [PIB notification](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf), [Mondaq](https://www.mondaq.com/india/healthcare/1722484/health-data-the-dpdp-actnavigating-indias-healthcare-privacy-frontier)

Most of these are vendor or law-firm summaries. Check official NMC, NHA and MeitY texts before
relying on any specific obligation or date.
