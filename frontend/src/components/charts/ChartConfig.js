import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

// Clean SaaS palette anchored in soft blues & purples
export const PALETTE = [
  "#3b82f6", // Soft Blue
  "#7c3aed", // Purple
  "#60a5fa", // Sky Blue
  "#a78bfa", // Lavender
  "#2563eb", // Royal Blue
  "#8b5cf6", // Violet
  "#93c5fd", // Light Blue
  "#c4b5fd", // Pale Purple
];

export const SLEEP_QUALITY_COLORS = {
  "Very Poor": "#ef4444",
  Poor: "#f97316",
  Fair: "#3b82f6",
  Good: "#10b981",
  Excellent: "#7c3aed",
};

export const BASE_CHART_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  animation: {
    duration: 180,
  },
  plugins: {
    legend: {
      labels: {
        boxWidth: 12,
        boxHeight: 12,
        padding: 14,
        color: "#475569",
        font: {
          family: "Inter, sans-serif",
          size: 12,
          weight: "500",
        },
      },
    },
    tooltip: {
      backgroundColor: "#0f172a",
      titleColor: "#f8fafc",
      bodyColor: "#e2e8f0",
      padding: 10,
      cornerRadius: 8,
      displayColors: true,
    },
  },
};

export const AXIS_GRID_STYLE = {
  color: "#f1f5f9",
  drawBorder: false,
};

export const AXIS_TICK_STYLE = {
  color: "#64748b",
  font: {
    family: "Inter, sans-serif",
    size: 11,
  },
};
