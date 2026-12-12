import PropTypes from "prop-types";

function ErrorText({ id, children, alert = false, className = "" }) {
  if (!children) {
    return null;
  }

  return (
    <p
      id={id}
      role={alert ? "alert" : undefined}
      className={`text-center text-sm font-bold text-error ${className}`}
    >
      {children}
    </p>
  );
}

ErrorText.propTypes = {
  id: PropTypes.string,
  children: PropTypes.node,
  alert: PropTypes.bool,
  className: PropTypes.string
};

export default ErrorText;
