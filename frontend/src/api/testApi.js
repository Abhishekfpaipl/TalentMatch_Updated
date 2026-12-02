import api from "./api";

export const getJobs = async (q = "") => {
  const response = await api.get("/api/jobs", { params: q ? { q } : {} });
  return response.data;
};

export const createJob = async (jobData) => {
  const response = await api.post("/api/jobs", jobData);
  return response.data;
};

export const getRecruiterJobs = async () => {
  const response = await api.get("/api/recruiter/jobs");
  return response.data;
};

export const uploadResume = async (file) => {
  const body = new FormData();
  body.append("file", file);
  const response = await api.post("/api/resumes/upload", body);
  return response.data;
};

export const getMyResume = async () => {
  const response = await api.get("/api/resumes/me");
  return response.data;
};

export const getMatches = async () => {
  const response = await api.get("/api/matches");
  return response.data;
};

export const applyToJob = async (jobId) => {
  const response = await api.post(`/api/jobs/${jobId}/apply`);
  return response.data;
};

export const getMyApplications = async () => {
  const response = await api.get("/api/applications/me");
  return response.data;
};

export const getRecruiterApplications = async () => {
  const response = await api.get("/api/recruiter/applications");
  return response.data;
};

export const updateApplicationStatus = async (applicationId, status) => {
  const response = await api.patch(`/api/applications/${applicationId}/status`, { status });
  return response.data;
};
