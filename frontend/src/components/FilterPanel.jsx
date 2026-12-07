import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useFilters } from "../context/FilterContext";

export default function FilterPanel() {
  const {
    filters,
    filterOptions,
    activeFiltersList,
    activeFilterCount,
    updateFilter,
    resetFilters,
  } = useFilters();

  const handleClearSingle = (key) => {
    if (key === "min_usage" || key === "max_usage") {
      updateFilter(key, "");
    } else {
      updateFilter(key, "All");
    }
  };

  return (
    <section className="filter-panel" aria-label="Global Dashboard Filters">
      <div className="filter-panel-top">
        <div className="filter-panel-title">
          <SlidersHorizontal size={16} color="#2563eb" />
          <span>Global Cohort Filters</span>
          {activeFilterCount > 0 && (
            <span className="filter-count-pill">{activeFilterCount} active</span>
          )}
        </div>

        <div className="filter-actions">
          <button
            type="button"
            className="btn btn-ghost-reset"
            onClick={resetFilters}
            disabled={activeFilterCount === 0}
          >
            <RotateCcw size={14} />
            Reset All Filters
          </button>
        </div>
      </div>

      <div className="filter-grid">
        <div className="filter-field">
          <label className="filter-label" htmlFor="filter-age-group">
            Age Group
          </label>
          <select
            id="filter-age-group"
            className="filter-select"
            value={filters.age_group}
            onChange={(e) => updateFilter("age_group", e.target.value)}
          >
            <option value="All">All Ages</option>
            {filterOptions.age_groups.map((grp) => (
              <option key={grp} value={grp}>
                {grp} yrs
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label className="filter-label" htmlFor="filter-gender">
            Gender
          </label>
          <select
            id="filter-gender"
            className="filter-select"
            value={filters.gender}
            onChange={(e) => updateFilter("gender", e.target.value)}
          >
            <option value="All">All Genders</option>
            {filterOptions.genders.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label className="filter-label" htmlFor="filter-academic-level">
            Academic Level
          </label>
          <select
            id="filter-academic-level"
            className="filter-select"
            value={filters.academic_level}
            onChange={(e) => updateFilter("academic_level", e.target.value)}
          >
            <option value="All">All Levels</option>
            {filterOptions.academic_levels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label className="filter-label" htmlFor="filter-platform">
            Social Platform
          </label>
          <select
            id="filter-platform"
            className="filter-select"
            value={filters.platform}
            onChange={(e) => updateFilter("platform", e.target.value)}
          >
            <option value="All">All Platforms</option>
            {filterOptions.platforms.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label className="filter-label" htmlFor="filter-device">
            Device Type
          </label>
          <select
            id="filter-device"
            className="filter-select"
            value={filters.device_type}
            onChange={(e) => updateFilter("device_type", e.target.value)}
          >
            <option value="All">All Devices</option>
            {filterOptions.device_types.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label className="filter-label" htmlFor="filter-usage-group">
            Daily Usage Tier
          </label>
          <select
            id="filter-usage-group"
            className="filter-select"
            value={filters.usage_group}
            onChange={(e) => updateFilter("usage_group", e.target.value)}
          >
            <option value="All">All Usage Tiers</option>
            {filterOptions.usage_groups.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label className="filter-label" htmlFor="filter-min-usage">
            Daily Usage Range (hrs)
          </label>
          <div className="usage-range-row">
            <input
              id="filter-min-usage"
              type="number"
              min="0"
              max="24"
              step="0.5"
              placeholder={`Min (${filterOptions.usage_range?.min ?? 0})`}
              className="filter-input"
              value={filters.min_usage}
              onChange={(e) => updateFilter("min_usage", e.target.value)}
              aria-label="Minimum daily usage hours"
            />
            <span style={{ color: "#94a3b8", fontSize: "12px" }}>–</span>
            <input
              id="filter-max-usage"
              type="number"
              min="0"
              max="24"
              step="0.5"
              placeholder={`Max (${filterOptions.usage_range?.max ?? 14})`}
              className="filter-input"
              value={filters.max_usage}
              onChange={(e) => updateFilter("max_usage", e.target.value)}
              aria-label="Maximum daily usage hours"
            />
          </div>
        </div>

        <div className="filter-field">
          <label className="filter-label" htmlFor="filter-sleep-quality">
            Sleep Quality
          </label>
          <select
            id="filter-sleep-quality"
            className="filter-select"
            value={filters.sleep_quality}
            onChange={(e) => updateFilter("sleep_quality", e.target.value)}
          >
            <option value="All">All Ratings</option>
            {filterOptions.sleep_qualities.map((sq) => (
              <option key={sq} value={sq}>
                {sq}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeFiltersList.length > 0 && (
        <div className="filter-chips">
          {activeFiltersList.map((item) => (
            <span key={item.key} className="filter-chip">
              <span>
                <strong>{item.label}:</strong> {item.value}
              </span>
              <button
                type="button"
                aria-label={`Remove ${item.label} filter`}
                onClick={() => handleClearSingle(item.key)}
              >
                <X size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
