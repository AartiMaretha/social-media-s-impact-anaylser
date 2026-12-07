import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, Line } from "react-chartjs-2";
import { Award, Clock, Layers, Smartphone, Users } from "lucide-react";
import { useFilters } from "../context/FilterContext";
import { fetchSocialMedia } from "../services/api";
import KpiCard from "../components/KpiCard";
import ChartCard from "../components/ChartCard";
import LoadingBar from "../components/LoadingBar";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import {
  AXIS_GRID_STYLE,
  AXIS_TICK_STYLE,
  BASE_CHART_OPTIONS,
  PALETTE,
} from "../components/charts/ChartConfig";

export default function SocialMediaPage() {
  const { filters } = useFilters();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchSocialMedia(filters)
      .then((res) => setData(res))
      .catch((err) => {
        setError(err?.response?.data?.message || "Failed to load social media analysis.");
      })
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const platforms = data?.platforms || [];
  const topPlatform = platforms[0];
  const highestUsagePlatform = useMemo(() => {
    if (!platforms.length) return null;
    return [...platforms].sort((a, b) => (b.avg_usage ?? 0) - (a.avg_usage ?? 0))[0];
  }, [platforms]);

  const platformCountChart = useMemo(
    () => ({
      labels: platforms.map((p) => p.platform),
      datasets: [
        {
          label: "Student Count",
          data: platforms.map((p) => p.count),
          backgroundColor: platforms.map((_, idx) => PALETTE[idx % PALETTE.length]),
          borderRadius: 6,
        },
      ],
    }),
    [platforms]
  );

  const platformAvgUsageChart = useMemo(
    () => ({
      labels: platforms.map((p) => p.platform),
      datasets: [
        {
          label: "Avg Daily Usage (hrs)",
          data: platforms.map((p) => p.avg_usage),
          backgroundColor: "#7c3aed",
          borderRadius: 6,
        },
        {
          label: "Median Daily Usage (hrs)",
          data: platforms.map((p) => p.median_usage),
          backgroundColor: "#93c5fd",
          borderRadius: 6,
        },
      ],
    }),
    [platforms]
  );

  const ageUsageChart = useMemo(() => {
    const items = data?.usage_by_age || [];
    return {
      labels: items.map((i) => `${i.age}`),
      datasets: [
        {
          label: "Avg Usage (hrs/day)",
          data: items.map((i) => i.avg_usage),
          borderColor: "#2563eb",
          backgroundColor: "rgba(37, 99, 235, 0.12)",
          fill: true,
          tension: 0.25,
        },
        {
          label: "Median Usage (hrs/day)",
          data: items.map((i) => i.median_usage),
          borderColor: "#7c3aed",
          borderDash: [5, 4],
          fill: false,
          tension: 0.25,
        },
      ],
    };
  }, [data]);

  const genderUsageChart = useMemo(() => {
    const items = data?.usage_by_gender || [];
    return {
      labels: items.map((i) => i.group),
      datasets: [
        {
          label: "Avg Daily Usage (hrs)",
          data: items.map((i) => i.avg_usage),
          backgroundColor: "#3b82f6",
          borderRadius: 6,
        },
        {
          label: "Median Daily Usage (hrs)",
          data: items.map((i) => i.median_usage),
          backgroundColor: "#a78bfa",
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  const deviceUsageChart = useMemo(() => {
    const items = data?.usage_by_device || [];
    return {
      labels: items.map((i) => i.group),
      datasets: [
        {
          label: "Avg Daily Usage (hrs)",
          data: items.map((i) => i.avg_usage),
          backgroundColor: "#6366f1",
          borderRadius: 6,
        },
        {
          label: "Student Count (÷100)",
          data: items.map((i) => Number((i.count / 100).toFixed(2))),
          backgroundColor: "#cbd5e1",
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  const academicChart = useMemo(() => {
    const items = data?.usage_by_academic_level || [];
    return {
      labels: items.map((i) => i.group),
      datasets: [
        {
          label: "Avg Daily Usage (hrs)",
          data: items.map((i) => i.avg_usage),
          backgroundColor: "#2563eb",
          borderRadius: 6,
        },
        {
          label: "Avg Sleep (hrs)",
          data: items.map((i) => i.avg_sleep),
          backgroundColor: "#8b5cf6",
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Social Media Analysis</h1>
          <p className="page-subtitle">
            Platform popularity, average daily engagement, and demographic usage patterns.
          </p>
        </div>
        {data && !data.empty && (
          <div className="cohort-badge">
            <Users size={14} color="#2563eb" />
            <span>
              <strong>{data.total_students.toLocaleString()}</strong> filtered students
            </span>
          </div>
        )}
      </div>

      {loading && <LoadingBar />}
      <ErrorBanner message={error} onRetry={loadData} />

      {!loading && data?.empty ? (
        <EmptyState />
      ) : (
        <>
          <div className="kpi-grid">
            <KpiCard
              label="Most Popular Platform"
              value={topPlatform?.platform || "—"}
              subtitle={
                topPlatform
                  ? `${topPlatform.count.toLocaleString()} students (${topPlatform.percentage}%)`
                  : ""
              }
              icon={Award}
              tone="blue"
            />
            <KpiCard
              label="Highest Avg Usage Platform"
              value={highestUsagePlatform?.platform || "—"}
              subtitle={
                highestUsagePlatform
                  ? `${highestUsagePlatform.avg_usage} hrs/day average`
                  : ""
              }
              icon={Clock}
              tone="purple"
            />
            <KpiCard
              label="Overall Avg Daily Usage"
              value={data?.avg_daily_usage != null ? `${data.avg_daily_usage} hrs` : "—"}
              subtitle="Across active filtered students"
              icon={Smartphone}
              tone="blue"
            />
            <KpiCard
              label="Platforms Represented"
              value={platforms.length}
              subtitle="Distinct social media platforms"
              icon={Layers}
              tone="purple"
            />
          </div>

          <div className="charts-grid" style={{ marginBottom: "18px" }}>
            <ChartCard
              title="Platform-Wise Student Count"
              subtitle="Number of students selecting each platform"
              isEmpty={!platforms.length}
            >
              <Bar
                data={platformCountChart}
                options={{
                  ...BASE_CHART_OPTIONS,
                  indexAxis: "y",
                  plugins: { ...BASE_CHART_OPTIONS.plugins, legend: { display: false } },
                  scales: {
                    x: { beginAtZero: true, grid: AXIS_GRID_STYLE, ticks: AXIS_TICK_STYLE },
                    y: { grid: { display: false }, ticks: AXIS_TICK_STYLE },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Platform-Wise Average Usage Hours"
              subtitle="Mean and median daily screen time per platform"
              isEmpty={!platforms.length}
            >
              <Bar
                data={platformAvgUsageChart}
                options={{
                  ...BASE_CHART_OPTIONS,
                  scales: {
                    x: { grid: { display: false }, ticks: AXIS_TICK_STYLE },
                    y: {
                      beginAtZero: true,
                      grid: AXIS_GRID_STYLE,
                      ticks: AXIS_TICK_STYLE,
                      title: { display: true, text: "Hours / day", color: "#64748b", font: { size: 11 } },
                    },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Usage Distribution by Age"
              subtitle="Mean vs median daily social media hours across ages"
              isEmpty={!data?.usage_by_age?.length}
            >
              <Line
                data={ageUsageChart}
                options={{
                  ...BASE_CHART_OPTIONS,
                  scales: {
                    x: {
                      grid: { display: false },
                      ticks: AXIS_TICK_STYLE,
                      title: { display: true, text: "Age (years)", color: "#64748b", font: { size: 11 } },
                    },
                    y: { beginAtZero: true, grid: AXIS_GRID_STYLE, ticks: AXIS_TICK_STYLE },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Usage Comparison by Gender"
              subtitle="Mean and median daily usage across gender categories"
              isEmpty={!data?.usage_by_gender?.length}
            >
              <Bar
                data={genderUsageChart}
                options={{
                  ...BASE_CHART_OPTIONS,
                  scales: {
                    x: { grid: { display: false }, ticks: AXIS_TICK_STYLE },
                    y: { beginAtZero: true, grid: AXIS_GRID_STYLE, ticks: AXIS_TICK_STYLE },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Device-Wise Usage Comparison"
              subtitle="Average daily usage hours by primary device"
              isEmpty={!data?.usage_by_device?.length}
            >
              <Bar
                data={deviceUsageChart}
                options={{
                  ...BASE_CHART_OPTIONS,
                  scales: {
                    x: { grid: { display: false }, ticks: AXIS_TICK_STYLE },
                    y: { beginAtZero: true, grid: AXIS_GRID_STYLE, ticks: AXIS_TICK_STYLE },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Academic Level Comparison"
              subtitle="Daily usage vs sleep duration by academic stage"
              isEmpty={!data?.usage_by_academic_level?.length}
            >
              <Bar
                data={academicChart}
                options={{
                  ...BASE_CHART_OPTIONS,
                  scales: {
                    x: { grid: { display: false }, ticks: AXIS_TICK_STYLE },
                    y: { beginAtZero: true, grid: AXIS_GRID_STYLE, ticks: AXIS_TICK_STYLE },
                  },
                }}
              />
            </ChartCard>
          </div>

          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Platform Breakdown Table</h3>
                <p className="card-subtitle">
                  Detailed statistics per social media platform for the active cohort
                </p>
              </div>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Platform</th>
                    <th>Student Count</th>
                    <th>Cohort Share</th>
                    <th>Avg Daily Usage</th>
                    <th>Median Usage</th>
                    <th>Avg Sleep Duration</th>
                    <th>Avg Sleep Quality</th>
                  </tr>
                </thead>
                <tbody>
                  {platforms.map((p) => (
                    <tr key={p.platform}>
                      <td style={{ fontWeight: 600 }}>{p.platform}</td>
                      <td>{p.count.toLocaleString()}</td>
                      <td>{p.percentage}%</td>
                      <td>{p.avg_usage} hrs</td>
                      <td>{p.median_usage} hrs</td>
                      <td>{p.avg_sleep} hrs</td>
                      <td>{p.avg_sleep_quality} / 5</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
