# 3-minute demo path

Use **demo mode** (leave `NEXT_PUBLIC_API_URL` empty) or the API on port 8000. Both follow the same clicks. No Resend key is required: the email preview is the thing to show.

Company on the board can stay as Demo Co., or open **Company** once and set the name, address and HR name. That text is what the emails and the offer letter use.

1. **Home.** Type a one-line hire, for example "AI engineer in Bengaluru, Python and RAG". Send it. Approve Captain's plan. Wait until the shortlist is on the workspace. Point at the questions tab: each question has one line, "Why we ask this".
2. **Work test.** Next through the steps with Back and Next. On the send step, pick one person (use someone you can see a contact for, such as Ananya if she is on the shortlist, or Add contact on their profile first). Confirm send. The email preview shows the task, a deadline two days out, and `/submit/<token>`.
3. **Submit page.** Open that link. It is a public page, not the admin app. Paste a public GitHub repo URL and upload a short PDF or Word file. Submit. Go back to the app: the bell and the "What next" popup say they submitted.
4. **Hiring Board.** The card is in **Submitted**. Open it and run **AI review**. Proof's note lists what is right, what is missing, code issues, a score and 10 questions. The popup says to schedule the technical round when they passed. A seeded card (Kabir) already shows "Reminder sent …" and another (Samir) shows **Overdue**, if you want that beat without waiting five hours.
5. **Technical round.** Schedule with a date, time and a Meet link. The email preview includes the link. Mark **Pass** and add a one-line note. The popup points at the HR round.
6. **HR round.** Schedule, then **Pass** with a note. Open Captain's summary (rank, test score, both notes, recommendation).
7. **Offer.** Approve the draft so Captain writes the letter with the company name and HR name. **Send offer** (preview again). **Confirm joined**. The card sits in **Joined**.

WhatsApp, if a number is saved, is a `wa.me` link with the text filled in. LinkedIn is only the profile URL. Do not promise a paid WhatsApp or LinkedIn API.

## Judge guide

The public home has a **For students** section, plus **Hiring team demo** and **Student demo**. The same buttons are on `/login` and `/student/login`. Judges can also sign up themselves.

- **Try demo as student** logs in as Aarav Shah (`aarav.shah@example.com`, password `demo1234`) with a seeded profile.
- **Try demo as hiring team** opens the hiring demo at `/app`. No login.

Two minutes:

1. Student: open Roles, then CV & Match. Load a sample, check the match, choose I have this, and rewrite. The preview updates. Download PDF or Word.
2. Hiring: from Home, ask for an AI engineer, approve the plan, and shortlist. Send a work test, open the submit link, run AI review, pass both rounds, send the offer, and confirm joined.

## Student side

Log in at `/login` and choose **I'm looking for a job**, or open `/student/login`.

Demo accounts (password `demo1234`): `aarav.shah@example.com`, `neha.kapoor@example.com`, `imran.qureshi@example.com`, `diya.menon@example.com`. With the API running, the same accounts exist in SQLite.

1. Sign up or continue as Aarav. Open Profile, add college, a headline and a WhatsApp number, upload a CV, paste a public GitHub URL, turn on open to work, Save, then Check GitHub. Update CV with Rise keeps a Word file's styles. HR sees the CV and WhatsApp only after the student is shortlisted.
2. Roles lists open hires with a match % and a learning link. Apply adds the student to that shortlist, tagged RiseCrew registered.
3. Applications shows each step and its time. When HR sends a test, the submit link is on that application. An offer can be accepted or declined there.
