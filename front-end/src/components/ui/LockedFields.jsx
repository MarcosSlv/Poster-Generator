import PropTypes from "prop-types";

// Trava os campos enquanto os cartazes são gerados: uma edição no meio faria o
// PDF dos valores antigos aparecer como resultado dos valores novos.
function LockedFields({ locked, children }) {
  return (
    <fieldset disabled={locked} aria-busy={locked || undefined} className="m-0 min-w-0 border-0 p-0">
      {children}
    </fieldset>
  );
}

LockedFields.propTypes = {
  locked: PropTypes.bool,
  children: PropTypes.node
};

export default LockedFields;
