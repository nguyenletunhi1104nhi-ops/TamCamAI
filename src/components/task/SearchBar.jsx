import { FiSearch } from "react-icons/fi";

function SearchBar({ value = "", onChange }) {
  return (
    <div className="relative">
      <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />

      <input
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder="Tìm kiếm task, mô tả, checklist..."
        className="ui-input pl-11"
      />
    </div>
  );
}

export default SearchBar;
