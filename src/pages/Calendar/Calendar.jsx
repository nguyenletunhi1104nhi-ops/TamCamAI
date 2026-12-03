import { useLocation } from "react-router-dom";
import WeekView from "../../components/calendar/WeekView";

export default function Calendar() {
  const location = useLocation();
  const highlightedTaskId = new URLSearchParams(location.search).get("highlightTaskId");
  return <WeekView highlightedTaskId={highlightedTaskId} />;
}
