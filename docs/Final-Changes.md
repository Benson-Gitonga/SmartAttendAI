# Final changes to the report, in document order

Each entry starts with the **opening words of the paragraph as it is now**, so you can find it with Ctrl+F.
Select the whole paragraph and paste the replacement over it.

---

## Front matter

**Declaration – "We declare that this project documentation has not been submitted…"**

> We declare that this project documentation has not been submitted to Strathmore University or any other University for the award of a Degree in Bachelor of Science in Informatics and Computer Science or any other Degree. To the best of our knowledge and belief, this project documentation contains no material previously published or written by another person except where due reference is made in this documentation itself.

**Approval – "The proposal of Barot, Hetvi Dipen…"**

> This project documentation by Barot, Hetvi Dipen and Gitonga, Benson Kamau was reviewed and approved by Dr. Deperias Kerre.

(Leave the supervisor's date blank for Dr. Kerre to fill in when he signs.)

**Acknowledgements – "The authors would like to express their sincere gratitude…"**

> The authors would like to express their sincere gratitude to their supervisor, Dr. Deperias Kerre, for his guidance, constructive feedback, and continued support throughout the development of this project. His expertise and willingness to engage with the technical and academic dimensions of this project have been invaluable in shaping its direction and rigor.

**Abstract – "Student attendance is a strong early sign…"** (about 20 words shorter)

> Student attendance is a strong early sign of disengagement and dropout, yet many secondary schools in Nairobi still record it in paper registers that give no warning until absence has become severe. Digital alternatives often depend on stable internet or costly RFID and fingerprint hardware that low-income schools cannot afford. This project developed SmartAttend AI, a low-cost, three-tier, offline-first attendance management system with machine learning risk prediction, built with an agile approach for Angaza. The progressive web app saved every record on the teacher's phone first, and a school server on Azure received records whenever a connection was available. Teachers marked the register by hand or scanned the barcode on each student's ID card with the device camera, so no special hardware was needed. A gradient boosting model, trained on attendance records from two Nairobi secondary schools covering 2017 to 2024, predicted whether a student would miss at least 30 percent of school days in the next four weeks. It ran on the device and explained each flag in plain language. On held-out data it reached an F1-score of .554 and an AUC of .787, and on an unseen school .568 and .842, close to a baseline using each student's long-run attendance rate. The system passed its automated tests but has not yet been piloted in a school. The project showed that attendance capture and early warning can run together on an ordinary phone without a connection.

---

## Chapter 1

**1.1 – "Attendance is one of the most direct predictors…"**

> Attendance is one of the most direct predictors of student performance and school completion. A student who is regularly absent falls behind academically, loses peer connections, and is far more likely to leave school early, with dropout listed among the main consequences of absenteeism in Kenyan schools (Kiprop-Marakis, 2022). Long-term evidence shows how large this effect can be. In a study of 1,148 low-income students, 15 percent were chronically absent, and chronic absence in the early middle grades lowered the probability of graduating within four years by 18 percentage points and of completing high school by age 21 by 11 percentage points (Smerillo et al., 2018). Chronic absenteeism is also a concern across low- and middle-income countries (Rahman et al., 2023), and in Kenya, a national study of Form Two learners found that about 63 percent of sampled students reported being absent during the school term (Githinji, 2022).

**1.1 – "In Kenya the problem is especially visible…"**

> In Kenya the problem is especially visible in the informal settlements and peri-urban areas of Nairobi, where distance to school, household poverty, and unpaid fees all contribute to irregular attendance. Even so, the way most Kenyan schools track attendance has changed very little. Paper registers remain the standard: a teacher calls the roll, marks each name present or absent, and files the register (Modachi, 2026). Absences are tallied by hand at the end of term, so patterns go unnoticed, nobody is alerted when a student begins to disengage, and an administrator who needs the figures must collect them from each classroom (Sälzer et al., 2024).

**1.1 – "Digital attendance tools exist, but most assume stable internet…"**

> Digital attendance tools exist, but most assume stable internet, which many Kenyan schools do not have; one report put the share of schools without internet at 65 percent (Wangari, 2025). Cloud-based systems that need a live connection stop working when the network drops. RFID and biometric systems reduce the manual work, but they depend on readers and other equipment that low-income schools struggle to afford (Modachi, 2026). Most of these tools also record absences after they happen rather than warn staff about what is likely to come next. There is therefore a gap for a low-cost system that works offline, needs no special hardware, and gives teachers an early warning.

**1.1 – "Closing this gap matters beyond the classroom register…"**

> Closing this gap matters beyond the classroom register. An early warning gives a teacher time to follow up with a student before absences become severe, while reliable attendance records support the data-driven decisions expected of Kenyan secondary schools (Omoso & Nakitare, 2026).

**1.1 – "In this project, a three-tier offline-first attendance management system…"** (fixes the present tense "automates")

> In this project, a three-tier offline-first attendance management system called SmartAttend was developed. Tier 1 was a Progressive Web Application that ran on any Android phone with Chrome and saved every record on the device first. Tier 2 was a Node.js server with a SQLite database that managed school accounts, rosters and synchronisation, and Tier 3 was a cloud layer designed on AWS to keep a central copy of the records. A barcode printed on each student's school ID automated capture without any special hardware, since a phone camera could read it, and teachers could still mark the register by hand. Absence risk was predicted by a gradient boosting model that used twelve attendance-based features to estimate the chance that a student would miss at least 30 percent of school days in the next four weeks. The model ran directly on the phone, so risk flags worked without a connection, and two simple rules raised the flag when a student had already missed four days in a row or kept missing the same weekday. The model was trained and evaluated on real attendance data from Angaza Center CSG, covering two secondary schools in Nairobi from January 2017 to November 2024.

**1.2 – "The reality in most low-income and peri-urban schools…"**

> The reality in most low-income and peri-urban schools in Nairobi is far from this. Attendance is still recorded in paper registers, which are slow, easy to falsify, and unable to produce any analysis or early warning. Digital alternatives depend on stable internet that these schools cannot guarantee, so they stop working on any day the network is unavailable (Wangari, 2025). Automated options based on RFID or fingerprint readers add equipment costs that put them out of reach for the institutions that need them most (Chweya et al., 2026). As a result, chronic absenteeism often goes undetected until a student has effectively stopped attending school, since schools without structured attendance monitoring struggle to act early (Sälzer et al., 2024).

**1.5 Justification – "The justification for this project is both practical and systemic…"**

> The justification for this project is both practical and systemic. At the school level, teachers have no tool that tells them which students are beginning to slip. They rely on memory or end-of-term tallies that come too late to make a difference. The system addressed this by showing risk flags and attendance patterns in plain language on devices teachers already carry, improving their ability to follow up before absenteeism becomes severe. At the administrative level, school administrators lack a reliable source of attendance data across classrooms, so decisions about resource allocation, staffing, and parental engagement are often made without it, as education data is rarely used for strategic decisions (Wamutoro et al., 2022).

**1.7 Limitations – "The primary limitation of this project was access to schools…"**

> The primary limitation of this project was access to schools for requirements gathering and real-world piloting, since approval from school administrations and the county education office took time and was not fully within the team's control. A second limitation was the variety of Android devices used by teachers (Sun et al., 2023), which meant the application had to work across a range of screen sizes and browser versions. A third limitation was the geographic concentration of the training data. Both datasets from Angaza Center CSG came from a similar socioeconomic and geographic context within Nairobi, so the model may not generalise to schools in other regions of Kenya without further evaluation. A fourth limitation was infrastructure cost. The live system ran on a single Azure App Service B1 plan under an Azure for Students subscription, with persistent storage and daily backups, and the AWS cloud layer and its SMS alerts were built but not deployed.

---

## Chapter 2

**2.2 – "Student attendance management in Kenyan schools remains largely dependent…"**

> Student attendance management in Kenyan schools remains largely dependent on manual, paper-based processes (Modachi, 2026). A teacher calls the roll, marks each student present or absent against a printed class list, and files the register at the end of the day. While this method is familiar and requires no technology, it carries operational and analytical limitations, and official school records are not always accurate enough to rely on alone (Evans & Mendez Acosta, 2023). Secondary school dropout in Kenya stood at 30 percent in 2016 (Ndayi, 2024), which shows the scale of the problem schools face without a way of detecting early warning signs. Absence accumulates silently, with no automated signal to prompt intervention until it is too late.

**2.2.1 – "Paper registers are the dominant attendance tracking method…"** (the thirty-minute claim is removed)

> Paper registers are the dominant attendance tracking method across public primary and secondary schools in Kenya (Modachi, 2026). They take up teaching time every day, and they are easy to falsify, with no mechanism to verify that a recorded presence reflects actual student attendance. Critically, they offer no analytical capability. A teacher cannot readily detect, from a folder of paper registers, that a particular student has been absent every Monday for six consecutive weeks. That kind of pattern recognition requires aggregation and analysis that paper cannot support, meaning early warning signals go unnoticed until absences have already become severe (Omoso & Nakitare, 2026).

**2.2.2 – "Digital attendance solutions exist but most assume…"**

> Digital attendance solutions exist but most assume a level of internet connectivity that low-income and peri-urban schools in Nairobi cannot reliably provide. ITU (2022) reports that network quality in underserved urban and peri-urban areas of sub-Saharan Africa remains well below what is required to support real-time cloud applications. Kenya shows the gap between owning a device and being connected: cellular mobile connections were equivalent to 121 percent of the population in early 2025 (DataReportal, 2025a), yet only 40.5 percent of people were using the internet at the end of 2025 (DataReportal, 2025b). When a cloud-dependent attendance system loses its network connection, it does not degrade gracefully. It fails entirely, meaning attendance goes unrecorded for the duration of the outage with no fallback available to the teacher.

**2.2.4 – "Even where schools manage to collect attendance data digitally…"**

> Even where schools manage to collect attendance data digitally, there is rarely an analytics layer that makes that data useful on a day-to-day basis. Omoso and Nakitare (2026) found that the primary barriers to data-driven decision making in Kenyan secondary schools are inefficient data systems and the inaccessibility of actionable information at the point where decisions need to be made. Without a system that automatically surfaces early warning signs, teachers rely on memory and end-of-term tallies that arrive too late to make a meaningful difference for students who have already begun to disengage. This gap between data collection and actionable insight is one of the most significant limitations of the current state of attendance management in low-connectivity school environments.

**2.3.1 I-Attend – "I-Attend is a web-based attendance system…"**

> I-Attend is a web-based attendance system for secondary schools, developed in Malaysia, that combines RFID scanning with cloud storage. Its hardware consists of an MFRC522 RFID reader, an ESP32 controller and an LCD screen, and attendance records are stored in Firebase, where administrators and teachers can view them through a web application. Mazlan and Ahmad (2025) evaluated the system through functionality and usability testing, reporting a mean score of 4.57 for satisfaction and 4.71 for ease of use. These results show that automated capture can address the time, error and data retrieval problems of manual registers.

**2.3.2 OpenEduCat – "The technical limitations of this architecture become apparent…"**

> The technical limitations of this architecture become apparent when considered against the constraints of low-resource school deployment. As OpenEduCat documents, the attendance module shares the same database, server, backup schedule, and monitoring infrastructure as every other module on the platform (OpenEduCat, 2026), meaning the full Odoo stack must be operational for attendance to function at all. Odoo's minimum recommended server specification is 4 GB of RAM and a multi-core x86 processor (Odoo S.A., 2024). The Raspberry Pi 4, by contrast, ships with an ARM Cortex A72 processor clocked at 1.8 GHz and a maximum of 8 GB of shared memory (Raspberry Pi Ltd., n.d.). While the raw memory ceiling overlaps, the ARM architecture and the way the Odoo ORM layer issues multiple sequential SQL queries per page render mean that concurrent load from several readers would produce response latency that makes the system impractical in a school gate context. The system also assumes persistent network connectivity for real-time module syncing and does not include a local event queue or offline data layer (OpenEduCat, 2026), meaning attendance events are lost rather than buffered when network access is unavailable.

**2.3.2 OpenEduCat – "The cost barrier compounds the technical constraints…"** (uses the capitation figure from 2.2.3; the Ministry citation is gone)

> The cost barrier compounds the technical constraints. According to pricing data published on the G2 software comparison platform, OpenEduCat's entry-level cloud plan starts at $444 per year for 25 users (G2, 2026). That figure covers software licensing only. Each gate-level RFID reader must be procured separately, and RFID terminals available in Nairobi are priced at between KSh 19,200 and KSh 25,000 per unit (ZKTeco Time Attendance - Mtech Technologies, 2026), equivalent to approximately $148 to $193 at the exchange rate prevailing at the time of writing. A school operating two entry gates would therefore face a first-year outlay of more than $700, or over KSh 90,000, before installation, configuration, or staff training costs are included. Measured against the capitation a secondary school actually receives, about KSh 17,339 per learner per year (Gikandi, 2026), this is roughly 1 percent of the annual grant for a school of 500 students. The amount is not large on its own, but the licence must be paid again every year, it comes on top of a server and the technical skill to run it, and it competes with every other operational cost that the same grant must cover.

**2.3.2 OpenEduCat – "OpenEduCat does publish a free Community Edition…"** (the Büchel claim is removed)

> OpenEduCat does publish a free Community Edition that includes the full attendance module (OpenEduCat, 2026). However, this option requires a school to self-host the Odoo application on its own server, manage updates and security patches itself, and procure and configure compatible hardware without vendor support. For a school without its own technical staff, running an enterprise resource planning framework in this way is not a realistic option. The system therefore presents a binary adoption barrier: a school commits to the full technical and financial stack, or it cannot use the system at all.

**2.3.3 Smart School – "Smart School is a school management system developed by QDOCS…"**

> Smart School is a school management system developed by QDOCS for primary schools, high schools and other institutions (Smart School: School Management System, 2026). Its QR Code Attendance add-on allows students and staff to mark attendance by scanning an ID card printed with either a QR code or a barcode, using a phone, tablet, or laptop with a webcam. No biometric hardware or third-party application is required (Smart School QR Code Attendance, 2026). The system detects duplicate scans, marks absent students automatically, sends absence notifications, and gives the administrator reports on attendance submissions by device or IP address. This shows that barcode capture on school ID cards is already a practical alternative to RFID readers, using equipment a school is likely to own.

**2.3.3 Smart School – "The design nevertheless has limitations…"**

> The design nevertheless has limitations in low-connectivity schools. The add-on requires Smart School to be installed on a server running PHP and MySQL, and attendance is submitted to that server in real time (Smart School QR Code Attendance, 2026), so the school must host and maintain the system itself. Its published documentation does not describe offline use, which suggests that a scanning device must be able to reach the server when a card is read. The software itself is inexpensive, at $59 for the main system and $49 for the add-on (Smart School: School Management System, 2026; Smart School QR Code Attendance, 2026), but those prices exclude the server and the technical skill needed to run it. Smart School also reports what has already happened. Its attendance reports and absence notifications do not predict which students are at risk of persistent absenteeism.

**2.4 – "The first is the lack of offline-first design for schools…"**

> The first is the lack of offline-first design for schools. All three systems rely on network access for core functions, which is a critical weakness in low-connectivity environments, where network quality falls short of what real-time applications require (ITU, 2022). Ishaq and Bibi (2023) note that connectivity is one of the main challenges for cloud-based attendance architectures. Smart School avoids dedicated readers, but it submits attendance to a server in real time and does not document any offline mode. This project addressed the gap by treating the teacher's phone as the primary store for class registers and synchronisation as a secondary process, so the system remained usable whether or not a connection existed on a given day.

**2.4 – "The second gap is the lack of a low-cost entry point…"** (needs the Poul reference added, see References)

> The second gap is the lack of a low-cost entry point. Cost is a recognised challenge for RFID in education (Chweya et al., 2026), and RFID and biometric technologies need a large budget and skilled personnel, while barcode systems do not (Poul et al., 2022). Barcode capture has also been shown to shorten the attendance process considerably (Haq, 2023). Even so, Smart School requires a school to host and maintain its own server, and OpenEduCat adds both a licence and reader hardware. This project addressed the gap by starting with a teacher's existing Android phone, with manual marking always available. A barcode printed on the school ID could then be read by the same phone's camera, with no extra hardware and no per-device licence.

**2.4 – "The fourth gap is the absence of a local, proactive analytics layer…"**

> The fourth gap is the absence of a local, proactive analytics layer. None of the reviewed systems computes risk on the device, works without an internet connection, and gives teachers plain-language alerts about students who may become persistently absent. Omoso and Nakitare (2026) identify the inaccessibility of actionable data at the point of decision as a primary barrier to data-driven practice in Kenyan secondary schools. This project addressed the gap with a gradient boosting model exported to run directly on the phone, supported by two simple rules, so risk flags appeared in the teacher's dashboard regardless of network availability.

---

## Chapter 3

**3.2 – "This project adopted an experimental research paradigm…"** (replaces `{Citation}`)

> This project adopted an experimental research paradigm in which the system was developed, tested, and evaluated under controlled conditions to determine its effectiveness in addressing the identified problem (Creswell & Creswell, 2023). The paradigm was appropriate because the project sought to assess whether an offline-first attendance management system could capture attendance accurately, remain usable in low-connectivity environments, and identify students at risk of persistent absenteeism using a trained machine learning model supported by two simple rules.

**3.2.2 – "The historical data was cleaned before use…"** (no "late" status)

> The historical data was cleaned before use. Admission numbers were converted to a single uppercase format with whitespace removed, the different spellings of attendance status were mapped to present or absent, with late arrivals counted as present, rows with an unrecognised status were dropped, and duplicate records for the same student and date were reduced to one. Absence notes were categorised as fee-related or health-related where possible. Only days marked as school days in each school's calendar were counted, so weekends, public holidays, and inter-term breaks were excluded, and a school day with no record was treated as an absence. Training samples were created at 14-day intervals for each student, and samples within 14 days of a student's first or last record were removed so that students who joined or left did not appear as persistently absent. A fixed random seed of 42 was used for reproducibility.

**3.2.3 – "The tuned gradient boosting model was selected…"** → split into **two paragraphs**

> The tuned gradient boosting model was selected for the application because its small trees could be exported compactly. It used 196 trees with a maximum of seven leaf nodes each, and was constrained so that lower attendance could never lower a student's risk. The red threshold of 0.27 was chosen to maximise F1-score on out-of-fold predictions from the training period, with amber at 0.1575. The model was exported to plain JSON and evaluated in JavaScript on the phone and the server, so no Python service was needed and risk flags worked offline.

> Two rules were added on top of the model, because a model that predicts future absence is not guaranteed to flag a pattern that has already happened. Four or more recorded absences in a row within the last four weeks produced a red flag. Missing the same weekday in three of its last four recorded occurrences produced at least an amber flag. Both patterns had been tested as model features and made no measurable difference, so they were kept as rules. The rules could raise a flag but never lower it, and the score shown to the teacher remained the model's probability.

**3.3 – "This project adopted the Agile Software Development Methodology…"** (design-history sentence removed)

> This project adopted the Agile Software Development Methodology using the Scrum framework (Schwaber & Sutherland, 2020). Agile was appropriate because it supported iterative development, continuous testing, and regular refinement throughout the project. The system consisted of several connected components, including attendance capture, barcode scanning, predictive analytics, offline data management, and synchronisation. These components needed a flexible approach that allowed features to be developed, tested, and improved incrementally.

**3.3.2 – "Design artefacts includes the use case diagram…"**

> Design artefacts included the use case diagram, class diagram, sequence diagram, activity diagram, entity relationship diagram, logical database schema, system architecture diagram, and interface wireframes. These artefacts provided a blueprint for system implementation and ensured that the solution aligned with the identified requirements. The complete set of design artefacts is presented and interpreted in Chapter Four.

**3.4.5 – "In Tier 2, a Node.js and Express server handles accounts…"**

> In Tier 2, a Node.js and Express server handles accounts, rosters, barcode scans, and synchronisation, storing data in a SQLite database. The server manages its own sign-in with email and password, and it sends invitations and confirmation emails. Google sign-in for linked accounts was also built, but it was turned off in the deployed system. The server also runs the same exported model for the administrator views. A background worker thread is designed to forward records to the cloud using exponential backoff, and it runs only when a cloud address is configured.

**3.4.6 Wireframes – "The five screens were the login screen with PIN access…"**

> The five screens were the sign-in screen, the class register, the attendance report, the at-risk students list, and the student profile. The wireframes were used to check the navigation structure and the order of information on each screen before frontend code was written.

**3.6 Authentication Module – "This module managed user authentication and access control…"**

> This module managed user authentication and access control. Staff signed in with an email and password, and invited users set up their accounts through an emailed link or code. Google sign-in for linked accounts was built but turned off in the deployed system. A PIN could be set to lock the application after a period of inactivity, and each role could access only its own functions.

**3.6 School administration Module – "This module supported the running of each school…"**

> This module supported the running of each school on the system. A school could join in two ways. It could apply online and confirm its email address, after which a system administrator approved it before it could be set up, or it could use an invite code issued by a system administrator, which set the school up as already approved. The school administrator then managed classes, teachers, and students, including importing students from a CSV file, printing student ID cards, and running the scan station.

---

## Chapter 4

**4.2.2 NFR intro – "Non-functional requirements describe how well the system must operate…"**

> Non-functional requirements describe how well the system must operate and the constraints under which it must work. The quality characteristics below were drawn from ISO/IEC 25010:2023 (ISO/IEC 25010:2023 - Systems and Software Engineering — Systems and Software Quality Requirements and Evaluation (SQuaRE) — Product Quality Model, 2023) and selected for the offline-first and machine learning context of this project.

**NFR-01**

> NFR-01: With no network connection, the teacher dashboard shall load from data on the phone within two seconds for a class of 60 students on a mid-range Android phone. Nielsen (1993) gives one second as the limit for keeping a user's flow of thought and ten seconds as the limit for keeping their attention, so two seconds keeps the first screen of the day well inside that range on a phone that is slower than a laptop.

**NFR-02**

> NFR-02: The risk flags for a class shall be recomputed on the phone within two seconds of a roll call being saved, with no network connection. This uses the same limits as NFR-01 (Nielsen, 1993), so a teacher sees updated flags without being left waiting after saving the register.

**NFR-03**

> NFR-03: A scan station shall show the result of each card scan within one second. Students scan one after another in a queue, and a response within one second keeps that flow uninterrupted (Nielsen, 1993).

**NFR-13**

> NFR-13: A teacher with no training beyond one orientation shall be able to complete a roll call for 30 students in under five minutes. This allows about ten seconds per student, roughly the pace of a paper roll call, so the application should be no slower than the register it replaces.

**4.3.1 Use case – "Recording an absence reason extends the roll call…"**

> Recording an absence reason extends the roll call, because a reason is added only when a student is absent. Viewing risk alerts includes viewing the student profile and score explanation, so a teacher cannot act on an alert without first seeing why the student was flagged. The alert use case is drawn with a dashed outline because the cloud tier that sends the alerts was written but not deployed. The two administrator actors carry school onboarding and roster management, so a teacher's work in the system is limited to taking the register and following up students.

**4.4.1 Logical Database Schema – "The logical schema extends the conceptual entity relationship diagram…"** → split into **two paragraphs**

> The logical schema extends the conceptual entity relationship diagram in Figure 4.4 into the tables that were built in the SQLite database on the school server. There were thirteen tables. Each one is shown with its primary key, foreign keys, unique columns and data types. To keep the figure readable, foreign keys are labelled inline with the table they point to instead of being drawn as lines. Three groups of tables held the data. The first group held schools and their staff: schools, users, school_invites, email_tokens and setup_codes. The second held the classroom data: class_groups, students, id_cards, attendance_events and follow_ups. The third held the records needed for trust and recovery: attendance_overrides, sync_queue and audit_log. Each attendance event recorded how it was captured, as manual, card or import.

> The schema enforced several rules at the database level and did not leave them to the application alone. A student could have only one attendance record per day. Status was limited to present or absent, and reason was limited to fee, health, other or unknown. Each student could have only one active card. Passwords, email links, set-up codes and invite codes were stored only as hashes. Every correction an administrator made to a saved register was written to attendance_overrides with a required reason, so the original mark was never lost.

**NEW paragraph – insert directly after the caption "Figure 4.6 Logical Database Schema"**

> Read together with the entity relationship diagram, the schema shows that attendance_events was the centre of the design. Every way of capturing attendance, whether a ticked register, a card scan or an import, wrote the same kind of row, and the one-record-per-student-per-day rule meant a scan and a manual mark could never both be stored for the same day. Keeping corrections in attendance_overrides instead of editing rows in place meant the audit trail did not depend on staff remembering to record a change. Risk flags were not stored at all, because they could always be recalculated from the attendance rows.

**NEW paragraph – insert directly after the caption "Figure 4.7 System Architecture Diagram"**

> The diagram shows that the phone did not depend on any tier above it for its daily work. Roll call, scanning and risk scoring all ran in Tier 1, so a lost connection only delayed synchronisation. Each tier kept a record until the next tier confirmed it had been saved, which is what NFR-11 required. Because Tier 3 was not deployed, the live system ended at Tier 2, and the parent SMS path shown in the diagram was not available.

**Wireframe captions** (replace the caption text only)

| Now | Replace with |
|---|---|
| Figure 4.8 Log-in screen | Figure 4.8 Sign-in Screen |
| Figure 4.9 Daily Attendance Capture | Figure 4.9 Class Register Screen |
| Figure 4.10 Attendance Heatmap Wireframe | Figure 4.10 Attendance Report Screen |
| Figure 4.11 Risk Alert Panel Wireframe | Figure 4.11 At-risk Students Screen |
| Figure 4.12 Student Profile View Wireframe | Figure 4.12 Student Profile Screen |

**After Figure 4.12 – "The wireframes confirm all screens are reachable within two taps…"** (the sync badge is gone)

> Taken together, the wireframes show the daily path a teacher was expected to follow: sign in once, take the register, check the report, then act on the at-risk list and the student profile. Every screen could be reached within two taps from the bottom navigation bar, and the register needed only one action for each absent student, which supported the five-minute roll call in NFR-13. Each risk flag carried a text label as well as a colour, as NFR-14 required.

---

## Chapter 5

**Table 5.1, teacher device row, last column – "Manual tests MT01 to MT05 (Table 5.7)"**

> Manual tests MT-01 to MT-05 (Table 5.7)

**Table 5.2, External services row** – change the two cells:

| Software and version | Purpose |
|---|---|
| Brevo; Google sign-in (built, turned off in the live system) | Sending account emails; optional sign-in for linked accounts |

**5.2.3 – "The live deployment was verified through its health route…"**

> The live deployment was verified through its health route at https://smartattend-api.azurewebsites.net/health, which returned status 200 and reported all thirteen database tables on 18 November 2026, after commit 280feb6 had been deployed. A representative end-to-end task was then completed on the deployed system: a teacher signed in, recorded attendance with the phone offline, reconnected, and the records synchronised to the server and appeared on the school administrator's dashboard.

**5.3.1 Database implementation – "The server database was implemented in SQLite…"**

> The server database was implemented in SQLite with the thirteen tables described in Chapter Four. A unique constraint on student and date kept each student to one attendance record per day, and each record's device-generated identifier allowed repeated uploads to be ignored. The status field accepted only present or absent, and the absence reason accepted fee, health, other, or unknown. Corrections by a school administrator were recorded in the attendance_overrides table with the original value and a required reason, so the change remained traceable. The same core data was held in IndexedDB on the phone.

**5.3.1 – "School onboarding. A school applied through a public page…"**

> School onboarding. A school could join in two ways. It could apply through a public page and confirm its email address, after which a system administrator could approve it, and approval sent a set-up link to the school administrator. Alternatively, a system administrator could issue an invite code, which let the invited school set itself up as already approved. Teachers then joined through an emailed link or a code.

**5.3.1 – "Risk prediction. Twelve features were calculated…"**

> Risk prediction. Twelve features were calculated from each student's stored records and passed to the exported model. The fee and health features used absence reasons only when at least 70 percent of the student's recent absences had one, so missing reasons could not make a student look safer than they were. No flag was shown until a student had at least eight recorded school days. The two pattern rules could then raise the flag to amber or red. Each flag came with an explanation of up to four factors, calculated with SHAP values, which showed in plain language what had raised or lowered the score.

**5.3.3 Model packaging – "The model was exported to a JSON file of about 165 KB…"**

> The model was exported to a JSON file of about 150 KB, which was evaluated in JavaScript on the phone and server. Automated tests confirmed that the exported model reproduced the Python model's predictions.

**5.4.2 Defects – "After each correction, the affected behaviour was checked again…"**

> After each correction, the affected behaviour was checked again, and all four corrections were in place before the full automated run on 18 November 2026, in which all 648 tests passed (Table 5.5).

**Table 5.9, row "Gradient boosting (selected)"** – replace the eight numbers:

| SCH-01 precision | SCH-01 recall | SCH-01 F1 | SCH-01 AUC | SCH-02 precision | SCH-02 recall | SCH-02 F1 | SCH-02 AUC |
|---|---|---|---|---|---|---|---|
| .452 | .714 | .554 | .787 | .494 | .669 | .568 | .842 |

(Leave the other rows as they are. The rule-based weighted score row stays.)

**Table 5.10** – replace the two **model** columns (baseline columns stay):

| Measure | SCH-01 model | SCH-01 baseline | SCH-02 model | SCH-02 baseline |
|---|---|---|---|---|
| PR-AUC | .586 | .587 | .591 | .584 |
| AUC-ROC | .787 | .789 | .842 | .833 |
| Precision in top 10% | .705 | .715 | .682 | .682 |
| Brier score (lower is better) | .147 | .162 | .112 | .125 |

**After Table 5.10 – "The model's ranking of students was almost the same as the baseline's…"**

> The model ranked students almost exactly as the baseline did. Its PR-AUC was .586 against .587 on SCH-01 and .591 against .584 on SCH-02, so it met the acceptance criterion on the unseen school and fell short of it by .001 on SCH-01, a difference too small to matter in practice. It therefore added little beyond a student's long-run attendance record. Its main advantage was better-calibrated probabilities, shown by the lower Brier score on both sets. This supported showing the score to teachers as a probability.

**Table 5.11** – replace the numbers:

| Evaluation set | True positives | False positives | False negatives | True negatives |
|---|---|---|---|---|
| SCH-01 test | 1,687 | 2,045 | 676 | 4,976 |
| SCH-02 | 7,671 | 7,857 | 3,796 | 40,663 |

**After Table 5.11 – "False positives were the most common error…"**

> False positives were the most common error, so a teacher following up a red flag would often reach a student who would not go on to be persistently absent. This cost is low, because a follow-up is a conversation and not a penalty. However, the red threshold flagged about 40 percent of SCH-01 samples and 26 percent of SCH-02 samples, which is a heavy load for teachers. Including amber raised recall to .879 and .829, with precision of .350 and .387.

**NEW paragraph – insert directly after the one above (error analysis)**

> The errors followed two clear patterns. A typical false positive was a student whose attendance had settled at a low level. The median false positive had attended about 70 percent of school days in the previous two weeks and about 73 percent over their whole record, and more than 90 percent of false positives had a career attendance rate below 80 percent. These students were close to the 30 percent absence threshold and stayed just under it in the following four weeks, so a teacher would still have had reason to check on them, even though the label counted the flag as wrong. A typical false negative was the opposite: a student with a reasonable record whose attendance dropped suddenly. The median missed student had attended about 86 percent of school days in the previous two weeks and about 82 percent over their record, and received a predicted probability of only about .16. In SCH-01, 34 percent of the missed students, and in SCH-02, 40 percent, had attended at least 90 percent of days in the two weeks before the prediction. Because the model relied mainly on the long-run record, it could not foresee these sudden drops, which is why the four-day streak rule was kept to raise a flag as soon as such a drop appeared.

**5.4.4 – "The automated results in Table 5.5 come from a single full run…"**

> The automated results in Table 5.5 come from a single full run of the test suites on 18 November 2026, at commit 280feb6, covering 648 tests. The model results in Tables 5.9 to 5.11 were measured once with a fixed random seed of 42, on the SCH-01 test period (9,384 samples from 325 students) and on the unseen SCH-02 school (59,987 samples from 917 students), so variability across repeated runs was not measured. The manual tests in Table 5.7 were each carried out once on the Samsung Galaxy S21 Ultra described in Table 5.1.

**Table 5.12, row iii, Evidence cell – "560 passing tests, live deployment, Table 5.7"**

> 648 passing tests, live deployment, Table 5.7

**5.5.2 Discussion – "The system achieved its main technical aim…"**

> The system achieved its main technical aim. Attendance could be recorded and risk flagged on a phone without a connection, and the automated tests confirmed that duplicates, retries, offline scans, and access rules behaved as expected. Capturing attendance by scanning the barcode on each school ID with a phone camera removed the hardware barrier identified in Section 2.4 while keeping automated capture, in line with the low-cost approach of systems such as Smart School. Unlike those systems, SmartAttend combined that capture with offline operation and on-device prediction.

**5.5.3 Limitations – "The model added little beyond the career attendance rate baseline…"**

> The model added little beyond the career attendance rate baseline in ranking students, and at the red threshold it flagged about 40 percent of SCH-01 samples and 26 percent of SCH-02 samples, which could overload teachers in practice. The cloud tier, including parent SMS alerts, was written but not deployed, so the alerting path was not evaluated. Objective i was met through the literature review only, without interviews or surveys with teachers. These limitations mean the conclusions apply to the technical feasibility of the system rather than to its effect in schools.

**5.6 – "Git and GitHub were used to manage the project…"** → replace this paragraph **and** the next one ("The version evaluated and demonstrated is commit 3b3d0cd…") with these **three paragraphs**

> Git and GitHub were used to manage the project between 25 August and 18 November 2026, with work carried out on feature branches for areas such as the Progressive Web Application, onboarding, absence reasons and interface redesign, each merged into main when its tests passed. The main branch recorded 115 commits, of which 106 were non-merge commits: 61 by Benson Gitonga and 45 by Hetvi Barot. The repository contains a README with set-up and test instructions, dependency files, deployment configuration, and an automated test workflow. A .gitignore file keeps out environment files and generated models, and the attendance datasets should not be published.

> The deployed version is built from the main branch by the workflow in .github/workflows/ci.yml. The workflow runs on every push to main, on every pull request, and on demand from the Actions tab, with four jobs: client (PWA), server (Tier 2), ml pipeline, and deploy (Azure). The deploy job runs only for a push to main and only after the client and server jobs pass, and it builds and deploys the Docker image as described in Section 5.2.3, so the live system matches the latest tested commit on main.

> The version evaluated and demonstrated is commit 280feb6 on the main branch, whose image is tagged with that commit identifier in the container registry. Its workflow run passed all four jobs (https://github.com/Benson-Gitonga/SmartAttendAI/actions/runs/44272633532). The last two features in this version can be traced from their branches to main: the use of absence reasons in the risk score was developed on feat/absence-reasons-risk and merged in commit 3b3d0cd, and the renaming of the card table to id_cards was developed on feat/rename-card-table and merged in commit 280feb6.

---

## Chapter 6

**6.2 – "The first two objectives were met through the literature review…"** (gaps now match Section 2.4)

> The first two objectives were met through the literature review. It confirmed that paper registers, late tallies, unreliable internet and hardware cost were the main obstacles schools faced. It also found four gaps in existing systems: reliance on a live connection, the lack of a low-cost entry point, no check against proxy attendance, and no early warning that runs on the device.

---

## References

**Delete these entries**

- Büchel, K., Crossley, C., Cullen, C., & Letsomo, T. (2023)…
- DataReportal. (2025). Publish Online. https://indd.adobe.com/…
- Homepage | Ministry of Education—Kenya. (2026)…
- Omoso, E., & Nakitare, J. (2026b)… (the second, duplicate Omoso entry)

**Replace these entries** (keep them in alphabetical order)

| Now starts with | Replace with |
|---|---|
| Digital 2026: Kenya. (2025, November 8)… | DataReportal. (2025b, November 8). *Digital 2026: Kenya*. https://datareportal.com/reports/digital-2026-kenya |
| Irene.Githinji. (2022, November 13)… | Githinji, I. (2022, November 13). Report: High rate of Form Twos fail to attend school. *People Daily*. https://peopledaily.digital/news/report-high-rate-of-form-twos-fail-to-attend-school |
| Ltd, R. P. (n.d.)… | Raspberry Pi Ltd. (n.d.). *Raspberry Pi 4 Model B specifications*. Retrieved June 5, 2026, from https://www.raspberrypi.com/products/raspberry-pi-4-model-b/specifications/ |
| Omoso, E., & Nakitare, J. (2026a)… | Omoso, E., & Nakitare, J. (2026). Data-driven decision making in Kenyan secondary schools: Enablers and barriers. *Journal of School Leadership, 36*(4), 505–526. https://doi.org/10.1177/10526846261429303 |
| On-premise—Odoo 17.0 documentation. (2024)… | Odoo S.A. (2024). *On-premise*. Odoo 17.0 documentation. https://www.odoo.com/documentation/17.0/administration/on_premise.html |
| OpenEduCat Pricing November 2026. (2026). G2… | G2. (2026). *OpenEduCat pricing*. https://www.g2.com/products/openeducat/pricing |
| Scrum Guide \| Scrum Guides. (2020)… | Schwaber, K., & Sutherland, J. (2020). *The Scrum guide*. https://scrumguides.org/scrum-guide.html |

**Add these entries**

- Creswell, J. W., & Creswell, J. D. (2023). *Research design: Qualitative, quantitative, and mixed methods approaches* (6th ed.). SAGE.
- DataReportal. (2025a). *Digital 2025: Kenya*. https://datareportal.com/reports/digital-2025-kenya
  (Check that the 121 percent mobile connections figure is in this report. If it came from the Adobe file you deleted, use that report's real title and link here instead.)
- Nielsen, J. (1993). *Usability engineering*. Academic Press.
- Poul, … et al. (2022). … *Journal of Advances in Science and Technology, 19*(1), 102–… — **export this one from Zotero**, I don't have the title or authors.

Once these are in, the Zotero-generated in-text citations should read (Githinji, 2022), (Raspberry Pi Ltd., n.d.), (Odoo S.A., 2024), (G2, 2026), (Schwaber & Sutherland, 2020), (Omoso & Nakitare, 2026), (DataReportal, 2025a) and (DataReportal, 2025b), matching the paragraphs above.

---

## Appendices

Replace the current "Appendix / Appendix A1 / Appendix A2" headings with:

- **Appendix A: Project Schedule and Gantt Chart** (move the current Gantt chart here)
- **Appendix B: Selected Code**
- **Appendix C: Supporting Evaluation Evidence**
- **Appendix D: Turnitin Similarity Report**

### Appendix B: Selected Code

**B.1 Evaluating the exported model on the phone** (client/src/lib/riskModel.js)

> The trained model was stored as JSON. Each tree was walked from its root to a leaf using the student's feature values, the leaf values were added to the baseline, and the sum was turned into a probability.

```js
function walkTree(tree, featureVector) {
  let i = 0;
  while (!tree.isLeaf[i]) {
    const v = featureVector[tree.feature[i]];
    const goLeft = v == null || Number.isNaN(v) ? tree.missingLeft[i] : v <= tree.threshold[i];
    i = goLeft ? tree.left[i] : tree.right[i];
  }
  return tree.value[i];
}

export function predictMlProbability(orderedFeatures) {
  let raw = mlModel.baseline;
  for (const tree of mlModel.trees) raw += walkTree(tree, orderedFeatures);
  return sigmoid(raw);
}
```

**B.2 Ignoring repeated uploads on the server** (server/src/routes/sync.js, shortened)

> Each record carried the identifier its device gave it. A record already on the server with the same status and reason was skipped, a changed one was updated, and a second record for the same student and day was refused.

```js
for (const record of records) {
  const existing = findEvent.get(record.eventId);
  if (existing) {
    const { status, reason } = normalize(record);
    if (existing.status === status && existing.reason === reason) {
      skipped.push({ eventId: record.eventId, reason: 'duplicate_event_id' });
    } else {
      acceptUpdate(record, deviceId, existing);
      inserted.push(record.eventId);
    }
    continue;
  }
  const clash = findByStudentDate.get(record.studentId, record.date);
  if (clash) {
    skipped.push({ eventId: record.eventId, reason: 'duplicate_student_date' });
    continue;
  }
  acceptRecord(record, deviceId);
  inserted.push(record.eventId);
}
```

### Appendix C: Supporting Evaluation Evidence

**C.1 Screenshots.** Put the eleven separate screenshots from `docs/figures/screenshots/` here as Figures C.1 to C.11, in the same order as Figure 5.1, with this sentence above them:

> Figures C.1 to C.11 show, at full size, the screens combined in Figure 5.1. They were taken from the demo school on the local development build on 18 November 2026.

| File | Caption |
|---|---|
| figure-5-1-sign-in.jpg | Figure C.1 Sign-in screen |
| figure-5-2-dashboard.jpg | Figure C.2 Teacher dashboard |
| figure-5-3-scan-present.jpg | Figure C.3 Card scanned and student marked present |
| figure-5-4-already-scanned.jpg | Figure C.4 Repeated scan of the same card |
| figure-5-5-register.jpg | Figure C.5 Class register after scanning |
| figure-5-6-at-risk.jpg | Figure C.6 At-risk students |
| figure-5-7-risk-explanation.jpg | Figure C.7 Risk explanation |
| figure-5-8-why-this-score.jpg | Figure C.8 Plain-language explanation of the score |
| figure-5-9-student-profile.jpg | Figure C.9 Student profile |
| figure-5-10-admin-today.jpg | Figure C.10 School administrator's view of the day |
| figure-5-11-id-cards.jpg | Figure C.11 Printable student ID cards |

**C.2 Database extract.** Add as Table C.1, with this sentence above it:

> Table C.1 shows five attendance records saved on 18 November 2026 in the demo school on the local development build, two from card scans and three from the register. The student numbers belong to demo students, not real learners. Identifiers are shortened.

| event_id | admission_no | date | status | reason | capture_method | recorded_by | created_at (UTC) |
|---|---|---|---|---|---|---|---|
| 449b3659… | 3B/002 | 2026-11-18 | present | – | card | teacher@kibera.ac.ke | 08:37:49 |
| f2d31f3d… | 3B/001 | 2026-11-18 | present | – | card | teacher@kibera.ac.ke | 08:37:22 |
| b907951e… | 3B/010 | 2026-11-18 | present | – | manual | teacher@kibera.ac.ke | 08:39:11 |
| bbd7f1b9… | 3B/009 | 2026-11-18 | present | – | manual | teacher@kibera.ac.ke | 08:39:11 |
| d864ae59… | 3B/008 | 2026-11-18 | present | – | manual | teacher@kibera.ac.ke | 08:39:11 |

**C.3 Dataset structure.** Add as Table C.2. Only the columns are shown, because the data use agreement does not allow the records to be published.

> Table C.2 lists the columns of each sheet in the Angaza Center CSG datasets. Both schools' files had the same structure.

| Sheet | Columns |
|---|---|
| Student Profiles | school_id, admission_no, form, gender, year_of_enrolment |
| Daily Attendance | school_id, admission_no, date, form, status |
| Absence Reasons | school_id, admission_no, date, reason_note |
| Term Completion | school_id, admission_no, term, status, dropout_date |
| School Calendar | school_id, date, term, day_type |

---

## Only you can do these

1. **Manual tests MT-01, MT-03, MT-04, MT-05** in Table 5.7 – run them on the S21 Ultra and fill in the [FILL IN] cells. MT-03 needs a printed ID card.
2. **Table 5.1** – the second laptop row currently repeats your laptop's specs. Put in Benson's laptop, and replace "Android [version]" for the S21 Ultra (Settings → About phone → Software information).
3. **Poul et al. (2022)** – add the reference from Zotero.
4. **Turnitin** – paste the similarity report into Appendix D.
5. **Abbreviations list** – check it still matches the text (for example, no IoT if nothing uses it now).
6. **Update fields last** – Ctrl+A, then F9, so the table of contents and the lists of figures and tables pick up the new captions and appendix headings.
7. **Supervisor signature and date** on the approval page.
