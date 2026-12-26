---
name: quad-overview
description: What Quad is, who uses it, every screen, the roles, the core loop, the modules and the domain vocabulary. Read before any product or feature work.
---

# Quad: product overview

## What it is

Quad turns each week's LMS work at Miva University into something a class does together. A student signs in, sees this week's lectures for every course, opens them on the LMS, and ticks them off. Finished weeks and assessments earn XP, keep a streak, move the student and their study group up the class board, and post wins to the class feed.

It is a **tracker**, not an LMS. Reading happens on Miva's LMS; Quad links to it and records that the student finished.

## Hard constraints

- **Miva has no LMS API and no SSO.** Reps and moderators enter courses, weeks and links. Completion is self-reported.
- **Sign-in is Google only, with university-scoped email domain rules.** Each university configures `email_domain` and `strict_domain` (Miva University enforces `@miva.edu.ng` by default). A sign-in lasts 30 weeks.
- **New accounts only via an invite link** — class links for students (first sign-in leads to setup) and email-locked standalone links for app admins (not attached to any university).
- **A student sees only their own class.**
- **No mock data.** Every screen reads the API.
- **Keep it minimal.** Compute anything derivable; no speculative tables, columns or abstractions.

## Roles

App admin is a flag on the user. The others are a user's role in their class.

| Role | Can do |
| --- | --- |
| student | Everything on the student screens for their own account |
| moderator | Plus the Class console: courses, weeks, lectures, links, XP, study groups (including moving grouped students between groups), invite links |
| rep (class rep) | Plus: add and remove moderators; add, edit and activate the class's semesters |
| app admin | Plus, in any class: set the rep, assign ungrouped students or remove someone from a study group. The Admin console: schools, departments, classes, users, all invite links |

Only an app admin sets a class rep.

## Screens

Public:
- **Login (`/login`):** Continue with Google; explains any `?error=` code the API sends back.
- **Join (`/join/:token`):** the class an invite is for, then Continue with Google. A missing, expired or revoked link says so.
- **Setup (`/setup`):** first visit only. Pick the assigned study group and give a WhatsApp number (format checked on both sides).

Student tabs (Home, Courses, Ranks, Feed, Me):
- **Home (`/`):** "This week" card: teaching week, week read, catch-up and this week's lectures with tick boxes; study calendar, weekly XP and rank, course list. Desktop header has search (courses, people, notes), coins and the bell.
- **Courses (`/courses`):** semester summary and every course, behind → due → done, filterable. A course page lists its weeks; each lecture has up to three links (the LMS lesson, the LMS PDF page, and the PDF file in Quad's viewer), and assessments sit after their week.
- **Ranks (`/ranks`):** the class by XP (this week or all time) or by week read, with everyone's week read in both; Reader stars; "Needs a push" (5+ days without a tick, one nudge per person per day); study groups by weekly XP. `/ranks/stars` breaks the stars down.
- **Feed (`/feed`):** class or team; notes (All never includes wins), automatic wins under their own Wins filter, one reaction, replies, delete your own (reps, moderators and admins may delete any).
- **Me (`/me`):** level, streak, coins, badges, semester progress (`/me/progress`), WhatsApp number, sign out.

Class console (`/class`; moderators, reps, admins): Courses (add; weeks 1–12 are created at once; per week a title, up to 8 lectures, up to 4 assessments, optional own XP), Groups, Moderators, Invite links, Settings (semesters and XP). Admins switch class in the header.

Admin console (`/admin`): Overview, Users (search, filters, role and group, CSV export), Universities (domain rules & university-wide academic calendars), Schools (schools → departments → classes), Invite links (class & standalone admin invites).

## Core loop

Open Quad (daily XP) → read on the LMS → tick lectures → finish the week → XP, streak, ranks and team score → a win in the feed.

## Modules

| Module | Owns |
| --- | --- |
| auth | Google sign-in, sessions, invite preview |
| me | profile, setup, stats, courses, ticks, boards, nudges, notifications, search |
| classes | the class console: terms, courses, groups, members, invites, XP settings |
| feed | posts, reactions, replies |
| admin | overview, users, academic tree |

## Glossary

- **Class**: one set of students in a department, e.g. "May 2026 cohort".
- **Term**: a class's level and semester in a session; one is active.
- **Item**: what a student ticks: a lecture or an assessment.
- **Teaching week**: where the calendar is. **Week read**: the week the student has finished in *every* course.
- **Team**: the student's study group.
- **Reader stars**: Fresher → Reader → Scholar → Bookworm → Legend, from progress, punctuality, assessments, study days and streak.

## Not built

The virtual campus, reading rooms, voice clips, live presence and weekly team matches were designed and mocked, then removed because nothing backed them. Their screens are in git history before the API was connected.
