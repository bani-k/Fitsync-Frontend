import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
const defaultUrl =
  Platform.OS === "android"
    ? "http://10.0.2.2:5000/api"
    : "http://localhost:5000/api";
const API_URL = (configuredUrl || defaultUrl).replace(/\/$/, "");
export const IMAGE_BASE_URL = API_URL.replace(/\/api\/?$/, "");
async function request(path, options = {}) {
  const token = await AsyncStorage.getItem("kinetiq_token");
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error(
      `Cannot reach Kinetiq API at ${API_URL}. Check your backend and network.`,
    );
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}
export const api = {
  request,
  register: (body) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(body) }),

  verifyEmail: (body) =>
    request("/auth/verify-email", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  resendOtp: (body) =>
    request("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  forgotPassword: (body) =>
    request("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  resetPassword: (body) =>
    request("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  me: () => request("/auth/me"),
  updateProfile: (body) =>
    request("/profile", { method: "PUT", body: JSON.stringify(body) }),
  deleteAccount: (body) =>
    request("/profile", {
      method: "DELETE",
      body: JSON.stringify(body),
    }),
  getToday: () => request("/dashboard/today"),
  getWorkout: () => request("/workouts/recommendation"),
  saveWorkout: (body) =>
    request("/workouts/log", { method: "POST", body: JSON.stringify(body) }),
  getFoods: () => request("/nutrition/foods"),
  calculateFood: (body) =>
    request("/nutrition/calculate", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  saveMeal: (body) =>
    request("/nutrition/log", { method: "POST", body: JSON.stringify(body) }),
  getHistory: () => request("/history"),
  getYesterdayNutrition: () => request("/history/yesterday-nutrition"),
  getExercises: () => request("/workouts/exercises"),
  getCheckins: () => request("/checkins"),
  sendWellnessMessage: (message, history = []) =>
    request("/wellness-chat", {
      method: "POST",
      body: JSON.stringify({ message, history }),
    }),
  answerInjury: (body) =>
    request("/checkins/injury", { method: "POST", body: JSON.stringify(body) }),
  answerCalories: (continuePlan) =>
    request("/checkins/calories", {
      method: "POST",
      body: JSON.stringify({ continuePlan }),
    }),
};
