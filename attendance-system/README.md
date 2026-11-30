# CampusRoll – Student Attendance Management System

A beginner-friendly attendance manager for a college, built with plain **HTML, CSS and JavaScript**. No frameworks, no build step, no server – just open `index.html`.

## Features

- **Dashboard** with total students, present today, absent today and overall attendance
- **Add, edit and delete students** (name, register number, department, year)
- **Mark attendance** as Present or Absent for any date (with a "Mark all present" shortcut)
- **Automatic attendance percentage** for every student (green ≥ 85%, amber 75–85%, red below 75%)
- **Search** students by name or register number
- **Attendance history** with date and status filters
- **Low-attendance list** for students below 75%
- Data saved in **LocalStorage**, so it stays after you refresh
- Responsive: sidebar on desktop, bottom navigation bar on phones

## Project structure

```
attendance-system/
├── index.html
├── css/
│   └── style.css      # Styling and responsive layout
├── js/
│   └── script.js      # App logic
└── README.md
```

## How to run

1. Download or clone this repository.
2. Double-click `index.html`.
3. Open the **Students** tab and add students (or click *Load sample students*), then use **Attendance** to mark them.

## How it works (for learners)

- Students are stored as `{ id, name, regNo, dept, year }`.
- Attendance is stored by date: `{ "2026-11-30": { studentId: "P" or "A" } }`.
- **Attendance % = days present ÷ days marked × 100.** Days that were never marked for a student are not counted.
- Deleting a student also removes their attendance records.
- Register numbers must be unique.
- Text is inserted with `textContent`, which prevents HTML injection.

## Publish on GitHub Pages

1. Push the folder to a GitHub repository.
2. Go to **Settings → Pages**, choose the `main` branch and `/ (root)`, then save.
3. Your site will be live at `https://<your-username>.github.io/<repo-name>/`.

## Ideas to extend

- Export attendance to CSV
- Add a "Late" status
- Add per-class or per-subject attendance
- Add a login page

## Limits

Data lives only in one browser on one device. Clearing browser data erases it.

## License

Free to use and modify (MIT).
