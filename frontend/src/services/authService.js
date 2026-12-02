import api from "../api/api";

export const registerUser = async (userData) => {
  const response = await api.post("/api/auth/register", userData);
  if (response.data.access_token) {
    localStorage.setItem("token", response.data.access_token);
  }
  return response.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post("/api/auth/login", credentials);
  if (response.data.access_token) {
    localStorage.setItem("token", response.data.access_token);
  }
  return response.data;
};

export const logoutUser = () => {
  localStorage.removeItem("token");
};
