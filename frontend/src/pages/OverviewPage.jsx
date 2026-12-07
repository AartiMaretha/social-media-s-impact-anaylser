import { useCallback, useEffect, useMemo, useState } from "react";
import { Bar, Doughnut, Line, Scatter } from "react-chartjs-2";
import { Award, Clock, Moon, Sparkles, Users } from "lucide-react";
import { useFilters } from "../context/FilterContext";
import { fetchOverview } from "../services/api";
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
  SLEEP_QUALITY_COLORS,
} from "../components/charts/ChartConfig";

export default function OverviewPage() {
  const { filters } = useFilters();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchOverview(filters)
      .then((res) => setData(res))
      .catch((err) => {
        setError(err?.response?.data?.message || "Failed to load overview analytics.");
      })
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const kpis = data?.kpis;
  const charts = data?.charts;

  const platformChartData = useMemo(() => {
    const items = charts?.platform_popularity || [];
    return {
      labels: items.map((i) => i.platform),
      datasets: [
        {
          label: "Students",
          data: items.map((i) => i.count),
          backgroundColor: items.map((_, idx) => PALETTE[idx % PALETTE.length]),
          borderColor: "#ffffff",
          borderWidth: 2,
        },
      ],
    };
  }, [charts]);

  const usageHistChartData = useMemo(() => {
    const items = charts?.usage_distribution || [];
    return {
      labels: items.map((i) => i.bucket),
      datasets: [
        {
          label: "Number of Students",
          data: items.map((i) => i.count),
          backgroundColor: "rgba(59, 130, 246, 0.85)",
          borderRadius: 6,
        },
      ],
    };
  }, [charts]);

  const sleepQualityChartData = useMemo(() => {
    const items = charts?.sleep_quality_distribution || [];
    return {
      labels: items.map((i) => i.label),
      datasets: [
        {
          label: "Students",
          data: items.map((i) => i.count),
          backgroundColor: items.map((i) => SLEEP_QUALITY_COLORS[i.label] || "#3b82f6"),
          borderRadius: 6,
        },
      ],
    };
  }, [charts]);

  const deviceChartData = useMemo(() => {
    const items = charts?.device_comparison || [];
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
          label: "Avg Sleep Duration (hrs)",
          data: items.map((i) => i.avg_sleep),
          backgroundColor: "#8b5cf6",
          borderRadius: 6,
        },
      ],
    };
  }, [charts]);

  const ageChartData = useMemo(() => {
    const items = charts?.age_wise_usage || [];
    return {
      labels: items.map((i) => `${i.age}`),
      datasets: [
        {
          label: "Avg Social Media Usage (hrs/day)",
          data: items.map((i) => i.avg_usage),
          borderColor: "#3b82f6",
          backgroundColor: "rgba(59, 130, 246, 0.12)",
          fill: true,
          tension: 0.25,
          pointRadius: 4,
          pointBackgroundColor: "#2563eb",
        },
        {
          label: "Avg Sleep Duration (hrs/night)",
          data: items.map((i) => i.avg_sleep),
          borderColor: "#7c3aed",
          backgroundColor: "rgba(124, 58, 237, 0.08)",
          fill: false,
          tension: 0.25,
          pointRadius: 4,
          pointBackgroundColor: "#7c3aed",
        },
      ],
    };
  }, [charts]);

  const genderChartData = useMemo(() => {
    const items = charts?.gender_comparison || [];
    return {
      labels: items.map((i) => i.group),
      datasets: [
        {
          label: "Avg Daily Usage (hrs)",
          data: items.map((i) => i.avg_usage),
          backgroundColor: "#60a5fa",
          borderRadius: 6,
        },
        {
          label: "Avg Sleep Duration (hrs)",
          data: items.map((i) => i.avg_sleep),
          backgroundColor: "#a78bfa",
          borderRadius: 6,
        },
      ],
    };
  }, [charts]);

  const scatterChartData = useMemo(() => {
    const sp = charts?.scatter_plot;
    if (!sp) return { datasets: [] };
    const datasets = [
      {
        label: "Students",
        data: sp.points || [],
        backgroundColor: "rgba(59, 130, 246, 0.45)",
        borderColor: "rgba(37, 99, 235, 0.75)",
        pointRadius: 3.5,
        pointHoverRadius: 5.5,
      },
    ];
    if (sp.trendline && sp.trendline.length === 2) {
      datasets.push({
        label: "Linear Trend",
        data: sp.trendline,
        type: "line",
        borderColor: "#7c3aed",
        borderWidth: 2,
        borderDash: [6, 4],
        pointRadius: 0,
        fill: false,
      });
    }
    return { datasets };
  }, [charts]);

  const sleepSummarySub = useMemo(() => {
    const dist = charts?.sleep_quality_distribution || [];
    if (!dist.length) return "Rating scale 1–5";
    const poor = dist
      .filter((d) => d.label === "Very Poor" || d.label === "Poor")
      .reduce((acc, d) => acc + d.percentage, 0);
    return `${poor.toFixed(1)}% Poor / Very Poor`;
  }, [charts]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Overview Dashboard</h1>
          <p className="page-subtitle">
            Cohort-level summary of student social media engagement, device patterns, and sleep habits.
          </p>
        </div>
        {kpis && (
          <div className="cohort-badge">
            <Users size={14} color="#2563eb" />
            <span>
              Showing <strong>{kpis.total_students.toLocaleString()}</strong> of{" "}
              {kpis.total_dataset_students.toLocaleString()} students ({kpis.percent_of_dataset}%)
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
              label="Total Students"
              value={kpis ? kpis.total_students.toLocaleString() : "—"}
              subtitle={kpis ? `${kpis.percent_of_dataset}% of collected dataset` : ""}
              icon={Users}
              tone="blue"
            />
            <KpiCard
              label="Avg Daily Usage"
              value={kpis?.avg_daily_usage != null ? `${kpis.avg_daily_usage} hrs` : "—"}
              subtitle={
                kpis?.median_daily_usage != null
                  ? `Median: ${kpis.median_daily_usage} hrs/day`
                  : ""
              }
              icon={Clock}
              tone="purple"
            />
            <KpiCard
              label="Avg Sleep Duration"
              value={kpis?.avg_sleep_duration != null ? `${kpis.avg_sleep_duration} hrs` : "—"}
              subtitle={
                kpis?.median_sleep_duration != null
                  ? `Median: ${kpis.median_sleep_duration} hrs/night`
                  : ""
              }
              icon={Moon}
              tone="blue"
            />
            <KpiCard
              label="Most Popular Platform"
              value={kpis?.most_popular_platform || "—"}
              subtitle={
                kpis?.most_popular_platform
                  ? `${kpis.most_popular_platform_count.toLocaleString()} students (${kpis.most_popular_platform_pct}%)`
                  : ""
              }
              icon={Award}
              tone="purple"
            />
            <KpiCard
              label="Avg Sleep Quality"
              value={
                kpis?.avg_sleep_quality_score != null
                  ? `${kpis.avg_sleep_quality_score} / 5`
                  : "—"
              }
              subtitle={sleepSummarySub}
              icon={Sparkles}
              tone="blue"
            />
          </div>

          <div className="charts-grid">
            <ChartCard
              title="Platform Popularity"
              subtitle="Distribution of primary social media platform selections"
              isEmpty={!charts?.platform_popularity?.length}
            >
              <Doughnut
                data={platformChartData}
                options={{
                  ...BASE_CHART_OPTIONS,
                  cutout: "58%",
                  plugins: {
                    ...BASE_CHART_OPTIONS.plugins,
                    legend: {
                      ...BASE_CHART_OPTIONS.plugins.legend,
                      position: "right",
                    },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Daily Screen-Time Distribution"
              subtitle="Student counts grouped by daily usage hours"
              isEmpty={!charts?.usage_distribution?.length}
            >
              <Bar
                data={usageHistChartData}
                options={{
                  ...BASE_CHART_OPTIONS,
                  plugins: { ...BASE_CHART_OPTIONS.plugins, legend: { display: false } },
                  scales: {
                    x: { grid: { display: false }, ticks: AXIS_TICK_STYLE },
                    y: {
                      beginAtZero: true,
                      grid: AXIS_GRID_STYLE,
                      ticks: AXIS_TICK_STYLE,
                      title: { display: true, text: "Students", color: "#64748b", font: { size: 11 } },
                    },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Sleep Quality Distribution"
              subtitle="Self-reported sleep quality ratings (1 = Very Poor, 5 = Excellent)"
              isEmpty={!charts?.sleep_quality_distribution?.some((d) => d.count > 0)}
            >
              <Bar
                data={sleepQualityChartData}
                options={{
                  ...BASE_CHART_OPTIONS,
                  plugins: { ...BASE_CHART_OPTIONS.plugins, legend: { display: false } },
                  scales: {
                    x: { grid: { display: false }, ticks: AXIS_TICK_STYLE },
                    y: {
                      beginAtZero: true,
                      grid: AXIS_GRID_STYLE,
                      ticks: AXIS_TICK_STYLE,
                      title: { display: true, text: "Students", color: "#64748b", font: { size: 11 } },
                    },
                  },
                }}
              />
            </ChartCard>

            <ChartCard
              title="Device Type Comparison"
              subtitle="Average daily usage vs average sleep duration by primary device"
              isEmpty={!charts?.device_comparison?.length}
            >
              <Bar
                data={deviceChartData}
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
              title="Age-Wise Social Media Usage & Sleep"
              subtitle="Mean daily usage and sleep duration across student ages"
              isEmpty={!charts?.age_wise_usage?.length}
            >
              <Line
                data={ageChartData}
                options={{
                  ...BASE_CHART_OPTIONS,
                  scales: {
                    x: {
                      grid: { display: false },
                      ticks: AXIS_TICK_STYLE,
                      title: { display: true, text: "Age (years)", color: "#64748b", font: { size: 11 } },
                    },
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
              title="Gender-Wise Usage Comparison"
              subtitle="Average daily social media hours and sleep duration by gender"
              isEmpty={!charts?.gender_comparison?.length}
            >
              <Bar
                data={genderChartData}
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
              title="Screen Time vs. Sleep Duration"
              subtitle={
                charts?.scatter_plot?.sampled
                  ? `Showing stratified sample of ${charts.scatter_plot.points.length.toLocaleString()} of ${charts.scatter_plot.total_points.toLocaleString()} students (correlation computed on full filtered set)`
                  : `Showing all ${charts?.scatter_plot?.total_points?.toLocaleString() || 0} filtered student records`
              }
              badge={
                charts?.scatter_plot?.correlation_r != null
                  ? `Pearson r = ${charts.scatter_plot.correlation_r}`
                  : null
              }
              badgeTone="purple"
              span2
              tall
              isEmpty={!charts?.scatter_plot?.points?.length}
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
                            return `${raw.student_id} (${raw.platform}): ${raw.x}h usage, ${raw.y}h sleep (${raw.sleep_quality})`;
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
                      title: {
                        display: true,
                        text: "Daily Social Media Usage (hours)",
                        color: "#475569",
                        font: { size: 12, weight: "600" },
                      },
                    },
                    y: {
                      type: "linear",
                      grid: AXIS_GRID_STYLE,
                      ticks: AXIS_TICK_STYLE,
                      title: {
                        display: true,
                        text: "Sleep Duration (hours)",
                        color: "#475569",
                        font: { size: 12, weight: "600" },
                      },
                    },
                  },
                }}
              />
            </ChartCard>
          </div>
        </>
      )}
    </div>
  );
}
