import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Search,
  Users,
} from "lucide-react";
import { useFilters } from "../context/FilterContext";
import { fetchStudents } from "../services/api";
import LoadingBar from "../components/LoadingBar";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";

const COLUMNS = [
  { key: "student_id", label: "Student ID" },
  { key: "age", label: "Age" },
  { key: "gender", label: "Gender" },
  { key: "academic_level", label: "Academic Level" },
  { key: "platform", label: "Platform" },
  { key: "daily_usage_hours", label: "Daily Usage" },
  { key: "device_type", label: "Device Type" },
  { key: "sleep_duration", label: "Sleep Duration" },
  { key: "sleep_quality", label: "Sleep Quality" },
];

function getSleepBadgeClass(quality) {
  switch (quality) {
    case "Very Poor":
      return "badge badge-very-poor";
    case "Poor":
      return "badge badge-poor";
    case "Fair":
      return "badge badge-fair";
    case "Good":
      return "badge badge-good";
    case "Excellent":
      return "badge badge-excellent";
    default:
      return "badge";
  }
}

export default function StudentExplorerPage() {
  const { filters } = useFilters();
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("student_id");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Reset to page 1 when global filters change
  useEffect(() => {
    setPage(1);
  }, [filters]);

  const loadStudents = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchStudents(filters, {
      search: debouncedSearch,
      sort_by: sortBy,
      sort_dir: sortDir,
      page,
      page_size: pageSize,
    })
      .then((res) => setData(res))
      .catch((err) => {
        setError(err?.response?.data?.message || "Failed to fetch student records.");
      })
      .finally(() => setLoading(false));
  }, [filters, debouncedSearch, sortBy, sortDir, page, pageSize]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleSort = (columnKey) => {
    if (sortBy === columnKey) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(columnKey);
      setSortDir("asc");
    }
    setPage(1);
  };

  const renderSortIcon = (columnKey) => {
    if (sortBy !== columnKey) {
      return <ArrowUpDown size={13} color="#94a3b8" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp size={13} color="#2563eb" />
    ) : (
      <ArrowDown size={13} color="#2563eb" />
    );
  };

  const records = data?.records || [];
  const pagination = data?.pagination || {
    page: 1,
    page_size: pageSize,
    total_records: 0,
    total_pages: 1,
  };

  const startIdx =
    pagination.total_records === 0 ? 0 : (pagination.page - 1) * pagination.page_size + 1;
  const endIdx = Math.min(pagination.page * pagination.page_size, pagination.total_records);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Explorer</h1>
          <p className="page-subtitle">
            Search, sort, and inspect anonymized student records matching active cohort filters.
          </p>
        </div>
        <div className="cohort-badge">
          <Users size={14} color="#2563eb" />
          <span>
            <strong>{pagination.total_records.toLocaleString()}</strong> matching records
          </span>
        </div>
      </div>

      {loading && <LoadingBar message="Loading student records..." />}
      <ErrorBanner message={error} onRetry={loadStudents} />

      <section className="card">
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search by Student ID, platform, gender, device, or sleep quality..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search student records"
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <label htmlFor="page-size-select" style={{ fontSize: "12px", color: "#64748b" }}>
              Rows per page:
            </label>
            <select
              id="page-size-select"
              className="filter-select"
              style={{ width: "auto", minWidth: "74px" }}
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>

        {!loading && records.length === 0 ? (
          <EmptyState
            title="No student records found"
            description={
              debouncedSearch
                ? `No records matched search "${debouncedSearch}" with your active filters.`
                : undefined
            }
          />
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    {COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        className="sortable-th"
                        onClick={() => handleSort(col.key)}
                      >
                        <span className="th-inner">
                          {col.label}
                          {renderSortIcon(col.key)}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {records.map((rec) => (
                    <tr key={rec.student_id}>
                      <td style={{ fontWeight: 600, color: "#0f172a" }}>{rec.student_id}</td>
                      <td>{rec.age}</td>
                      <td>{rec.gender}</td>
                      <td>{rec.academic_level}</td>
                      <td>{rec.platform}</td>
                      <td>{rec.daily_usage_hours} hrs</td>
                      <td>{rec.device_type}</td>
                      <td>{rec.sleep_duration} hrs</td>
                      <td>
                        <span className={getSleepBadgeClass(rec.sleep_quality)}>
                          {rec.sleep_quality}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <div>
                Showing <strong>{startIdx.toLocaleString()}</strong>–
                <strong>{endIdx.toLocaleString()}</strong> of{" "}
                <strong>{pagination.total_records.toLocaleString()}</strong> students
              </div>

              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>
                <span style={{ padding: "0 8px", fontWeight: 500 }}>
                  Page {pagination.page} of {pagination.total_pages}
                </span>
                <button
                  type="button"
                  className="btn"
                  disabled={pagination.page >= pagination.total_pages}
                  onClick={() => setPage((p) => Math.min(pagination.total_pages, p + 1))}
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
