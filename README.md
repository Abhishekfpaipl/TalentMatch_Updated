# TalentMatch — Updated Full Project

This ZIP contains both the React frontend and the FastAPI/SQLite backend.

## Run the backend

1. Open `backend` in VS Code.
2. In PowerShell:

```powershell
py -3.15 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip setuptools wheel
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload
```

3. API docs: http://127.0.0.1:8000/docs

## Run the frontend

1. Open a second VS Code window and open `frontend`.
2. Run:

```bash
npm install
npm run dev
```

3. Open the Vite URL, normally http://localhost:5173.

Keep both terminals running.

## First use

- Sign in with an existing account from the included development database, or register a new account.
- Select **Job seeker** to browse/apply and upload a resume.
- Select **Recruiter** when registering a recruiter account to post jobs and review candidates.
- The included `backend/jobportal.db` preserves the accounts and records from the supplied project archive. Back it up before replacing it.

## What is connected

Authentication, job listing/search, recruiter job creation and listing, PDF/DOCX resume upload, skill extraction, TF-IDF/skill-overlap matching, applications, and recruiter application status updates.

The project is for academic/demo use. Set a strong `SECRET_KEY` and perform a security review before any public deployment.
