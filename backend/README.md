# TalentMatch Backend

FastAPI + SQLAlchemy + SQLite backend for the TalentMatch job portal. The project is compatible with the Python 3.15 setup used for this project.

## Windows setup

Open this folder in VS Code. In a PowerShell terminal, run:

```powershell
py -3.15 -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip setuptools wheel
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload
```

If PowerShell blocks activation, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\venv\Scripts\Activate.ps1
```

If `py -3.15` is not available, run `py -0p` and use the installed Python 3.15 executable.

Open the API documentation at http://127.0.0.1:8000/docs.

## Database

SQLite is file-based; no separate database server is needed. `jobportal.db` is included to preserve the existing TalentMatch test accounts and data. Back it up before replacing it with another copy. SQLAlchemy creates the tables automatically when the API starts.

## Features and API routes

- Account registration and login with JWT authentication
- `GET /api/auth/me` — current signed-in user
- Public job listing and job detail
- Recruiter-only job posting and recruiter job listing
- PDF/DOCX resume upload and skill extraction
- Resume-based job matching
- Job application submission and applicant application history
- Recruiter candidate list and application status updates

Registration accepts `job_seeker` or `recruiter` as the account role.

## Important

The included database is a development database. Change `SECRET_KEY` in `.env` before deployment. Do not commit `.env`, passwords, or production data to source control. This academic project is not yet hardened for public production deployment.
