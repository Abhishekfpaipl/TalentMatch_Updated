# TalentMatch Frontend

React + Vite frontend for the TalentMatch FastAPI backend.

## Setup

Open this folder in a separate VS Code window and run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

The frontend calls `http://127.0.0.1:8000` by default. To use a different backend URL, create a `.env` file in this folder containing:

```env
VITE_API_URL=http://127.0.0.1:8000
```

## Connected features

- Register and sign in as a job seeker or recruiter
- JWT token persistence and sign out
- Browse and search jobs
- Save jobs in the browser
- Recruiter job posting and recruiter-only job management
- Resume upload (PDF/DOCX, max 5 MB)
- Resume skill extraction and match scores
- Apply for jobs and view application status
- Recruiter candidate list and application status updates

The API must be running before using the frontend.
