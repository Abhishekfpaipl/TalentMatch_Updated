import io
import os
from pathlib import Path

import fitz
from docx import Document
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

load_dotenv()

from .database import Base, engine, get_db
from .models import Application, Job, Resume, User
from .schemas import ApplicationStatusIn, JobIn, JobOut, LoginIn, RegisterIn, UserOut
from .security import create_access_token, get_current_user, hash_password, require_role, verify_password
from .matching import calculate_match, extract_skills

Base.metadata.create_all(bind=engine)

app = FastAPI(title="TalentMatch API", version="3.0.0")

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


@app.get("/")
def root():
    return {"message": "TalentMatch API is running", "docs": "/docs"}


@app.post("/api/auth/register")
def register(data: RegisterIn, db: Session = Depends(get_db)):
    if data.role not in {"job_seeker", "recruiter"}:
        raise HTTPException(status_code=400, detail="Role must be job_seeker or recruiter")
    email = str(data.email).lower().strip()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Email already registered")
    user = User(
        name=data.name.strip(),
        email=email,
        password_hash=hash_password(data.password),
        role=data.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {
        "access_token": create_access_token(user),
        "token_type": "bearer",
        "user": UserOut.model_validate(user),
    }


@app.post("/api/auth/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    email = str(data.email).lower().strip()
    user = db.scalar(select(User).where(User.email == email))
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return {
        "access_token": create_access_token(user),
        "token_type": "bearer",
        "user": UserOut.model_validate(user),
    }


@app.get("/api/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@app.get("/api/jobs", response_model=list[JobOut])
def list_jobs(q: str = "", db: Session = Depends(get_db)):
    items = db.scalars(select(Job).order_by(Job.created_at.desc())).all()
    if q.strip():
        needle = q.strip().lower()
        items = [
            job for job in items
            if needle in f"{job.title} {job.company} {job.location} {job.description} {job.skills}".lower()
        ]
    return items


@app.get("/api/jobs/{job_id}", response_model=JobOut)
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@app.post("/api/jobs", response_model=JobOut)
def create_job(
    data: JobIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("recruiter")),
):
    job = Job(**data.model_dump(), recruiter_id=user.id)
    db.add(job)
    db.commit()
    db.refresh(job)
    return job


@app.get("/api/recruiter/jobs", response_model=list[JobOut])
def recruiter_jobs(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("recruiter")),
):
    return db.scalars(
        select(Job).where(Job.recruiter_id == user.id).order_by(Job.created_at.desc())
    ).all()


@app.post("/api/resumes/upload")
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("job_seeker")),
):
    filename = Path(file.filename or "resume").name
    suffix = Path(filename).suffix.lower()
    if suffix not in {".pdf", ".docx"}:
        raise HTTPException(status_code=400, detail="Upload a PDF or DOCX file")
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty")
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Maximum file size is 5 MB")

    try:
        if suffix == ".pdf":
            with fitz.open(stream=content, filetype="pdf") as pdf:
                extracted = "\n".join(page.get_text() for page in pdf)
        else:
            document = Document(io.BytesIO(content))
            extracted = "\n".join(paragraph.text for paragraph in document.paragraphs)
            for table in document.tables:
                for row in table.rows:
                    extracted += "\n" + " ".join(cell.text for cell in row.cells)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not read this resume file") from exc

    if not extracted.strip():
        raise HTTPException(status_code=400, detail="No readable text was found in the resume")

    skills = extract_skills(extracted)
    resume = db.scalar(select(Resume).where(Resume.user_id == user.id))
    if resume:
        resume.filename = filename
        resume.extracted_text = extracted
        resume.skills = ",".join(skills)
    else:
        db.add(
            Resume(
                user_id=user.id,
                filename=filename,
                extracted_text=extracted,
                skills=",".join(skills),
            )
        )
    db.commit()
    return {"message": "Resume uploaded", "filename": filename, "skills": skills}


@app.get("/api/resumes/me")
def my_resume(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("job_seeker")),
):
    resume = db.scalar(select(Resume).where(Resume.user_id == user.id))
    if not resume:
        raise HTTPException(status_code=404, detail="No resume uploaded")
    return {
        "filename": resume.filename,
        "skills": resume.skills.split(",") if resume.skills else [],
        "uploaded_at": resume.uploaded_at,
    }


@app.get("/api/matches")
def matches(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("job_seeker")),
):
    resume = db.scalar(select(Resume).where(Resume.user_id == user.id))
    if not resume:
        raise HTTPException(status_code=400, detail="Upload your resume first")
    skills = resume.skills.split(",") if resume.skills else []
    results = []
    jobs = db.scalars(select(Job).order_by(Job.created_at.desc())).all()
    for job in jobs:
        job_text = f"{job.title} {job.description} {job.skills}"
        results.append({
            "job": JobOut.model_validate(job),
            "match_score": calculate_match(resume.extracted_text, job_text, skills),
        })
    return sorted(results, key=lambda item: item["match_score"], reverse=True)


@app.post("/api/jobs/{job_id}/apply")
def apply(
    job_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("job_seeker")),
):
    job = db.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    existing = db.scalar(
        select(Application).where(
            Application.job_id == job_id,
            Application.applicant_id == user.id,
        )
    )
    if existing:
        raise HTTPException(status_code=409, detail="You have already applied for this job")
    resume = db.scalar(select(Resume).where(Resume.user_id == user.id))
    score = 0.0
    if resume:
        score = calculate_match(
            resume.extracted_text,
            f"{job.title} {job.description} {job.skills}",
            resume.skills.split(",") if resume.skills else [],
        )
    application = Application(
        job_id=job_id,
        applicant_id=user.id,
        match_score=score,
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    return {
        "message": "Application submitted",
        "application_id": application.id,
        "match_score": score,
    }


@app.get("/api/applications/me")
def my_applications(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("job_seeker")),
):
    rows = db.scalars(
        select(Application)
        .where(Application.applicant_id == user.id)
        .order_by(Application.applied_at.desc())
    ).all()
    results = []
    for application in rows:
        job = db.get(Job, application.job_id)
        results.append({
            "id": application.id,
            "job_id": application.job_id,
            "role": job.title if job else "Deleted job",
            "company": job.company if job else "Unknown company",
            "location": job.location if job else "",
            "status": application.status,
            "match_score": application.match_score,
            "applied_at": application.applied_at,
        })
    return results


@app.patch("/api/applications/{application_id}/status")
def update_application_status(
    application_id: int,
    data: ApplicationStatusIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("recruiter")),
):
    allowed_statuses = {"submitted", "reviewing", "shortlisted", "rejected", "hired"}
    if data.status not in allowed_statuses:
        raise HTTPException(status_code=400, detail="Invalid application status")
    application = db.get(Application, application_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    job = db.get(Job, application.job_id)
    if not job or job.recruiter_id != user.id:
        raise HTTPException(status_code=403, detail="You cannot update this application")
    application.status = data.status
    db.commit()
    return {"message": "Application status updated", "status": application.status}


@app.get("/api/recruiter/applications")
def recruiter_applications(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("recruiter")),
):
    job_ids = list(db.scalars(select(Job.id).where(Job.recruiter_id == user.id)).all())
    if not job_ids:
        return []
    applications = db.scalars(
        select(Application)
        .where(Application.job_id.in_(job_ids))
        .order_by(Application.applied_at.desc())
    ).all()
    results = []
    for application in applications:
        job = db.get(Job, application.job_id)
        applicant = db.get(User, application.applicant_id)
        results.append({
            "id": application.id,
            "job_id": application.job_id,
            "job_title": job.title if job else "Deleted job",
            "applicant_name": applicant.name if applicant else "Unknown applicant",
            "applicant_email": applicant.email if applicant else "",
            "status": application.status,
            "match_score": application.match_score,
            "applied_at": application.applied_at,
        })
    return results
