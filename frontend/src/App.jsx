import { Navigate, Route, Routes } from "react-router-dom";
import { FilterProvider } from "./context/FilterContext";
import Layout from "./components/Layout";
import OverviewPage from "./pages/OverviewPage";
import SocialMediaPage from "./pages/SocialMediaPage";
import SleepPage from "./pages/SleepPage";
import StudentExplorerPage from "./pages/StudentExplorerPage";
import InsightsPage from "./pages/InsightsPage";
import AboutPage from "./pages/AboutPage";

export default function App() {
  return (
    <FilterProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/social-media" element={<SocialMediaPage />} />
          <Route path="/sleep" element={<SleepPage />} />
          <Route path="/students" element={<StudentExplorerPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </FilterProvider>
  );
}
