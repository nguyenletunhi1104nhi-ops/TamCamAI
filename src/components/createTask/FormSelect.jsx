import { uiLabel } from "../../utils/uiLabels";
import { useId } from "react";

function FormSelect({ label, icon, value, onChange, options }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
      </label>

      <div className="ui-input flex items-center gap-3 focus-within:border-pink-400">
        <span className="text-pink-500 text-xl">{icon}</span>
        <select
          id={id}
          value={value}
          onChange={onChange}
          className="w-full outline-none bg-white text-gray-700"
        >
          {options.map((item) => (
            <option key={item.value || item} value={item.value || item}>{uiLabel(item.label || item)}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default FormSelect;
