export default function TaskSyncError({ error, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
      <p>{error}</p>
      <button type="button" onClick={onRetry} className="mt-2 font-semibold underline">Thử đồng bộ lại</button>
    </div>
  );
}
