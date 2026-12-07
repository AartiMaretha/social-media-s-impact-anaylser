import { Loader2 } from "lucide-react";

export default function LoadingBar({ message = "Updating analytics from student dataset..." }) {
  return (
    <div className="loading-bar" role="status" aria-live="polite">
      <Loader2 size={16} className="spin" />
      <span>{message}</span>
    </div>
  );
}
