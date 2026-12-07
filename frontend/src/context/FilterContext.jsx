import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchHealth } from "../services/api";

export const INITIAL_FILTERS = {
  age_group: "All",
  gender: "All",
  academic_level: "All",
  platform: "All",
  device_type: "All",
  usage_group: "All",
  min_usage: "",
  max_usage: "",
  sleep_quality: "All",
};

const FilterContext = createContext(null);

export function FilterProvider({ children }) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [filterOptions, setFilterOptions] = useState({
    age_groups: ["15-17", "18-20", "21-23", "24-26+"],
    genders: [],
    academic_levels: [],
    platforms: [],
    device_types: [],
    usage_groups: ["Low (<3h)", "Moderate (3-6h)", "High (>6h)"],
    sleep_qualities: ["Very Poor", "Poor", "Fair", "Good", "Excellent"],
    usage_range: { min: 0, max: 14 },
  });
  const [cleaningReport, setCleaningReport] = useState(null);
  const [totalDatasetRecords, setTotalDatasetRecords] = useState(0);
  const [metaError, setMetaError] = useState(null);

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((res) => {
        if (!active) return;
        if (res.filter_options) {
          setFilterOptions(res.filter_options);
        }
        if (res.cleaning_report) {
          setCleaningReport(res.cleaning_report);
        }
        if (typeof res.total_records === "number") {
          setTotalDatasetRecords(res.total_records);
        }
        setMetaError(null);
      })
      .catch((err) => {
        if (!active) return;
        setMetaError(
          err?.response?.data?.error ||
            "Unable to connect to the Flask analytics server. Ensure backend is running on port 5000."
        );
      });
    return () => {
      active = false;
    };
  }, []);

  const updateFilter = useCallback((key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const activeFiltersList = useMemo(() => {
    const labels = {
      age_group: "Age Group",
      gender: "Gender",
      academic_level: "Academic Level",
      platform: "Platform",
      device_type: "Device",
      usage_group: "Usage Tier",
      min_usage: "Min Usage (h)",
      max_usage: "Max Usage (h)",
      sleep_quality: "Sleep Quality",
    };

    const items = [];
    for (const [key, val] of Object.entries(filters)) {
      if (val !== "" && val !== "All" && val !== null && val !== undefined) {
        items.push({
          key,
          label: labels[key] || key,
          value: String(val),
        });
      }
    }
    return items;
  }, [filters]);

  const value = useMemo(
    () => ({
      filters,
      filterOptions,
      cleaningReport,
      totalDatasetRecords,
      metaError,
      activeFiltersList,
      activeFilterCount: activeFiltersList.length,
      updateFilter,
      resetFilters,
    }),
    [
      filters,
      filterOptions,
      cleaningReport,
      totalDatasetRecords,
      metaError,
      activeFiltersList,
      updateFilter,
      resetFilters,
    ]
  );

  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>;
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) {
    throw new Error("useFilters must be used inside FilterProvider");
  }
  return ctx;
}
