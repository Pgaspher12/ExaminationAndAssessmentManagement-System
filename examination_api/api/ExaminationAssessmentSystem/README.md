# Examination and Assessment Management System

A React frontend with a PHP 8.2 / MySQL (MariaDB) REST-style backend, designed for the supplied
`school_examination_db` schema.

## Requirements
- XAMPP with Apache, PHP 8.2+ and MariaDB/MySQL
- Node.js 20+ and npm
- The supplied database imported into phpMyAdmin as `school_examination_db`

## 1. Install the backend
1. Extract this folder into `C:\xampp\htdocs\ExaminationAssessmentSystem`.
2. Start Apache and MySQL from XAMPP.
3. Open phpMyAdmin and import `database/school_examination_db.sql` if the database is not already present.
4. Check `backend/config/database.php`. The default XAMPP settings are host `127.0.0.1`, database `school_examination_db`, user `root`, and an empty password.
5. Open a terminal in `backend` and create the first administrator from the command line:

   ```bash
   php create_admin.php admin "Choose-A-Strong-Password" "System Administrator"
   ```

   This creates an Administrator account if the username is unused. Do not share or commit your password.

## 2. Start the React frontend
Open a second terminal:

```bash
cd C:\xampp\htdocs\ExaminationAssessmentSystem\frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). Keep the extracted folder name `ExaminationAssessmentSystem`, because the development proxy uses that XAMPP path.
The PHP API is served by XAMPP at `http://localhost/ExaminationAssessmentSystem/backend/api/index.php`.
The Vite development proxy forwards `/api` requests to that endpoint.

## 3. Optional production build
```bash
cd frontend
npm run build
```
Copy the contents of `frontend/dist` into a web directory served by Apache, or configure Apache to serve that directory. Update `frontend/vite.config.js` if the backend is deployed at a different path.

## Included modules
- Authentication and role-aware navigation
- Dashboard statistics
- Users, staff, students, classes, subjects, terms and grading scales
- Examinations, exam papers and examination timetable
- Marks entry and absence recording
- Subject results, term results and report cards
- Malpractice cases and audit log viewing

## Important implementation notes
- The backend uses PDO prepared statements and an allowlist of resources/columns.
- The five roles in the supplied schema are Administrator, Head Teacher, Director of Studies,
  Subject Teacher and Class Teacher.
- The database schema does not define student login accounts. Student portal authentication is
  therefore not enabled; students are managed as academic records.
- The database has no explicit approval field for report cards. Publishing is represented by
  `report_cards.is_published`; access is restricted to Administrator and Head Teacher.
- Result totals/positions are stored in the existing result tables. The application does not
  invent a grading policy: configure the grading scales to match the institution's approved policy.
- Back up the database before importing or changing schema.
