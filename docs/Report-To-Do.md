# Report to-do (HetviBarot_169208_DeperiasKere_final.docx, checked 18 Nov 2026)

## 1. Must fix: wrong or missing content

1. **USB barcode scanner (removed from the app on 4 Nov; cards are read by camera only).** Remove it from 1.2 (para 3), 1.5 (para 3), 2.4 (gap 2), 2.5 (para 1), 3.2.1, 3.5.6, 3.6.2, FR-04, the Table 5.1 "USB barcode scanner / Zebra LS2208 / MT0X" row, and the Figure 2.1 diagram ("low-cost USB scanner").
2. **Model figures predate the 4 Nov monotonic retrain.** The abstract already uses the new ones.
   - Table 5.9, gradient boosting row: SCH-01 .452 / .714 / .554 / .787; SCH-02 .494 / .669 / .568 / .842 (ml/README.md).
   - Table 5.10, model column: PR-AUC .586 / .591, AUC .787 / .842, top 10% .705 / .682, Brier .147 / .112 (ml/results/monotonic_report.json, "monotonic").
   - Table 5.11 and the amber recall/precision sentence: rerun `ml/training/threshold_check.py` at 0.27.
   - Share flagged: 40% and 26% (not 27%) in 5.4.3 and 5.5.3.
   - "210 trees … about 165 KB" in 3.2.3 and 5.3.2: the exported model has 196 trees (7 leaves max, monotonic constraints) and is about 150 KB.
   - Discussion and Ch6 "about .55 to .57": still fine.
3. **Acceptance criterion now fails on SCH-01.** 5.4.1 says the model must at least match the career-rate baseline on PR-AUC on both sets. After the retrain, SCH-01 is .586 vs .587. Either reword the criterion or report it as narrowly missed.
4. **Automated test results (Table 5.5) date from 2 Nov (560 tests).** SHAP, invite codes, absence reasons and the DB retry/backup work were added after that. Rerun all three suites, update the counts, date and suite numbers, and change "560" in Table 5.12 and 5.4.4.
5. **"late" status.** 5.3.1 says the status accepted present, absent or late; it is present/absent only. In 3.2.2, say late rows in the historical data were counted as present (train.py does this).
6. **Features added after 2 Nov are missing from Ch3/Ch5.** Add SHAP explanations (up to 4 factors), absence reasons counting only when ≥70% of recent absences have one, no flag before 8 recorded days, and school invite codes (FR-15) to 3.2.3/3.6.4, 3.6.7 and 5.3.1 (Risk prediction, School onboarding).
7. **Table counts.** 3.4.3 says twelve entities (it is thirteen, with school_invites). 3.4.2 class list (StudentCard, ten classes) doesn't match 4.3.2 (fifteen classes, IdCard).
8. **3.4.6 Wireframes** still describes the old screens (PIN login, sync badge, heatmap, trend chart). Match it to Figures 4.8–4.12: sign-in, class register, attendance report, at-risk students, student profile.
9. **Ch4 wireframe captions** still use old names. Use: Sign-in Screen, Class Register Screen, Attendance Report Screen, At-risk Students Screen, Student Profile Screen. Delete the last 4.4 paragraph about the "persistent sync badge".
10. **NFR intro** says "IoT simulation context": change to "offline-first and machine learning context".
11. **1.7 Limitations** says "free hosting plan without persistent storage": now Azure B1 with persistent storage and daily backups. Keep the point that the AWS layer wasn't deployed.
12. **Google sign-in** (3.4.5, 3.6.1, Table 5.2): it is behind a feature flag and off in the live system. Say so.
13. **Ch6 conclusions** list the four gaps wrongly. Use 2.1/2.4's: offline capture, a low-cost entry point, proxy attendance, on-device risk prediction.
14. **Table 5.1:** the second laptop row is a copy of the first (put Benson's real specs), and the phone row says "Android [version]".
15. **Manual tests MT-01, MT-03, MT-04, MT-05** are still [FILL IN] (actual result and verdict).
16. **Screenshots:** the [FILL IN] at the end of 5.3.1 (Figure 5.1 onward) needs real screenshots with captions, or delete it.
17. **5.6 Version control:** "25 August to 2 November … 76 commits, 36 each" is out of date (the evaluated commit is 3b3d0cd, 12 Nov). Recount with `git log`.
18. **Defects table (5.8):** consider adding the later fixes: the service worker failing to load, SHAP factors contradicting the data (fixed by the monotonic retrain), and locked database on start (retry added).

## 2. Citations and references

1. **3.2: `{Citation}` placeholder.** Insert Creswell & Creswell (2023) and add it to References.
2. **Omoso & Nakitare 2026a and 2026b are the same article.** Keep one entry and use "(Omoso & Nakitare, 2026)" everywhere.
3. **Büchel et al. (2023)** (2.3.2, "schools without dedicated IT personnel"): the brief doesn't support this. Remove the claim or find another source, and drop the reference if unused.
4. **2.2.1:** Mazlan & Ahmad (2025) is a Malaysian study with no thirty-minute figure, and it doesn't show paper registers dominate in Kenya. Re-cite or rewrite.
5. **2.4 gap 2:** "RFID and biometrics need a large budget and skilled personnel, while barcode systems do not" is cited to Smart School. That comes from Poul, Aware & Jadhav (2022): cite them and add the reference.
6. **Smart School has two 2026 entries.** Make them (Smart School, 2026a) and (2026b), or cite by title, so each in-text citation points to one entry.
7. **Fix author fields in Zotero:**
   - "Irene.Githinji" → Githinji, I. (2022)
   - "Ltd, R. P." → Raspberry Pi Ltd. (n.d.)
   - "Scrum Guide | Scrum Guides" → Schwaber, K., & Sutherland, J. (2020). The Scrum Guide
   - "Homepage | Ministry of Education" → Ministry of Education (2026)
   - "On-premise—Odoo 17.0 documentation" → Odoo S.A. (2024)
   - "OpenEduCat Pricing" → G2 (2026)
8. **DataReportal** has two entries, one an Adobe "Publish Online" link. Keep the datareportal.com one and fix "(DataReportal., 2025)" / "(Digital 2026, 2025)" in 2.2.2.
9. **2.3.2 capitation figure:** KSh 1,020 per pupil is the primary-school rate, but the project is delimited to secondary schools and 2.2.3 already uses KSh 22,244 (Gikandi, 2026). Redo the calculation with the secondary rate.
10. **Narrative citations:**
    - "(Mazlan & Ahmad, 2025) found" → "Mazlan and Ahmad (2025) found"
    - "The (ITU, 2022) reports" → "ITU (2022) reports"
    - same fix for "(Omoso & Nakitare, 2026) found/identify" and "(Ishaq & Bibi, 2023) ,note".
11. **Typos and grammar:**
    - 1.1: "(Smerillo et al., 2018) Chronic" (missing full stop), "2023). and in Kenya", "(Modachi, 2026, 2026)", "(Modachi, 2026) .Most"
    - 1.2: "(Wangari, 2025). So they stop" (sentence fragment)
    - 1.5: "on device teachers" → "on a device teachers"; "(Wamutoro, M. et al., 2022)" → "(Wamutoro et al., 2022)."
    - 1.7: "(Sun et al., 2023), meant" → "which meant"
    - 2.2: "While this method is familiar and requires no technology" appears twice; "(Ndayi, M. A., 2024)" → "(Ndayi, 2024)"
    - 2.3.2: "2026)That", "2024).The"
    - 3.3.2: "artefacts includes … provides" → "include … provide"

## 3. Front matter

1. Declaration: "made in the research proposal itself" → "in this documentation"; "The proposal of … was reviewed" → "This project documentation by … was reviewed"; dates 11/06/2026 → the November signing date.
2. Acknowledgements: "this Document" → "this project".
3. Right-click → Update field on the Table of Contents, List of Figures and List of Tables. The List of Tables still shows the old Chapter 5 numbering.
4. List of Abbreviations:
   - Remove (not used): 2G, 3G, EMIS, ERD, ICT, MIFARE, OOAD, SPI, UART, UI, UID, UPS, URI, URL.
   - Add: AUC, CI, CSV, HTTPS, JSON, KSh, LCD, ORM, PIN, PR-AUC, QR, ROC, SES, SHAP, SQL.
5. Section 5.2.3 heading in the body may still read "5Deployment"; check after updating the ToC.

## 4. Appendix (per the final-report section of Research Writing for CS 2 Projects – 2026.pdf)

The PDF guide sets the rules: label appendices Appendix A, B, C… (not A1/A2 or 1, 2), give each a descriptive title, start each on a new page, list each in the ToC, order them by first mention in the report, refer to each from the main text, and number their tables and figures by letter (Table A.1, Figure B.1). The Turnitin report is required.

- **Appendix A: Project Schedule and Gantt Chart.** Show activities, milestones and dependencies up to the end of November 2026. Where records allow, show the original plan against actual progress, and explain big changes in the main report (e.g. the switch from RFID to barcodes). Refer to it from 3.3.
- **Appendix B: Selected Code and Implementation Details.** Short, introduced extracts that explain key decisions, each naming its file and the commit (3b3d0cd or the final one). Good candidates:
  - pattern rules (detectPatterns)
  - the JavaScript model scorer and its parity test
  - the sync back-off
  - the CI workflow (.github/workflows/ci.yml)

  No secrets.
- **Appendix C: Supporting Evaluation Evidence.** Contents:
  - the full test summary by suite
  - the manual test steps
  - System screenshots (or keep them in 5.3.1 as the guide prefers)
  - ROC, precision-recall and calibration plots against the career-rate baseline
  - a sample printed ID card
  - an anonymised sample record
- **Appendix D: Plagiarism/Turnitin Report.** It must be for the final submitted version, with the date and similarity summary readable.

## 5. Other points from the PDF guide

1. **Chapter 4 thresholds must be justified or measured.** The guide says not to invent thresholds. NFR-01/02 (two seconds), NFR-03 (one second) and NFR-13 (under five minutes for 30 students) have no measurement in Chapter 5. Either time them on the S21 and add them to Table 5.7, or justify where the figures come from.
2. **Optional (guide: "where practical"):** a compact requirements catalogue with requirement ID, priority, source and verification method (test, demonstration or inspection), tying each FR/NFR to a test in Chapter 5.
3. **Narrative, then diagram, then interpretation:** 4.4.1 (schema) and 4.4.2 (architecture) explain things before the figure but say nothing after it. Add two or three sentences after each figure on what it shows.
4. **5.3.1:** the guide asks for a small anonymised database extract (e.g. three rows of attendance_events) and numbered, captioned screenshots of one full workflow, including an error or validation message (e.g. "card already scanned").
5. **5.3.2:** add a small captioned sample of the dataset (one or two anonymised Daily Attendance rows) next to Table 5.3.
6. **5.4.3 error analysis:** the guide asks for representative failures. Add one or two examples of a false positive and a false negative (e.g. a student flagged red because of a long-past absence streak), not just the confusion matrix.
7. **5.6:** the guide asks you to:
   - name the workflow file (.github/workflows/ci.yml), its trigger and its jobs (tests, then the Docker build and push)
   - link one real Actions run for the deployed commit
   - trace one or two features or fixes through branch, PR and merge to main (e.g. feat/absence-reasons-risk)
   - end with a sentence on how this ties the live system to the reported results
8. **Abstract is about 250 words, at the guide's upper limit.** Trim 10 to 20 words to be safe.
9. **Title (14 words) is within the 12 to 18 word limit.** The Author Oversight section and References are in the right place (after Chapter 6, before the appendices).
