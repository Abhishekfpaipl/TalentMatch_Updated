import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight, Bookmark, BriefcaseBusiness, Building2, CheckCircle2,
  CircleHelp, Clock3, FileText, LayoutDashboard, LogOut, MapPin, Menu,
  Plus, Search, SlidersHorizontal, Sparkles, TrendingUp, Upload, UserRound,
  Users, X
} from "lucide-react";
import api from "./api/api";
import {
  applyToJob, createJob, getJobs, getMatches, getMyApplications,
  getMyResume, getRecruiterApplications, getRecruiterJobs,
  updateApplicationStatus, uploadResume
} from "./api/testApi";
import { loginUser, logoutUser, registerUser } from "./services/authService";

const errorMessage = (error) =>
  error?.response?.data?.detail || error?.response?.data?.message || error?.message || "Something went wrong.";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const statusLabel = (status) => ({
  submitted: "Applied",
  reviewing: "Under review",
  shortlisted: "Shortlisted",
  rejected: "Rejected",
  hired: "Hired",
}[status] || status || "Applied");

function Logo() {
  return (
    <div className="brand">
      <div className="brand-mark"><Sparkles size={18} /></div>
      <span>talent<span className="brand-accent">match</span></span>
    </div>
  );
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "job_seeker",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const update = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = mode === "login"
        ? await loginUser({ email: form.email, password: form.password })
        : await registerUser(form);
      onAuthenticated(result);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-brand"><Logo /></div>
      <div className="auth-card panel">
        <span className="section-kicker">WELCOME TO TALENTMATCH</span>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="subheading">
          {mode === "login"
            ? "Sign in to continue to your workspace."
            : "Join TalentMatch as a job seeker or recruiter."}
        </p>
        <form onSubmit={submit} className="auth-form">
          {mode === "register" && (
            <>
              <label>Full name</label>
              <input value={form.name} onChange={(e) => update("name", e.target.value)} required minLength={2} placeholder="Your name" />
              <label>Account type</label>
              <select value={form.role} onChange={(e) => update("role", e.target.value)}>
                <option value="job_seeker">Job seeker</option>
                <option value="recruiter">Recruiter</option>
              </select>
            </>
          )}
          <label>Email address</label>
          <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} required placeholder="you@example.com" autoComplete="email" />
          <label>Password</label>
          <input type="password" value={form.password} onChange={(e) => update("password", e.target.value)} required minLength={8} placeholder="At least 8 characters" autoComplete={mode === "login" ? "current-password" : "new-password"} />
          {error && <p className="error-text auth-error">{error}</p>}
          <button className="button button-primary full" type="submit" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
        <p className="auth-switch">
          {mode === "login" ? "New to TalentMatch?" : "Already have an account?"}
          {" "}
          <button type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </div>
      <p className="auth-footnote">Smarter connections. Better careers.</p>
    </div>
  );
}

function Header({ page, setPage, user, onSignOut }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const links = user.role === "recruiter"
    ? ["Overview", "Manage jobs", "Candidates"]
    : ["Overview", "Find jobs", "My applications"];
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <button className="mobile-menu icon-button" onClick={() => setMobileOpen((value) => !value)} aria-label="Toggle menu">
          {mobileOpen ? <X /> : <Menu />}
        </button>
        <button className="plain brand-button" onClick={() => setPage("Overview")}><Logo /></button>
        <nav className={mobileOpen ? "nav-links open" : "nav-links"}>
          {links.map((link) => (
            <button key={link} className={page === link ? "nav-link active" : "nav-link"} onClick={() => { setPage(link); setMobileOpen(false); }}>
              {link}
            </button>
          ))}
        </nav>
        <div className="header-actions">
          <span className="account-role">{user.role === "recruiter" ? "Recruiter" : "Job seeker"}</span>
          <button className="avatar" onClick={() => setPage("Profile")} title={user.name}>
            {(user.name || "U").split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
          </button>
          <button className="icon-button" onClick={onSignOut} title="Sign out" aria-label="Sign out"><LogOut size={18} /></button>
        </div>
      </div>
    </header>
  );
}

function Sidebar({ page, setPage, role, onSignOut }) {
  const items = role === "recruiter"
    ? [
        { name: "Overview", icon: LayoutDashboard },
        { name: "Manage jobs", icon: BriefcaseBusiness },
        { name: "Candidates", icon: Users },
        { name: "Company profile", icon: Building2 },
      ]
    : [
        { name: "Overview", icon: LayoutDashboard },
        { name: "Find jobs", icon: BriefcaseBusiness },
        { name: "My applications", icon: FileText },
        { name: "Saved jobs", icon: Bookmark },
        { name: "Profile", icon: UserRound },
      ];

  return (
    <aside className="sidebar">
      <div className="side-label">WORKSPACE</div>
      {items.map(({ name, icon: Icon }) => (
        <button key={name} onClick={() => setPage(name)} className={`side-link ${page === name ? "selected" : ""}`}>
          <Icon size={18} />{name}
        </button>
      ))}
      <div className="sidebar-bottom">
        <div className="help-card">
          <div className="help-icon"><CircleHelp size={18} /></div>
          <b>Need some help?</b>
          <p>Use the workspace to manage jobs, applications and your profile.</p>
          <button onClick={() => setPage("Overview")}>Back to overview <ArrowUpRight size={14} /></button>
        </div>
        <button className="side-link" onClick={onSignOut}><LogOut size={18} /> Sign out</button>
      </div>
    </aside>
  );
}

function MatchBadge({ score }) {
  if (score === undefined || score === null) return null;
  return <span className="match-badge"><Sparkles size={13} />{Math.round(score)}% match</span>;
}

function JobCard({ job, saved, matchScore, onSave, onApply, onDetails, applying }) {
  const skills = Array.isArray(job.skills) ? job.skills : (job.skills || "").split(",");
  return (
    <article className="job-card">
      <div className="job-card-top">
        <div className="company-logo violet">{job.company?.[0]?.toUpperCase() || "J"}</div>
        <div className="job-main"><h3>{job.title}</h3><p>{job.company}</p></div>
        <button className={`save-button ${saved ? "saved" : ""}`} onClick={() => onSave(job.id)} aria-label={saved ? "Unsave job" : "Save job"}>
          <Bookmark size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="job-meta">
        <span><MapPin size={14} />{job.location || "Not specified"}</span>
        <span><Clock3 size={14} />{formatDate(job.created_at) === "—" ? "Recently posted" : formatDate(job.created_at)}</span>
      </div>
      <p className="job-description">{job.description}</p>
      <div className="skill-list">
        {skills.map((skill) => skill.trim()).filter(Boolean).map((skill) => <span key={skill}>{skill.trim()}</span>)}
      </div>
      <div className="job-card-bottom">
        <div><strong>Salary not specified</strong><div className="muted small">Ask the recruiter for details</div></div>
        <div className="job-card-actions">
          <MatchBadge score={matchScore} />
          <button className="text-button" onClick={() => onDetails(job)}>Details</button>
          <button className="button button-primary button-small" onClick={() => onApply(job)} disabled={applying}>
            {applying ? "Applying…" : "Apply"}
          </button>
        </div>
      </div>
    </article>
  );
}

function Overview({
  user, jobs, applications, resume, matches, onUpload, onGoToJobs,
  onApply, saved, onSave, applyingJobId
}) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleUpload = async () => {
    if (!file) {
      setError("Choose a PDF or DOCX resume first.");
      return;
    }
    setUploading(true);
    setError("");
    setMessage("");
    try {
      const result = await onUpload(file);
      setMessage(`Resume uploaded. Skills detected: ${result.skills?.join(", ") || "No supported skills detected yet."}`);
      setFile(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const strongMatches = matches.filter((item) => item.match_score >= 80).length;
  return (
    <div className="page-content">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">YOUR TALENTMATCH WORKSPACE</div>
          <h1>Welcome, {user.name}<span className="wave">✦</span></h1>
          <p className="subheading">Your next opportunity could be one great match away.</p>
        </div>
        <button className="button button-primary" onClick={onGoToJobs}><Search size={17} /> Explore jobs</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-icon purple"><BriefcaseBusiness size={19} /></div><span className="stat-label">Jobs available</span><strong>{jobs.length}</strong><span className="stat-foot">Across TalentMatch</span></div>
        <div className="stat-card"><div className="stat-icon blue"><FileText size={19} /></div><span className="stat-label">Applications</span><strong>{applications.length}</strong><span className="stat-foot">Your submitted applications</span></div>
        <div className="stat-card"><div className="stat-icon green"><Sparkles size={19} /></div><span className="stat-label">Strong matches</span><strong>{strongMatches}</strong><span className="stat-foot">80% match or higher</span></div>
        <div className="stat-card"><div className="stat-icon amber"><Bookmark size={19} /></div><span className="stat-label">Saved jobs</span><strong>{saved.length}</strong><span className="stat-foot">Your shortlist</span></div>
      </div>
      <div className="content-grid">
        <section className="panel resume-panel">
          <div className="panel-heading">
            <div><span className="section-kicker">AI PROFILE</span><h2>Make your resume work smarter</h2><p>Upload a PDF or DOCX resume to extract skills and calculate job matches.</p></div>
            <div className="ai-orb"><Sparkles size={22} /></div>
          </div>
          <div className="resume-current">
            <FileText size={17} />
            <span>{resume?.filename || "No resume uploaded yet"}</span>
          </div>
          <label className="upload-zone">
            <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <div className="upload-icon"><Upload size={22} /></div>
            <b>{file?.name || "Choose your resume"}</b>
            <span>PDF or DOCX · Maximum 5 MB</span>
          </label>
          {error && <p className="error-text">{error}</p>}
          {message && <p className="success-text">{message}</p>}
          <div className="resume-footer">
            <span><CheckCircle2 size={15} /> Stored in your account</span>
            <button className="button button-dark" onClick={handleUpload} disabled={uploading}>{uploading ? "Uploading…" : "Upload resume"} <ArrowUpRight size={15} /></button>
          </div>
        </section>
        <section className="panel profile-panel">
          <div className="panel-heading"><div><span className="section-kicker">PROFILE</span><h2>Resume skills</h2><p>Skills detected from your uploaded resume.</p></div></div>
          {resume?.skills?.length ? (
            <div className="skill-list resume-skills">{resume.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
          ) : (
            <p className="muted">Upload a resume to see extracted skills and personalised matching scores.</p>
          )}
          <button className="text-button" onClick={onGoToJobs}>Explore job opportunities <ArrowUpRight size={15} /></button>
        </section>
      </div>
      <section className="section-block">
        <div className="section-heading"><div><span className="section-kicker">RECOMMENDED</span><h2>Top job matches</h2></div><button className="text-button" onClick={onGoToJobs}>View all jobs <ArrowUpRight size={15} /></button></div>
        <div className="job-grid">
          {(matches.length ? matches.slice(0, 3).map((item) => ({ ...item.job, match_score: item.match_score })) : jobs.slice(0, 3)).map((job) => (
            <JobCard key={job.id} job={job} matchScore={job.match_score} saved={saved.includes(job.id)} onSave={onSave} onApply={onApply} onDetails={onGoToJobs} applying={applyingJobId === job.id} />
          ))}
        </div>
        {!jobs.length && <div className="empty-state"><BriefcaseBusiness size={28} /><h3>No jobs published yet</h3><p>New recruiter postings will appear here.</p></div>}
      </section>
    </div>
  );
}

function FindJobs({ jobs, saved, matchScores, onSave, onApply, onDetails, applyingJobId }) {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const filtered = useMemo(() => jobs.filter((job) => {
    const skills = Array.isArray(job.skills) ? job.skills.join(" ") : job.skills || "";
    const searchable = `${job.title} ${job.company} ${job.location} ${job.description} ${skills}`.toLowerCase();
    return searchable.includes(query.toLowerCase()) &&
      (job.location || "").toLowerCase().includes(location.toLowerCase());
  }), [jobs, query, location]);

  return (
    <div className="page-content">
      <div className="page-title-row"><div><span className="section-kicker">OPPORTUNITIES</span><h1>Find your next job</h1><p className="subheading">Discover roles that fit your skills and ambitions.</p></div><div className="results-pill"><Sparkles size={15} /> Resume-based matching</div></div>
      <div className="search-panel">
        <div className="search-field"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Job title, skill or company" /></div>
        <div className="search-divider" />
        <div className="search-field"><MapPin size={18} /><input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or location" /></div>
      </div>
      <div className="filter-row"><div className="filter-label"><SlidersHorizontal size={16} /> Search results</div><span className="muted small result-count">{filtered.length} jobs found</span></div>
      <div className="jobs-list">
        {filtered.map((job) => (
          <JobCard key={job.id} job={job} saved={saved.includes(job.id)} matchScore={matchScores[job.id]} onSave={onSave} onApply={onApply} onDetails={onDetails} applying={applyingJobId === job.id} />
        ))}
        {!filtered.length && <div className="empty-state"><Search size={28} /><h3>No jobs found</h3><p>Try another keyword or location.</p></div>}
      </div>
    </div>
  );
}

function Applications({ applications }) {
  const [tab, setTab] = useState("All");
  const filtered = applications.filter((application) => {
    const label = statusLabel(application.status);
    return tab === "All" || label === tab;
  });
  return (
    <div className="page-content">
      <div className="page-title-row"><div><span className="section-kicker">YOUR ACTIVITY</span><h1>My applications</h1><p className="subheading">Track the progress of every opportunity you've pursued.</p></div></div>
      <div className="panel applications-panel">
        <div className="tabs">
          {["All", "Applied", "Under review", "Shortlisted", "Rejected", "Hired"].map((item) => (
            <button key={item} onClick={() => setTab(item)} className={tab === item ? "tab active" : "tab"}>{item}</button>
          ))}
        </div>
        <div className="application-table">
          <div className="table-head"><span>POSITION</span><span>DATE APPLIED</span><span>STATUS</span><span>MATCH</span></div>
          {filtered.map((application) => (
            <div className="table-row" key={application.id}>
              <div className="table-role"><div className="company-logo tiny">{application.company?.[0] || "J"}</div><div><b>{application.role}</b><small>{application.company}</small></div></div>
              <span className="muted">{formatDate(application.applied_at)}</span>
              <span><i className={`status ${statusLabel(application.status).toLowerCase().replaceAll(" ", "-")}`}>{statusLabel(application.status)}</i></span>
              <span className="muted">{Math.round(application.match_score || 0)}%</span>
            </div>
          ))}
          {!filtered.length && <div className="empty-state">No applications in this category yet.</div>}
        </div>
      </div>
    </div>
  );
}

function Profile({ user, resume }) {
  return (
    <div className="page-content">
      <div className="page-title-row"><div><span className="section-kicker">YOUR ACCOUNT</span><h1>My profile</h1><p className="subheading">Your registered TalentMatch account information.</p></div></div>
      <div className="profile-layout">
        <section className="panel profile-summary">
          <div className="profile-avatar">{(user.name || "U").split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</div>
          <h2>{user.name}</h2><p className="muted">{user.role === "recruiter" ? "Recruiter" : "Job Seeker"}</p>
          <div className="profile-divider" />
          <div className="profile-detail"><span>Email</span><b>{user.email}</b></div>
          <div className="profile-detail"><span>Account ID</span><b>#{user.id}</b></div>
        </section>
        <section className="panel">
          <span className="section-kicker">RESUME</span><h2>Resume and documents</h2>
          <p className="muted">Your uploaded resume is used for skill extraction and job matching.</p>
          <div className="document-card">
            <div className="document-icon"><FileText /></div>
            <div><b>{resume?.filename || "No resume uploaded"}</b><small>{resume ? `Skills detected: ${resume.skills?.join(", ") || "None"}` : "Upload a resume from Overview"}</small></div>
            <span className="document-status">{resume ? "Uploaded" : "Missing"}</span>
          </div>
        </section>
      </div>
    </div>
  );
}

function RecruiterDashboard({ jobs, applications, onCreateJob, onUpdateStatus, onRefresh }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", company: "", location: "", description: "", skills: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await onCreateJob(form);
      setForm({ title: "", company: "", location: "", description: "", skills: "" });
      setShowForm(false);
      setSuccess("Job published successfully.");
      await onRefresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-content">
      <div className="page-title-row">
        <div><span className="section-kicker">RECRUITER WORKSPACE</span><h1>Recruiter dashboard</h1><p className="subheading">Publish openings and review candidates who apply.</p></div>
        <button className="button button-primary" onClick={() => setShowForm((value) => !value)}><Plus size={17} /> {showForm ? "Close form" : "Post a job"}</button>
      </div>
      <div className="stats-grid">
        <div className="stat-card"><div className="stat-icon purple"><BriefcaseBusiness size={19} /></div><span className="stat-label">Your job postings</span><strong>{jobs.length}</strong></div>
        <div className="stat-card"><div className="stat-icon blue"><Users size={19} /></div><span className="stat-label">Applications received</span><strong>{applications.length}</strong></div>
        <div className="stat-card"><div className="stat-icon green"><Sparkles size={19} /></div><span className="stat-label">Shortlisted candidates</span><strong>{applications.filter((item) => item.status === "shortlisted").length}</strong></div>
        <div className="stat-card"><div className="stat-icon amber"><Clock3 size={19} /></div><span className="stat-label">Under review</span><strong>{applications.filter((item) => item.status === "reviewing").length}</strong></div>
      </div>
      {error && <p className="error-text">{error}</p>}
      {success && <p className="success-text">{success}</p>}
      {showForm && (
        <form className="panel recruiter-form" onSubmit={submit}>
          <h2>Create a job opening</h2>
          <div className="form-grid">
            <label>Job title<input required minLength={2} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Python Developer" /></label>
            <label>Company<input required minLength={2} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Company name" /></label>
            <label>Location<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Delhi / Remote" /></label>
            <label>Required skills<input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Python, SQL, React" /></label>
          </div>
          <label>Job description<textarea required minLength={10} rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the role and responsibilities" /></label>
          <button type="submit" className="button button-primary" disabled={busy}>{busy ? "Publishing…" : "Publish job"}</button>
        </form>
      )}
      <section className="panel">
        <div className="section-heading"><div><span className="section-kicker">YOUR OPENINGS</span><h2>Manage jobs ({jobs.length})</h2></div><button className="text-button" onClick={onRefresh}>Refresh</button></div>
        {jobs.map((job) => (
          <div className="recruiter-job" key={job.id}>
            <div className="company-logo">{job.company?.[0] || "J"}</div>
            <div><b>{job.title}</b><small>{job.company} · {job.location}</small><small>{job.skills || "No skills listed"}</small></div>
          </div>
        ))}
        {!jobs.length && <div className="empty-state">You haven't posted any jobs yet. Use “Post a job” to publish your first opening.</div>}
      </section>
      <section className="panel recruiter-candidates">
        <div className="section-heading"><div><span className="section-kicker">CANDIDATES</span><h2>Applications received ({applications.length})</h2></div></div>
        <div className="application-table">
          <div className="table-head"><span>APPLICANT</span><span>JOB</span><span>MATCH</span><span>STATUS</span></div>
          {applications.map((application) => (
            <div className="table-row" key={application.id}>
              <div className="table-role"><div className="company-logo tiny">{application.applicant_name?.[0] || "U"}</div><div><b>{application.applicant_name}</b><small>{application.applicant_email}</small></div></div>
              <span>{application.job_title}</span>
              <span className="muted">{Math.round(application.match_score || 0)}%</span>
              <select className="status-select" value={application.status} onChange={(e) => onUpdateStatus(application.id, e.target.value)}>
                <option value="submitted">Applied</option>
                <option value="reviewing">Under review</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="rejected">Rejected</option>
                <option value="hired">Hired</option>
              </select>
            </div>
          ))}
          {!applications.length && <div className="empty-state">No candidates have applied to your jobs yet.</div>}
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [page, setPage] = useState("Overview");
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [resume, setResume] = useState(null);
  const [matches, setMatches] = useState([]);
  const [saved, setSaved] = useState(() => {
    try { return JSON.parse(localStorage.getItem("savedJobs") || "[]"); }
    catch { return []; }
  });
  const [applyingJobId, setApplyingJobId] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [globalError, setGlobalError] = useState("");
  const [toast, setToast] = useState("");

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(window.__talentMatchToast);
    window.__talentMatchToast = window.setTimeout(() => setToast(""), 3200);
  }, []);

  const loadJobs = useCallback(async () => {
    const data = await getJobs();
    setJobs(data);
  }, []);

  const loadJobSeekerData = useCallback(async () => {
    const [applicationResult, resumeResult] = await Promise.allSettled([
      getMyApplications(),
      getMyResume(),
    ]);
    setApplications(applicationResult.status === "fulfilled" ? applicationResult.value : []);
    setResume(resumeResult.status === "fulfilled" ? resumeResult.value : null);
    if (resumeResult.status === "fulfilled") {
      try { setMatches(await getMatches()); }
      catch { setMatches([]); }
    } else {
      setMatches([]);
    }
  }, []);

  const loadRecruiterData = useCallback(async () => {
    const [jobResult, applicationResult] = await Promise.allSettled([
      getRecruiterJobs(),
      getRecruiterApplications(),
    ]);
    setJobs(jobResult.status === "fulfilled" ? jobResult.value : []);
    setApplications(applicationResult.status === "fulfilled" ? applicationResult.value : []);
    if (jobResult.status === "rejected") throw jobResult.reason;
  }, []);

  const refreshWorkspace = useCallback(async (currentUser = user) => {
    setGlobalError("");
    try {
      if (currentUser?.role === "recruiter") {
        await loadRecruiterData();
      } else if (currentUser?.role === "job_seeker") {
        const jobPromise = loadJobs();
        await Promise.all([jobPromise, loadJobSeekerData()]);
      }
    } catch (err) {
      setGlobalError(errorMessage(err));
    }
  }, [user, loadJobs, loadJobSeekerData, loadRecruiterData]);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        if (active) setCheckingAuth(false);
        return;
      }
      try {
        const response = await api.get("/api/auth/me");
        if (!active) return;
        setUser(response.data);
        await refreshWorkspace(response.data);
      } catch {
        logoutUser();
        if (active) setUser(null);
      } finally {
        if (active) setCheckingAuth(false);
      }
    };
    restoreSession();
    return () => { active = false; };
  }, []); // Restore the saved login once when the app starts.

  useEffect(() => {
    localStorage.setItem("savedJobs", JSON.stringify(saved));
  }, [saved]);

  const handleAuthenticated = async (result) => {
    setUser(result.user);
    setPage("Overview");
    await refreshWorkspace(result.user);
  };

  const signOut = () => {
    logoutUser();
    setUser(null);
    setJobs([]);
    setApplications([]);
    setResume(null);
    setMatches([]);
    setPage("Overview");
    setSelectedJob(null);
    setGlobalError("");
  };

  const toggleSave = (jobId) => {
    setSaved((old) => old.includes(jobId) ? old.filter((id) => id !== jobId) : [...old, jobId]);
  };

  const handleApply = async (job) => {
    setApplyingJobId(job.id);
    try {
      const result = await applyToJob(job.id);
      notify(`Application submitted. Resume match: ${Math.round(result.match_score || 0)}%.`);
      await loadJobSeekerData();
    } catch (err) {
      notify(errorMessage(err));
    } finally {
      setApplyingJobId(null);
    }
  };

  const handleResumeUpload = async (file) => {
    const result = await uploadResume(file);
    await loadJobSeekerData();
    notify("Resume uploaded and analysed successfully.");
    return result;
  };

  const handleCreateJob = async (form) => {
    await createJob(form);
    notify("Job published successfully.");
  };

  const handleUpdateStatus = async (applicationId, status) => {
    try {
      await updateApplicationStatus(applicationId, status);
      setApplications((old) => old.map((item) => item.id === applicationId ? { ...item, status } : item));
      notify("Candidate application status updated.");
    } catch (err) {
      notify(errorMessage(err));
    }
  };

  const matchScores = useMemo(() => {
    const scores = {};
    matches.forEach((item) => { scores[item.job.id] = item.match_score; });
    return scores;
  }, [matches]);

  if (checkingAuth) {
    return <div className="loading-screen"><div className="brand-mark"><Sparkles size={18} /></div><p>Loading TalentMatch…</p></div>;
  }
  if (!user) return <AuthScreen onAuthenticated={handleAuthenticated} />;

  let content;
  if (user.role === "recruiter") {
    content = (
      <RecruiterDashboard
        jobs={jobs}
        applications={applications}
        onCreateJob={handleCreateJob}
        onUpdateStatus={handleUpdateStatus}
        onRefresh={() => refreshWorkspace(user)}
      />
    );
  } else if (page === "Find jobs") {
    content = <FindJobs jobs={jobs} saved={saved} matchScores={matchScores} onSave={toggleSave} onApply={handleApply} onDetails={setSelectedJob} applyingJobId={applyingJobId} />;
  } else if (page === "My applications") {
    content = <Applications applications={applications} />;
  } else if (page === "Saved jobs") {
    content = <FindJobs jobs={jobs.filter((job) => saved.includes(job.id))} saved={saved} matchScores={matchScores} onSave={toggleSave} onApply={handleApply} onDetails={setSelectedJob} applyingJobId={applyingJobId} />;
  } else if (page === "Profile") {
    content = <Profile user={user} resume={resume} />;
  } else {
    content = (
      <Overview
        user={user}
        jobs={jobs}
        applications={applications}
        resume={resume}
        matches={matches}
        onUpload={handleResumeUpload}
        onGoToJobs={() => setPage("Find jobs")}
        onApply={handleApply}
        saved={saved}
        onSave={toggleSave}
        applyingJobId={applyingJobId}
      />
    );
  }

  return (
    <div className="app-shell">
      <Header page={page} setPage={setPage} user={user} onSignOut={signOut} />
      <div className="app-body">
        <Sidebar page={page} setPage={setPage} role={user.role} onSignOut={signOut} />
        <main className="main-area">
          {globalError && <div className="global-error">{globalError}</div>}
          {content}
          <footer className="footer"><span>© {new Date().getFullYear()} TalentMatch</span><span>Smarter connections. Better careers.</span><span>Privacy · Terms · Help</span></footer>
        </main>
      </div>
      {selectedJob && (
        <div className="modal-backdrop" onClick={() => setSelectedJob(null)}>
          <section className="panel job-modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close icon-button" onClick={() => setSelectedJob(null)} aria-label="Close details"><X /></button>
            <span className="section-kicker">JOB DETAILS</span>
            <h2>{selectedJob.title}</h2>
            <p className="muted">{selectedJob.company} · {selectedJob.location}</p>
            <p>{selectedJob.description}</p>
            <b>Required skills</b>
            <div className="skill-list">{(selectedJob.skills || "").split(",").map((skill) => skill.trim()).filter(Boolean).map((skill) => <span key={skill}>{skill}</span>)}</div>
            <button className="button button-primary" onClick={() => { setSelectedJob(null); handleApply(selectedJob); }}>Apply for this job</button>
          </section>
        </div>
      )}
      {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}
