import { FilterX, RotateCcw } from "lucide-react";
import { useFilters } from "../context/FilterContext";

export default function EmptyState({
  title = "No matching student records",
  description = "No students match the currently selected combination of filters. Try broadening or resetting your filters.",
}) {
  const { resetFilters, activeFilterCount } = useFilters();

  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <FilterX size={24} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {activeFilterCount > 0 && (
        <button type="button" className="btn btn-primary" onClick={resetFilters}>
          <RotateCcw size={14} />
          Reset All Filters
        </button>
      )}
    </div>
  );
}
