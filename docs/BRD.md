# Go Legal — Business Requirements Document (BRD)

## 1. Introduction
- Purpose: Define business needs, functional requirements, and system expectations for Go Legal, a web and mobile legal consultation platform. Serves stakeholders, product owners, developers, testers, and project managers.
- Scope: Business goals, roles, functional/non-functional requirements, process flows, dashboards, settings, reports, and wireframes overview.
- Background: In India, legal consultation is time-consuming, costly, and often inaccessible. Go Legal digitizes services to make expert consultation available via web and mobile.

## 2. Business Problem Statement
- Difficulty finding the right lawyer.
- High consultation costs and poor transparency.
- Limited access in rural/semi-urban areas.

## 2.1 Proposed Solution
- Online platform to search, book, and consult verified lawyers via chat, audio, and video.

## 3. Business Goals & Objectives
- Easy access to verified professionals.
- Reduce time and cost of consultation.
- Expand lawyers’ reach digitally.
- Transparent pricing and services.
- Build a scalable, secure legal-tech platform.

## 3.1 Scope of Work
- Roles: End User (Client), Lawyer, Admin; secure login/logout for all roles.
- Registration: Email or mobile with OTP; lawyers submit professional details and documents.
- Admin: Verify, approve, or reject registrations; manage roles and permissions.
- Role-based dashboards post-login.
- Search: Specialization, location, experience, ratings; only verified lawyers shown; detailed profiles incl. fees and availability.
- Booking: Chat/audio/video; real-time slot scheduling with slot locking; lawyers can accept/reject.
- Consultation: Secure chat/call/video; timers; auto-end; document sharing.
- Payments: UPI, card, net banking; fee summary before payment; invoice generation; notify lawyers on user payment; release slot on payment failure.
- Dashboards: User profile and appointments; Lawyer appointments, availability, earnings, pending requests; Admin KPIs, users, lawyers, revenue.
- Notifications: In-app, email, SMS.
- Preferences: Users manage payment methods and consultation preferences; Lawyers manage professional details, fees, availability, bank details.
- Reports: Consultations, earnings, revenue; export as Excel/PDF.
- Security: Data security, privacy, role-based access control.
- Out of scope: Court case management, physical services.

## 4. User Roles & Permissions
- User: Register/verify, search/filter, view profiles, book, pay, join consultation, share documents, view history, manage preferences.
- Lawyer: Register/verify, upload documents, manage fees/availability, accept/reject bookings, consult in chat/audio/video, view earnings/payout, documents.
- Admin: Login, approve/reject lawyers, manage users/lawyers/roles/permissions, monitor consultations and revenue, run reports.

## 5. Functional Requirements
- Authentication: JWT-based sessions; OTP verification for registration and password reset.
- Profiles: Lawyer details, fees, availability, documents, ratings.
- Search: Text, specialization, city, experience, rating, fees; pagination and sorting.
- Booking: Select mode, slot, duration, pricing breakdown; slot lock; lawyer accept/reject flow.
- Payments: Razorpay (UPI/card/net banking) integration; order creation and signature verification; invoice generation.
- Real-time: Chat via Socket.io; presence and message persistence; notifications.
- Video/audio: Daily.co room management and embed; call lifecycle sync with consultation status.
- Timers & auto-end: Server-side scheduler to end sessions, compute earnings, notify parties.
- Earnings & payouts: Commission, net amount, pending/settled; payout requests and history.
- Admin: Verification queue, actions with reasons; dashboards and monitoring; revenue KPIs.
- Reports: Generate and export CSV/XLSX/PDF for consultations/earnings/revenue.
- Documents: Cloudinary uploads and storage; list and manage lawyer documents.

## 6. Non-Functional Requirements
- Security: HTTPS, strong JWT, secure secrets, validated inputs, rate limiting.
- Privacy: Role-based access control; data minimization; secure storage of personal data.
- Reliability: Auto-end scheduler; idempotent payment verification; robust error handling.
- Performance: Snappy UI, paginated search; websocket efficiency.
- Scalability: Horizontal scaling for API/websocket; CDN for assets; queue for notifications.
- Maintainability: Modular services, clear contracts, typed frontend, tests.

## 7. Process Flows
- Registration & Verification: Submit → Create OTP → Verify OTP → Set isVerified.
- Lawyer Onboarding: Register → Upload documents → Admin review → Approve/Reject → Become discoverable.
- Search → Profile → Booking → Payment → Consultation: Slot lock → Pay → Notify lawyer → Join chat/audio/video → Auto-end → Earnings computed.
- Password Reset: Send OTP → Verify → Reset password.
- Notifications: Trigger on key events; in-app + optional email/SMS.

## 8. Dashboards
- User: Profile summary, upcoming & history, notifications, invoices.
- Lawyer: Today/upcoming/completed, fees and availability, earnings and payout status, documents.
- Admin: KPIs (users, lawyers, consultations, revenue), pending verifications with actions, monitoring list.

## 9. Reports
- Consultations by date, mode, status; earnings by lawyer; platform revenue.
- Export formats: CSV/XLSX/PDF.

## 10. Settings
- User: Payment methods, preferences, notifications.
- Lawyer: Professional details, fees, availability, languages, bank details.
- Admin: Roles and permissions, rate limits, configuration.

## 11. Wireframes (Textual)
- Home: Hero, feature cards, categories grid, how-it-works, CTA.
- Search: Filters header; results grid with key info and link to profile.
- Profile: Bio, fees, availability, book CTA.
- Booking: Mode selection, slot picker, price breakdown, pay.
- Chat/Call/Video: Room view with timer and document sharing.
- Dashboards: Cards and lists per role; actions as buttons.
- Admin: Pending list with approve/reject; KPIs overview.

## 12. Acceptance Criteria & Test Checklist
- User can register, verify OTP, and login; flows return proper responses and state persists.
- Lawyer can register, upload documents, and becomes visible after approval.
- Admin can approve/reject with reasons; status updates reflect across search and dashboards.
- Search filters return only verified lawyers; pagination and sorting behave correctly.
- Booking produces a price breakdown, locks slots, and handles lawyer accept/reject.
- Payment completes with signature verification; invoice generated; slot released on failure.
- Real-time chat persists and broadcasts messages; joining/leaving works reliably.
- Video/audio starts and ends cleanly; room created/deleted; status synced.
- Auto-end scheduler updates consultations and creates earnings.
- Lawyer earnings list and payout requests behave correctly; histories tracked.
- Admin monitoring shows active/ended consultations and KPIs.
- Notifications arrive on registration, booking, payment success, end, and approvals.
- Mobile app can login, search, book, chat, and start calls smoothly.

## 13. Production Readiness
- Error handling: Centralized middleware with consistent JSON errors.
- Validation: Schema validation per endpoint; sanitization; strict types in frontend.
- Security: HTTPS, secure secrets, CSP, CORS, rate limits, safe logging (no secrets).
- Observability: Structured logs, request IDs, basic metrics and health endpoints.

## 14. Out of Scope
- Court case management, filings, and physical legal services.

## 15. Risks & Mitigations
- Payment discrepancies: Signature verification, idempotency, audit logs.
- OTP delivery issues: Multiple channels (email/SMS) and dev-mode exposure.
- Real-time reliability: Reconnect/backoff and server-side fallbacks.
- Data privacy: RBAC, encrypted secrets, limited data retention.

## 16. Open Questions
- Review policies for lawyer verification and SLA timelines.
- Refund policies and chargeback handling.
- Detailed invoice & tax compliance requirements (GST).

