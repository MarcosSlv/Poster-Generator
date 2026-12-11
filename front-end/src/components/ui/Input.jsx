import PropTypes from "prop-types";

import { errorIdFor } from "./fieldIds";

function Input({ id, type, placeholder, name, accept, inputMode, register, validation, invalid = false, hintId, className = "" }) {
  const inputId = id ?? name;

  return (
    <input
      id={inputId}
      type={type}
      placeholder={placeholder}
      accept={accept}
      inputMode={inputMode}
      autoComplete="off"
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? errorIdFor(inputId) : hintId}
      {...register(name, validation)}
      className={`flex-1 rounded-lg border border-field bg-input px-3 py-2 text-foreground outline-none transition placeholder:text-muted-foreground hover:border-foreground focus:border-ring focus:ring-1 focus:ring-ring ${className}`}
    />);
}

Input.propTypes = {
  id: PropTypes.string,
  type: PropTypes.string,
  placeholder: PropTypes.string,
  name: PropTypes.string.isRequired,
  accept: PropTypes.string,
  inputMode: PropTypes.oneOf(["text", "decimal", "numeric"]),
  register: PropTypes.func.isRequired,
  validation: PropTypes.object,
  invalid: PropTypes.bool,
  hintId: PropTypes.string,
  className: PropTypes.string
};

export default Input;
