# IUE GPA Planner

**Upload your transcript, see your CGPA in seconds.** A GPA planner for Izmir University of Economics (IUE) students: semester GPAs, a target CGPA and the courses left until graduation, using each department's official curriculum and IUE grading rules.

[![CI](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml/badge.svg)](https://github.com/raamznkc1/ieu-gpa-planner/actions/workflows/ci.yml)
![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4-6DB33F?logo=springboot&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white)

### [🚀 Try it live at ieugpa.app](https://ieugpa.app)

**[Türkçe README](README.md)**

![Overview screen: CGPA, last semester's GPA, completed and remaining ECTS, GPA trend chart and graduation progress](frontend/public/screens/en/genel-bakis.jpg)

<table>
  <tr>
    <td width="40%"><img src="frontend/public/screens/en/hedef-gno.jpg" alt="Target CGPA screen"></td>
    <td width="40%"><img src="frontend/public/screens/en/mezuniyet.jpg" alt="Graduation Tracker screen"></td>
    <td width="20%" rowspan="2"><img src="frontend/public/screens/en/mobil.jpg" alt="Overview screen on a phone"></td>
  </tr>
  <tr>
    <td align="center"><b>Target CGPA</b>: the average you need</td>
    <td align="center"><b>Graduation Tracker</b>: missing courses and estimated graduation</td>
  </tr>
</table>

## Why I built it

I'm a third-year Computer Engineering student. At the end of every semester I ran into the same problem: OBS showed my grades, but I couldn't add next semester's courses and work out "if I get these grades, what will my CGPA be?". The GPA calculators I found online didn't know my department's curriculum, its elective pools, or that only the latest grade counts when you retake a course. Every time, I had to enter everything by hand, one course at a time.

So I decided to build my own tool. Now I upload the transcript I download from OBS, and within seconds all my grades fall into place in the curriculum. On a single screen I can see what average I need this semester to reach my target CGPA and how many ECTS I have left until graduation.

This was also the first project where I learned what it takes to build a web application from start to finish. Here I learned how to bring together a Spring Boot backend and a React frontend, run the app with Docker, build a sign-in system with email verification, set up a CI pipeline that runs the tests on every change, and manage a project step by step with Git.

## Features

- **Pick your program** (35 bachelor's programs from 8 faculties and schools and 28 associate degree programs; entry years 2013 onwards): semester courses load from the official curriculum.
- Mark each course **Taken / In progress / Not taken** and enter your letter grade; choose the actual course for elective and general-education slots from their pools.
- **Import your transcript**: drop the OBS transcript PDF; courses, grades and semesters are previewed and added to your plan only after you confirm. The PDF is parsed **in the browser** and never uploaded.
- **Overview**: CGPA and its change, last semester's GPA, completed/remaining ECTS, a GPA trend chart and graduation progress.
- **Target CGPA**: enter a target and see the average (and roughly the letter grade) you need this semester and until graduation.
- **Graduation Tracker**: completed ECTS, estimated graduation term and the curriculum courses you still need.
- **Grade calculator**: “What do I need on the final?” Enter weighted components and see the score required for each letter, with a fixed table, curving or your instructor's limits.
- **Exam calendar**: keep midterms, quizzes, finals and project deadlines with a countdown; download them as .ics or subscribe from your phone calendar (Google, iPhone, Outlook).
- **Notifications**: class, attendance, exam and grade-entry reminders via Web Push (on iPhone, in the app added to the Home Screen). Each type can be turned off and quiet hours set. Server keys: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (see `.env.example`).
- **Quick command bar**: type `ce323 missed`, `ce323 midterm 75`, `final 20 january 10:00 D101`, `ce323 BA` or `target 3.5`; check the preview, press Enter to save, undo if needed. Ctrl K or the floating button on mobile; `?` lists examples. Rule-based (no AI), runs in the browser.
- **Attendance**: see how many hours you can still miss in each course, log missed hours quickly and edit your entries.
- **Grade simulator** ("what if I get these grades?"), retakes that replace the old grade, **Ctrl K** search.
- Accounts with **email verification codes**, password reset, password change and sign out of all devices; every user sees only their own data.
- **Turkish and English interface** and an **installable PWA** with offline start-up.
- **Privacy-friendly usage counter**: no third-party service and no cookies. Only daily totals are stored (daily unique visitors, page views by page name, sign-ups, transcript imports, targets set); IP addresses and browser details are only hashed with a random per-day key in memory and forgotten at the end of the day. Nothing is sent when Do Not Track or Global Privacy Control is on. Admins see the last 30 days on the admin page.

## Tech stack

- **Backend:** Java 21, Spring Boot 4 (Web MVC, Data JPA, Validation, Security, OAuth2 Resource Server / JWT), PostgreSQL (H2 in development)
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4, pdf.js; PWA (web app manifest + service worker)
- **Quality:** JUnit 5 + MockMvc, Vitest + Testing Library, Playwright end-to-end tests; GitHub Actions (tests, Docker image, smoke test, deploy to Heroku)
- **Runtime:** Docker / Docker Compose, Mailpit for local email

## Running locally

```bash
docker compose up --build
```

The app runs at http://localhost:8080 and the local mail inbox (Mailpit) at http://localhost:8025. For development without Docker, testing, environment variables and the API reference, see the [Turkish README](README.md).

---

This is not an official Izmir University of Economics website. Calculations are for information only; check the student information system for your official grades.
