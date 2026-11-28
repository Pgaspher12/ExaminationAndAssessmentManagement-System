# EAMS standalone website

This is a separate React website for the Examination and Academic Management
System. It uses the shared PHP API at `../api/subject-teacher.php`; the website
does not create or keep a separate database.

## Run locally

1. Start Apache and MySQL in XAMPP and make sure the `school_examination_db`
   database is available.
2. From this folder, install dependencies and start Vite:

   ```powershell
   npm install
   npm run dev
   ```

3. Open [http://localhost:5173](http://localhost:5173).

Vite proxies website API requests to the local XAMPP PHP API. If XAMPP is
running on a different host or port, set `VITE_API_BASE_URL` to the full API
base URL, for example `http://127.0.0.1/examination_api/api`, then restart the
development server.

## Serve the built website with Apache

Run `npm run build`. Apache can serve the generated site from:

```text
http://localhost/examination_api/website/dist/
```

The production build resolves the shared API relative to that location. Set
`VITE_API_BASE_URL` at build time if the API is hosted elsewhere.

## Existing database setup

The website uses the shared `school_examination_db` database. The current base
schema is `../ExaminationApp/school_examination_db.sql`; it includes the
Head Teacher approval field, Subject Teacher subject assignments, and
malpractice case status and Student role used by the website. For an existing
database created before the Student role was added, apply
`../api/add-student-role.sql` in phpMyAdmin. Do not import the full schema over
an existing database because that can replace existing records.

## Accounts and access

The website signs in against the existing `users` table. Select the account's
database role on the sign-in page. Staff records must be active and linked to
staff accounts; student records must be active and linked to student accounts.
If you need to create the first Administrator, use the existing CLI helper at
`../api/ExaminationAssessmentSystem/backend/create_admin.php`. From PowerShell,
run it with the XAMPP PHP executable, a username, a password of at least
10 characters, and the full name:

```powershell
& 'C:\xamp\php\php.exe' 'C:\xamp\htdocs\examination_api\api\ExaminationAssessmentSystem\backend\create_admin.php' admin 'your-password' 'Administrator Name'
```

The helper connects to `school_examination_db` using the settings in
`../api/ExaminationAssessmentSystem/backend/config/database.php`. Avoid
sharing or saving the password in screenshots or logs.

Administrator accounts can create accounts, activate or deactivate them, and
set new passwords from User accounts. Password resets require at least 10
characters, never display the previous password, and invalidate the target
user's existing sessions. Director of Studies accounts can manage examination
status, papers, timetables, marking progress, results, and malpractice reports.
Head Teachers can manage staff availability, class and subject assignments,
approve results, and publish report cards. Class Teachers can view assigned
class results and save unpublished report comments. Subject Teachers can view
assigned subjects, save marks and comments, and report malpractice. Students can
view their timetable and published results.

## Local demo data

The local demo dataset uses the existing active student and clearly labeled
demo staff, class, subjects, examination, marks, results, and report card.
Demo accounts for testing are:

| Role | Username | Password |
| --- | --- | --- |
| Administrator | `Gaspher` | Use the password chosen when the account was created |
| Head Teacher | `headteacher` | `head123` |
| Director of Studies | `dos` | `dos123` |
| Subject Teacher | `subjectteacher` | `subject123` |
| Class Teacher | `classteacher` | `class123` |
| Student | `student001` | `student123` |

These are local demonstration credentials only. Change them before using the
site with real school data or exposing it beyond localhost.
