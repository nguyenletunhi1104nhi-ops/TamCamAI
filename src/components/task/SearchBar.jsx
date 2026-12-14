import { Search as FiSearch } from "lucide-react";

function SearchBar({ value = "", onChange }) {
  return (
    <div className="relative">
      <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400"  size={20} />

      <input
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder="Tìm kiếm công việc, mô tả, danh sách bước..."
        className="ui-input pl-11"
      />
    </div>
  );
}

export default SearchBar;
