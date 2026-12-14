import StateMessage from "../ui/StateMessage";
export default function TaskSyncError({ error, onRetry }) {
  return <StateMessage variant="error" title={error} onRetry={onRetry} retryLabel="Thử đồng bộ lại" />;
}
