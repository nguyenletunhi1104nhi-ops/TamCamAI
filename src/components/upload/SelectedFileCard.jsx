import { FileText } from "lucide-react";
function SelectedFileCard({ file, onRemove }) {
  if (!file) return null;

  const sizeMB = (file.size / 1024 / 1024).toFixed(2);

  return (
    <div className="ui-panel flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-pink-50 text-pink-500 flex items-center justify-center text-xl">
          <FileText size={20} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-base break-all">{file.name}</h3>
          <p className="text-gray-500 text-sm mt-1">{sizeMB} MB</p>
        </div>
      </div>

      <button type="button" onClick={onRemove} className="ui-button ui-button--secondary">
        Xóa
      </button>
    </div>
  );
}

export default SelectedFileCard;
