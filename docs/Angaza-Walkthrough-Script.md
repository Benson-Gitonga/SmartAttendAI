# SmartAttend for Angaza: walkthrough script (about 8 and a half minutes)

**Audience:** Hunde. **Presenters:** Hetvi (H) and Benson (B).
**Story:** Brian's story shows the problem. Then we follow **Amani Njeri**'s school through all three dashboards: **Angaza** (system admin), **the school** (principal Rose Wairimu), and **the classroom** (teacher Mr. Kiprono), until the system catches what nobody caught for Brian.

**What keeps it simple:** the setup is done **before** the call. Each person is already signed in in their own browser window, so you never type a form or switch accounts on camera.

| Start | Beat | Dashboard | Who |
|---|---|---|---|
| 0:00 | 1. Brian's story (the problem) | none, blank screen | H |
| 1:30 | 2. Angaza decides which schools join | **System admin** | H |
| 2:30 | 3. Rose sets up her school | **School admin** | H |
| 4:15 | 4. Monday morning in Form 2 East | **Teacher** | H |
| 6:45 | 5. Back in the principal's office | **School admin** | H |
| 7:15 | 6. Conclusion: what we delivered, and what's next | slide | B |
| ~8:30 | Questions | | both |

Lines in quotes are what you say. Lines in *italics* are what you click.

---

## Before the call (about 15 minutes, on the morning)

### 1. Reset and generate the past register

Stop the server, then in `server/`:

```bash
npm run db:presentation
```

This writes `docs/presentation/form-2-east-register.csv` (12 students, this term up to yesterday).

**Email is real.** Your `.env` sends email through Brevo, so every account in this demo uses **your own Gmail** (`hdbarot40@gmail.com`, plus `+` aliases, which all land in the same inbox). The links in the emails open `localhost:5173` on your laptop. **Never approve the seeded Kisumu Day or Nyeri High applications**: their addresses are made up, and the emails would bounce.

> If `npm run` says `'node' is not recognized`: `node src/db/init.js --reset && node src/db/seed.js && node src/db/seedDemoData.js && node src/db/seedPresentation.js`

Start both tiers, `cd server && npm run dev` and `cd client && npm run dev`. Then clear the browser's site data (DevTools, Application, Clear site data).

### 2. Do Mathare North's onboarding yourself, off camera

At `http://localhost:5173`, with the emails arriving in your **Gmail**:

| Account | Email | Password |
|---|---|---|
| Principal, Rose Wairimu (Mathare North) | `hdbarot40+rose@gmail.com` | `demo1234` |
| **Teacher, Mr. David Kiprono** | **`hdbarot40@gmail.com`** | **`demo1234`** |
| Principal of the school you approve live (Ruaraka High) | `hdbarot40+ruaraka@gmail.com` | none needed |

`1234` isn't allowed: SmartAttend requires at least 8 characters.

- [ ] Apply: **Mathare North Secondary School**, Nairobi, principal **Rose Wairimu**, `hdbarot40+rose@gmail.com`
- [ ] Gmail: click **Confirm your email**
- [ ] Sign out, open `/#/apply` again, and apply a second time: **Ruaraka High School**, Nairobi, principal **Grace Muthoni**, `hdbarot40+ruaraka@gmail.com`. Gmail: click **Confirm your email**. This is the school you approve live.
- [ ] Sign in as your system admin, then **approve Mathare North only**. Leave **Ruaraka High** pending.
- [ ] Gmail: open the **approved** email link and set password `demo1234` (this signs you in as Rose)
- [ ] Classes: **+ New class**, `Form 2`, `East`
- [ ] Teachers: **+ Invite teacher**, `Mr. David Kiprono`, `hdbarot40@gmail.com`. **Keep the invite email unopened** in Gmail. You open it in window 3 below.
- [ ] Classes: set Form 2 East's teacher to Mr. David Kiprono
- [ ] Students: **Import attendance**, Form 2 East, the CSV
- [ ] Students: **ID cards**. Print **Amani's**, **Achieng Odera's** and **Baraka Mwangi's** cards.

### 3. Three windows, one per person

Each window has its own sign-in, so all three stay signed in at once.

| Window | Browser | Signed in as | Leave it on |
|---|---|---|---|
| **1. Angaza** | Chrome | your system admin | the **Schools** list |
| **2. The school** | Chrome **Incognito** | Rose (`hdbarot40+rose@gmail.com` / `demo1234`) | **Today** |
| **3. The classroom** | **Edge** (or a second Chrome profile) | Mr. Kiprono: copy the invite link from Gmail into this window and set `demo1234`. After that he signs in as **`hdbarot40@gmail.com` / `demo1234`**. | **Scan station**, with DevTools docked on the **Network** tab |

Copy each email link into the right window. Clicking it in Gmail opens whatever browser is your default, which may be signed in as someone else.

Put each window on its own desktop, or arrange them so one click brings each to the front. Zoom in a little (Ctrl and +) so Hunde can read the screen.

### 4. Backup

Record one full run as a screen video. Share the repo with Hunde.

---

## The script

### 0:00 — Beat 1. Brian's story (H, screen blank or a dark slide)

Tell it slowly, and pause at the dots.

> "I'd like you to imagine something.
>
> You're a class teacher at a secondary school in Mathare, Nairobi. Form 2. You have fifty-three students in one room. Every morning you call the register, a paper book, fifty-three names, and then you teach, mark homework, sort out fees letters, and do it all again the next day.
>
> One of those fifty-three is Brian. Quiet, bright, sits near the window. In second term, Brian starts missing Mondays. Just Mondays. One here, one there. Each time it's a single tick missing in a book full of ticks, and on Tuesday he's back, so you don't think twice.
>
> In Form 3 it becomes Mondays *and* Fridays. Then a week away. Nobody calls home, because nobody has added it up. The register is a book on a shelf, not a warning.
>
> Then Form 4, the final year. Brian sits his KCSE… and he doesn't make the grade he needed. And when someone finally flips back through that register, the pattern was there the whole time, two years earlier, in Form 2, on Mondays.
>
> *(pause)*
>
> None of it had to happen. The reason may have been simple: fees, a younger sibling to look after, a job at the market on Mondays. One phone call in Form 2 might have changed it. What was missing wasn't the data, or a teacher who cared. It was an **early warning**.
>
> That's what educators call **persistent absenteeism**: a student who keeps missing school, in a pattern, usually 10% or more of school days. It's one of the earliest signs that a student is heading toward failing or dropping out. In Angaza's schools, with paper registers and unreliable internet, it stays invisible until it's too late.
>
> SmartAttend is that early warning. It has three dashboards, one each for Angaza, the school, and the teacher. Let me show you all three, through one school, and one student named Amani."

### 1:30 — Beat 2. Angaza decides which schools join (H, window 1: system admin)

*Window 1: the **Schools** list. Point at the counts at the top: pending, active.*

> "This is the first dashboard: **Angaza's**. Every school that wants SmartAttend applies on our website: the principal fills in the school, the county, and her work email, and confirms the email. Then it lands here."

*Point at **Mathare North Secondary School**, now **Active**.*

> "A few days ago Rose Wairimu, principal of Mathare North, a few streets from Brian's school, applied. Angaza checked it and approved it. That's Amani's school."

*Point at **Ruaraka High School**, **Pending review**. Click **Approve**, then **Yes, approve**.*

> "Here's another school waiting, Ruaraka High. Angaza reviews it… and approves. Its principal gets an email straight away with a link to set her password. Only checked, real schools get in."

*(Optional: hold up your phone with the "approved" email that just arrived in Gmail.)*

### 2:30 — Beat 3. Rose sets up her school (H, window 2: school admin)

*Window 2: Rose's **Today** page. Point at the "Set up your school" checklist, all done.*

> "The second dashboard is **the school's**. When Rose first signed in, SmartAttend gave her this checklist, and walked her through setting up her school one step at a time."

*Click **Classes**: Form 2 East, with Mr. David Kiprono.*

> "She created her classes, Form 2 East among them…"

*Click **Teachers**: Mr. Kiprono.*

> "…and invited the class teachers. Mr. Kiprono got his own email and set his own password. He only ever sees his own class."

*Click **Students**. Point at the list, then at **Amani Njeri, 2E/005**.*

> "Then the students. Rose already had this term's register on paper. She typed it into a spreadsheet and uploaded it, and the whole class came in at once, with every day's attendance since August. So SmartAttend doesn't start from zero.
>
> And this is Amani. Form 2 East. Fifteen, sits near the back, good at maths."

*Click **ID cards**, then hold up Amani's printed card.*

> "Every student gets a card like this, with a QR code. Tomorrow morning, that card is how the school will know whether Amani came."

### 4:15 — Beat 4. Monday morning in Form 2 East (H, window 3: teacher)

*Window 3: Mr. Kiprono's **Scan station**. Hold **Achieng's** card up to the camera.*

> "The third dashboard: **the teacher's**. Monday, 7:30. Mr. Kiprono is on gate duty with his phone. Achieng arrives, scan, and she's marked present with the time."

*DevTools: set the throttling dropdown to **Offline**. Hold up **Baraka's** card. It shows "Saved on this device".*

> "Now the internet goes, which in these schools is a normal morning. The scan still works. It's saved on the phone and waits."

*Click **Take Attendance**. Mark the class, mark **Amani absent**, and save.*

> "Eight o'clock, the bell. Amani's card never came through the gate. In class, still offline, Mr. Kiprono takes the register, and Amani's desk is empty. Again. On paper this would be one more missing tick. Here it counts."

*Set the dropdown back to **No throttling**.*

> "The connection comes back, and everything sends itself to the school's server and on to the cloud. Nobody presses anything."

*Click **Dashboard**. Sweep across it: attendance today, the 10-day chart, the class calendar, **At-risk students: 2**.*

> "This is his class at a glance: who's in today, the last two weeks, the calendar. And at the top: two students at risk."

*Click **Amani Njeri**. Point at **Why flagged** and read it out.*

> "Amani is flagged **high risk**, and it says why, in plain words. Absent four school days in a row. Missed four of the last four Mondays. Attendance down from 100% to 50% in six weeks. That's Brian's pattern, two years earlier.
>
> Underneath, a machine learning model looks at her whole record. To be honest, it's a modest model, with an F1 of about 0.56, and it gives Amani only about 13%, because most of her term was fine. So we added simple rules a teacher can trust: four days in a row, or the same weekday again and again, raises the flag. The rules caught her even though the model didn't."

*Click **Log a follow-up**: parent call, "Spoke to her mother, Amani has been minding her younger brother on Mondays". Save.*

> "Mr. Kiprono calls home. It turns out Amani has been minding her little brother on Mondays. He logs it, and the dashboard will remind him to check again next week."

### 6:45 — Beat 5. Back in the principal's office (H, window 2: school admin)

*Window 2: click **Refresh** on **Today** (Form 2 East's register is in), then open **At-risk students**.*

> "And back in the principal's office, Rose sees the whole school: which registers are in today, and every student at risk across every class. Amani is on her list too, so it doesn't rest on one teacher noticing.
>
> Brian's pattern sat in a paper book for two years, until his KCSE. Amani's was spotted in Form 2, on day four, and somebody called home the same day. Same school, same pattern, a different ending.
>
> Benson, over to you."

### 7:15 — Beat 6. Conclusion: what we delivered, and what's next (B, one slide)

Put the checklist on one slide and read it quickly. Don't explain each item again.

> "To wrap up, here's what we delivered for Angaza:
>
> - ✅ **Three dashboards:** Angaza approves schools, the school sets itself up, and teachers run their class.
> - ✅ **Onboarding:** apply, confirm the email, get approved, set a password.
> - ✅ **School setup:** classes, teachers, students, and past registers imported from a spreadsheet.
> - ✅ **ID cards and gate scanning:** QR cards, read with a phone camera.
> - ✅ **Works offline:** scans and registers are saved on the device and sent when the connection is back.
> - ✅ **Early warning:** a machine learning model plus pattern rules, with the reason for each flag in plain words.
> - ✅ **Follow-ups:** teachers log what they did, and get reminded to check again.
>
> And what's next:
>
> - **SMS alerts to guardians:** when a student is flagged or doesn't arrive at the gate, the parent gets a text. Most families have a basic phone, so SMS reaches them.
> - **More data, a better model:** attendance from more Angaza schools to retrain it.
> - **A pilot** at one Angaza partner school for a full term.
> - **An Angaza-wide view:** absenteeism across all its schools, to see where to focus support.
>
> The repository is shared with you, Hunde. Thank you. We're happy to take questions."

---

## If something goes wrong

| Problem | What to do |
|---|---|
| Camera won't read the card | Say "imagine the scan" and go straight to the register. Or use the recording. |
| Amani isn't on the at-risk list | The CSV is from an earlier day. Redo "Before the call" with a fresh `npm run db:presentation`. |
| Someone asks whether Rose sees the teacher's follow-up | Not yet. A follow-up the teacher logs currently stays on his device; it isn't sent to the server (a known bug we're fixing). Don't claim it in the demo. |
| Approving Ruaraka High fails | Say "that's how Mathare North was approved" and move on. Don't approve Kisumu Day or Nyeri High instead: their emails are made up. |
| An email doesn't arrive | Check Gmail's spam folder and the Promotions tab. Brevo can take a minute. |
| Running long | Skip the Teachers screen in beat 3 and Baraka's offline scan in beat 4. Never skip the offline register or Amani's "why flagged". |
| Hunde asks why not just the model | It performs about the same as the career-rate baseline (PR-AUC about 0.59). The rules make flags explainable and catch sudden streaks. |
| Hunde asks what happens if the cloud is down | Records wait in a queue and retry, and nothing is dropped. |

## Who covers what

- **Hetvi:** beats 1 to 5, the story and all three dashboards.
- **Benson:** beat 6, the checklist and future work (SMS first). During the demo he can drive the mouse and switch windows while Hetvi talks.
