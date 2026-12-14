import { useId } from "react";

function FormInput({ label, required, icon, type = "text", value, onChange, placeholder }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-gray-700 mb-2">
        {label} {required && <span className="text-pink-500">*</span>}
      </label>

      <div className="ui-input flex items-center gap-3 focus-within:border-pink-400">
        <span className="text-pink-500 text-xl">{icon}</span>
        <input
          id={id}
          required={required}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full outline-none text-gray-700"
        />
      </div>
    </div>
  );
}

export default FormInput;
