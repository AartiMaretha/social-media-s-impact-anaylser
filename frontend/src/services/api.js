import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export function filtersToQueryParams(filters) {
  const params = {};
  if (!filters) return params;

  if (filters.age_group && filters.age_group !== "All") {
    params.age_group = filters.age_group;
  }
  if (filters.gender && filters.gender !== "All") {
    params.gender = filters.gender;
  }
  if (filters.academic_level && filters.academic_level !== "All") {
    params.academic_level = filters.academic_level;
  }
  if (filters.platform && filters.platform !== "All") {
    params.platform = filters.platform;
  }
  if (filters.device_type && filters.device_type !== "All") {
    params.device_type = filters.device_type;
  }
  if (filters.usage_group && filters.usage_group !== "All") {
    params.usage_group = filters.usage_group;
  }
  if (filters.min_usage !== "" && filters.min_usage !== undefined && filters.min_usage !== null) {
    params.min_usage = filters.min_usage;
  }
  if (filters.max_usage !== "" && filters.max_usage !== undefined && filters.max_usage !== null) {
    params.max_usage = filters.max_usage;
  }
  if (filters.sleep_quality && filters.sleep_quality !== "All") {
    params.sleep_quality = filters.sleep_quality;
  }

  return params;
}

export async function fetchHealth() {
  const { data } = await apiClient.get("/health");
  return data;
}

export async function fetchOverview(filters) {
  const { data } = await apiClient.get("/overview", {
    params: filtersToQueryParams(filters),
  });
  return data;
}

export async function fetchDashboard(filters) {
  const { data } = await apiClient.get("/dashboard", {
    params: filtersToQueryParams(filters),
  });
  return data;
}

export async function fetchSocialMedia(filters) {
  const { data } = await apiClient.get("/social-media", {
    params: filtersToQueryParams(filters),
  });
  return data;
}

export async function fetchSleep(filters) {
  const { data } = await apiClient.get("/sleep", {
    params: filtersToQueryParams(filters),
  });
  return data;
}

export async function fetchStudents(filters, tableParams = {}) {
  const { data } = await apiClient.get("/students", {
    params: {
      ...filtersToQueryParams(filters),
      ...tableParams,
    },
  });
  return data;
}

export async function fetchInsights(filters) {
  const { data } = await apiClient.get("/insights", {
    params: filtersToQueryParams(filters),
  });
  return data;
}
