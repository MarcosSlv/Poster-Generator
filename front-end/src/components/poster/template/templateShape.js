import PropTypes from "prop-types";

export const fieldShape = PropTypes.shape({
  name: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  column: PropTypes.string.isRequired,
  type: PropTypes.oneOf(["text", "price", "measure"]).isRequired,
  required: PropTypes.bool,
  shared: PropTypes.bool,
  default: PropTypes.string,
  placeholder: PropTypes.string,
  multiline: PropTypes.bool,
  greaterThan: PropTypes.string,
  layout: PropTypes.oneOf(["full", "half"])
});

export const templateShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  description: PropTypes.string,
  assistant: PropTypes.bool,
  assistantSample: PropTypes.shape({
    text: PropTypes.string.isRequired,
    hint: PropTypes.string,
    columns: PropTypes.arrayOf(PropTypes.string)
  }),
  fields: PropTypes.arrayOf(fieldShape).isRequired,
  example: PropTypes.arrayOf(PropTypes.object)
});
