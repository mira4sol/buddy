---
name: quad-overview
description: What Quad is, who uses it, the five screens, the core loop, the 13 modules and the domain vocabulary. Read before any product or feature work.
---

# Quad: product overview

## What it is

Quad turns each week's LMS reading at Miva University into a shared virtual campus. A student signs in, sees who is "on campus", walks into their school, sits at a table in their department's reading room, reads alongside classmates, talks over a table walkie-talkie, and ticks items done. Ticks earn XP, keep a daily streak, move the student and their team up weekly leaderboards, and post wins to a feed.

It is a **tracker**, not an LMS. Reading happens on Miva's LMS; Quad links to it and records that the student finished.

## Hard constraints

- **Miva has no LMS API and no SSO.** The weekly reading list is loaded by admins or course reps (CSV or admin form). Completion is self-reported: the student ticks "Mark done".
- **Sign-in is Google only, restricted to `@miva.edu.ng` accounts.** Students sign in once and stay signed in until they sign out.
- **New accounts only via an invite link** made by an admin, or by a class rep or course manager for their own class. The link fills in department, programme and this semester's courses; the student picks their class study group on the join page.
- **Keep it minimal.** Compute anything derivable; no speculative tables, columns or abstractions.

## Users and roles

| Role | Can do |
| --- | --- |
| `student` | Everything on the five screens for their own account |
| `course_rep` | Student rights, plus the Class console for their class (department): courses, weeks, lecture topics and links, study groups; appoints and removes course managers; creates and revokes the class's invite links |
| course manager | Not a role: a student a rep or admin appoints for one class (`class_managers`). Same Class console rights as the rep, except appointing managers |
| `admin` | Admin console: invite links, users, moving or removing students between study groups, schools, departments, semesters; hide content; change roles. Can open any class's Class console |

## The five screens

0. **Home (`/`):** one "This week" card (week N of 12, N of 8 done, then a checklist: missed weeks under "Catch up", this week's topics, done ones folded away); tick boxes, with Undo in the toast. Then the calendar (a week strip on mobile, the month in a sheet; studied days in ink, today in lime), streak, a line to Ranks, and a slim course list (desktop) or an "All courses" link (mobile).
0b. **Courses (`/courses`):** semester summary and every course sorted behind → due → done, filterable (All / Behind / Due / Done). Each teaching week has a title and 0-3 lectures (a week with none is ticked as one item); a week is done when all its items are ticked. Each item may carry up to three links, shown only when present: Video or Interactive (`url`, LMS, new tab), LMS PDF (`pdf_url`, the LMS page, new tab) and View PDF (`pdf_file_url`, the .pdf itself in Quad's pop-up viewer). A course page (`/courses/:id`) lists the 12 weeks with a tick box per lecture (+20 XP, +2 coins per lecture, taken back when unticked), and an assessment row after the weeks that have one (usually 4 and 9): ticked on its own, same reward, due the week after, "Missed" once that week has passed; it does not count toward its week being done. Home's checklist shows each course-week as a block (course tile, week title, lectures) under "Catch up" and "This week" pills.
1. **Campus (`/campus`, no tab: reached from Library, School and Department links):** greeting, isometric campus map with live counts per building, streak, weekly XP and rank, team card, next LMS item ("Up next"), "On campus now" counts by school.
2. **School:** header with live count and "Nth of 5 schools" board position; departments table (weekly progress %, who is here, Sit down / Visit); "Your courses this semester"; department board.
3. **Reading room (table session, dark UI):** scene with labels, table roster (who, what they read, for how long, talking indicator), focus timer, "You are reading" bar with Open on LMS and Mark done +20 XP, walkie-talkie clips, push-to-talk (hold Space), Whisper.
4. **Ranks:** LMS progress vs Reader stars tabs, period/scope filters, top-3 podium, ranked table with pinned "You" row and change arrows, reader-star tier card, "Needs a push" (Nudge / Read with), Team vs team.
5. **Feed:** Everyone / My department / My team; composer (note, voice); win, voice-clip and note posts with reactions and replies; profile card (level, streak, coins, hours, badges); "Reading together now".

5. **Admin console (`/admin`, admins only):** its own nav (Overview, Users, Schools, Invite links) in place of the student tabs; reached from "Admin console" in the desktop sidebar and on the mobile Me page (Class console links sit beside it for those allowed). Overview: accounts, active today and this week, lectures ticked, daily-active and weekly sign-up column charts, schools by weekly progress, recent sign-ups, live links. Users: every account with search, school, activity (inactive = 7+ days idle) and role filters, and each student's study group; the group chip opens a sheet to move them to another group of their class or remove them from it. Schools: every school with its departments and student count; add a school, then open it to rename it, add departments (name + programme, names unique across Quad because they identify the class), edit a programme, remove a department with no students, remove a school with no departments, or jump to a department's Class console. Invite links: create a link (name, department, expiry; no team: students pick theirs on sign-up) and copy, revoke or filter links (Active / Expired / Revoked). A link's status and its "joined" count are derived, never stored.
7. **Class console (`/class`, admins, class reps and course managers):** for running a class, kept apart from the admin console. Own nav (Courses, Study groups, Managers, Invite links); admins switch class from the header, others see their own. Courses: add, edit or remove the class's courses; per course, each of the 12 weeks gets a title and 0-3 lecture topics, each with kind and the three optional links (lecture, LMS PDF page, PDF file), or week-level links when it has no lectures, plus an optional assessment after the week (name + LMS quiz link; new courses get Assessment 1 after week 4 and Assessment 2 after week 9). Saved weeks show to students at once. Study groups: create (next "Study group N"), rename, delete empty groups, see members and who has no group. Managers: class reps (from roles) and appointed managers; reps and admins add or remove managers. Invite links: the admin page's form and list, fixed to this class; everyone with access to the console creates, copies and revokes.
6. **Join (`/join/:token`, public, no nav):** a live link shows "You're invited" with the programme, a required pick of the study group they were assigned (groups of the link's class; shows each class group with its member count; skipped when the class has none), then Continue with Google; a missing, expired or revoked link says Quad is invite-only.

Navigation tabs: Home, Courses, Ranks, Feed, Me. Library and Campus have no tab. Library and Me are not designed yet. Assume Library is a campus-wide reading room and Me is the profile page.

## Core loop

Sit down at a table → read on the LMS → tick done → XP, streak, ranks and team score update live → a win post may appear in the feed.

## Modules

Each module is one file per layer on the server and one feature area on the client (see `quad-architecture`).

| # | Module | Owns |
| --- | --- | --- |
| M1 | Identity | users, sign-in, refresh tokens, invite links, profile |
| M2 | Academic | schools, departments, semesters, courses, enrollments |
| M3 | LMS | weekly items (`course_weeks`, tests included) and ticks (`lms_progress`) |
| M4 | Presence | who is where right now (Redis), live counts |
| M5 | Rooms | reading tables and reading sessions, focus time |
| M6 | Voice | push-to-talk clips, whisper, transcripts |
| M7 | Gamification | rewards ledger (XP + coins), streaks, levels, reader stars, badges |
| M8 | Ranks | weekly leaderboards in Redis, change arrows |
| M9 | Teams | class study groups ("Study group 1-7"; one per student, no size cap), weekly team-vs-team matches |
| M10 | Feed | posts, reactions, replies, auto win posts |
| M11 | Notifications | bell, nudges, read-with invites |
| M12 | Search | courses, people, notes (`ILIKE` first) |
| M13 | Campus home | composition of the other modules' components |

## Glossary

- **Item**: one row of a course's week: a reading, video, quiz, assignment or **test**. Two tests per course, placed at the end of week 4 and week 9 (`position = 99`).
- **Tick**: a student marking an item done (`lms_progress` row).
- **Current week**: weeks since `semesters.starts_on`, plus one, in Africa/Lagos.
- **Table**: a 6-seat reading table in a department room, or in the Library (no department).
- **Session**: one sit-down at a table; focus time is counted from heartbeats.
- **Reader stars**: a tier (Scholar, Bookworm, …) from total focus time; **Night Owl** when most reading is after 22:00.
- **Team**: a study group of up to 7; teams are paired weekly; the winning team's members get 200 coins each.
- **Nudge / Read with**: a peer reminder or an invite to a table; at most one per sender–recipient pair per day.
