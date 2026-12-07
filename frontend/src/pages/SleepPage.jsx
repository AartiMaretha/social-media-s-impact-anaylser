import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, Doughnut, Scatter } from "react-chartjs-2";
import { Activity, AlertCircle, Moon, Sparkles, Users } from "lucide-react";
import { useFilters } from "../context/FilterContext";
import { fetchSleep } from "../services/api";
import KpiCard from "../components/KpiCard";
import ChartCard from "../components/ChartCard";
import LoadingBar from "../components/LoadingBar";
import EmptyState from "../components/EmptyState";
import ErrorBanner from "../components/ErrorBanner";
import {
  AXIS_GRID_STYLE,
  AXIS_TICK_STYLE,
  BASE_CHART_OPTIONS,
  SLEEP_QUALITY_COLORS,
} from "../components/charts/ChartConfig";

export default function SleepPage() {
  const { filters } = useFilters();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchSleep(filters)
      .then((res) => setData(res))
      .catch((err) => {
        setError(err?.response?.data?.message || "Failed to load sleep analysis.");
      })
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const summary = data?.summary;

  const sleepDistChart = useMemo(() => {
    const items = data?.sleep_quality_distribution || [];
    return {
      labels: items.map((i) => i.label),
      datasets: [
        {
          label: "Students",
          data: items.map((i) => i.count),
          backgroundColor: items.map((i) => SLEEP_QUALITY_COLORS[i.label] || "#3b82f6"),
          borderColor: "#ffffff",
          borderWidth: 2,
        },
      ],
    };
  }, [data]);

  const usageBySqChart = useMemo(() => {
    const items = data?.usage_by_sleep_quality || [];
    return {
      labels: items.map((i) => i.sleep_quality),
      datasets: [
        {
          label: "Avg Daily Usage (hrs)",
          data: items.map((i) => i.avg_usage),
          backgroundColor: "#3b82f6",
          borderRadius: 6,
        },
        {
          label: "Avg Sleep Duration (hrs)",
          data: items.map((i) => i.avg_sleep),
          backgroundColor: "#7c3aed",
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  const usageGroupChart = useMemo(() => {
    const items = data?.usage_group_comparison || [];
    return {
      labels: items.map((i) => i.group),
      datasets: [
        {
          label: "Avg Sleep Duration (hrs)",
          data: items.map((i) => i.avg_sleep),
          backgroundColor: "#2563eb",
          borderRadius: 6,
        },
        {
          label: "Avg Sleep Quality Score (1–5)",
          data: items.map((i) => i.avg_sleep_quality),
          backgroundColor: "#8b5cf6",
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  const scatterChartData = useMemo(() => {
    const sp = data?.scatter_plot;
    if (!sp) return { datasets: [] };
    const datasets = [
      {
        label: "Students",
        data: sp.points || [],
        backgroundColor: "rgba(124, 58, 237, 0.4)",
        borderColor: "rgba(124, 58, 237, 0.75)",
        pointRadius: 3.5,
        pointHoverRadius: 5.5,
      },
    ];
    if (sp.trendline && sp.trendline.length === 2) {
      datasets.push({
        label: "Linear Trend",
        data: sp.trendline,
        type: "line",
        borderColor: "#2563eb",
        borderWidth: 2,
        borderDash: [6, 4],
        pointRadius: 0,
        fill: false,
      });
    }
    return { datasets };
  }, [data]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sleep Analysis</h1>
          <p className="page-subtitle">
            Sleep duration, quality ratings, and observational associations across screen-time tiers.
          </p>
        </div>
        {data && !data.empty && (
          <div className="cohort-badge">
            <Users size={14} color="#7c3aed" />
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
              label="Avg Sleep Duration"
              value={summary?.avg_sleep_duration != null ? `${summary.avg_sleep_duration} hrs` : "—"}
              subtitle={
                summary?.median_sleep_duration != null
                  ? `Median: ${summary.median_sleep_duration} hrs (Range ${summary.min_sleep_duration}–${summary.max_sleep_duration}h)`
                  : ""
              }
              icon={Moon}
              tone="blue"
            />
            <KpiCard
              label="Avg Sleep Quality Score"
              value={
                summary?.avg_sleep_quality_score != null
                  ? `${summary.avg_sleep_quality_score} / 5`
                  : "—"
              }
              subtitle="1 = Very Poor, 5 = Excellent"
              icon={Sparkles}
              tone="purple"
            />
            <KpiCard
              label="Sleeping < 7 Hours"
              value={summary ? `${summary.under_7h_pct}%` : "—"}
              subtitle="Students below 7 hours/night"
              icon={AlertCircle}
              tone="blue"
            />
            <KpiCard
              label="Usage–Sleep Correlation"
              value={
                data?.scatter_plot?.correlation_r != null
                  ? `r = ${data.scatter_plot.correlation_r}`
                  : "—"
              }
              subtitle="Observational linear association"
              icon={Activity}
              tone="purple"
            />
          </div>

          <div className="charts-grid" style={{ marginBottom: "18px" }}>
            <ChartCard
              title="Sleep Quality Distribution"
              subtitle="Share of students across the 5 sleep quality tiers"
              isEmpty={!data?.sleep_quality_distribution?.some((d) => d.count > 0)}
            >
              <Doughnut
                data={sleepDistChart}
                options={{
                  ...BASE_CHART_OPTIONS,
                  cutout: "56%",
                  plugins: {
                    ...BASE_CHART_OPTIONS.plugins,
                    legend: { ...BASE_CHART_OPTIONS.plugins.legend, position: "right" },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Screen Time vs. Sleep Quality"
              subtitle="Average daily social media hours and sleep duration by sleep quality rating"
              isEmpty={!data?.usage_by_sleep_quality?.some((d) => d.count > 0)}
            >
              <Bar
                data={usageBySqChart}
                options={{
                  ...BASE_CHART_OPTIONS,
                  scales: {
                    x: { grid: { display: false }, ticks: AXIS_TICK_STYLE },
                    y: {
                      beginAtZero: true,
                      grid: AXIS_GRID_STYLE,
                      ticks: AXIS_TICK_STYLE,
                      title: { display: true, text: "Hours", color: "#64748b", font: { size: 11 } },
                    },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Low vs. Moderate vs. High Usage Groups"
              subtitle="Comparing average sleep duration & sleep quality across daily screen-time tiers"
              isEmpty={!data?.usage_group_comparison?.some((g) => g.count > 0)}
            >
              <Bar
                data={usageGroupChart}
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
              title="Screen Time vs. Sleep Duration Scatter"
              subtitle={
                data?.scatter_plot?.sampled
                  ? `Showing ${data.scatter_plot.points.length.toLocaleString()} sampled points of ${data.scatter_plot.total_points.toLocaleString()} students`
                  : `Showing all ${data?.scatter_plot?.total_points?.toLocaleString() || 0} filtered records`
              }
              badge={
                data?.scatter_plot?.correlation_r != null
                  ? `Pearson r = ${data.scatter_plot.correlation_r}`
                  : null
              }
              badgeTone="purple"
              isEmpty={!data?.scatter_plot?.points?.length}
            >
              <Scatter
                data={scatterChartData}
                options={{
                  ...BASE_CHART_OPTIONS,
                  plugins: {
                    ...BASE_CHART_OPTIONS.plugins,
                    tooltip: {
                      ...BASE_CHART_OPTIONS.plugins.tooltip,
                      callbacks: {
                        label: (ctx) => {
                          const raw = ctx.raw;
                          if (raw?.student_id) {
                            return `${raw.student_id}: ${raw.x}h usage, ${raw.y}h sleep (${raw.sleep_quality})`;
                          }
                          return `Trend: ${raw.x}h usage → ${raw.y}h sleep`;
                        },
                      },
                    },
                  },
                  scales: {
                    x: {
                      type: "linear",
                      grid: AXIS_GRID_STYLE,
                      ticks: AXIS_TICK_STYLE,
                      title: { display: true, text: "Daily Usage (hours)", color: "#475569", font: { size: 11, weight: "600" } },
                    },
                    y: {
                      type: "linear",
                      grid: AXIS_GRID_STYLE,
                      ticks: AXIS_TICK_STYLE,
                      title: { display: true, text: "Sleep Duration (hours)", color: "#475569", font: { size: 11, weight: "600" } },
                    },
                  },
                }}
              />
            </ChartCard>
          </div>

          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Usage Tier Comparison Table</h3>
                <p className="card-subtitle">
                  Detailed sleep metrics across Low (&lt;3h), Moderate (3–6h), and High (&gt;6h) daily usage groups
                </p>
              </div>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Usage Tier</th>
                    <th>Students</th>
                    <th>Share</th>
                    <th>Avg Usage</th>
                    <th>Avg Sleep</th>
                    <th>Avg Quality Score</th>
                    <th>Poor/Very Poor %</th>
                    <th>Good/Excellent %</th>
                    <th>Sleep &lt; 7h %</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.usage_group_comparison || []).map((row) => (
                    <tr key={row.group}>
                      <td style={{ fontWeight: 600 }}>{row.group}</td>
                      <td>{row.count.toLocaleString()}</td>
                      <td>{row.percentage}%</td>
                      <td>{row.avg_usage != null ? `${row.avg_usage} hrs` : "—"}</td>
                      <td>{row.avg_sleep != null ? `${row.avg_sleep} hrs` : "—"}</td>
                      <td>{row.avg_sleep_quality != null ? `${row.avg_sleep_quality} / 5` : "—"}</td>
                      <td>{row.poor_sleep_pct ?? 0}%</td>
                      <td>{row.good_sleep_pct ?? 0}%</td>
                      <td>{row.under_7h_pct ?? 0}%</td>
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
