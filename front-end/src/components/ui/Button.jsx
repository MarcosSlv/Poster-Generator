import { forwardRef } from "react";
import PropTypes from "prop-types";

import { BASE_CLASS, VARIANT_CLASS } from "./buttonClasses";

const DISABLED_CLASS = "cursor-not-allowed border-transparent bg-muted text-muted-foreground shadow-none";

const Button = forwardRef(function Button({ type = "button", text, disabled = false, onClick, variant = "primary", className = "" }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${BASE_CLASS} ${disabled ? DISABLED_CLASS : VARIANT_CLASS[variant]} ${className}`}
    >
      {text}
    </button>
  );
});

Button.propTypes = {
  type: PropTypes.oneOf(["button", "submit", "reset"]),
  text: PropTypes.node,
  disabled: PropTypes.bool,
  onClick: PropTypes.func,
  variant: PropTypes.oneOf(["primary", "secondary"]),
  className: PropTypes.string
};

export default Button;
