import PropTypes from "prop-types";

import { formatPrice, priceSuggestion } from "../../services/price";

// Mostra o preço como vai sair no cartaz quando ele difere do que foi digitado
// ("19.9" → "R$ 19,90") e pergunta quando falta a vírgula ("1999" → "19,99?").
function PriceHint({ id, value, onUseSuggestion, className = "" }) {
  const printed = formatPrice(value);
  const suggestion = priceSuggestion(value);

  if (!printed || (!suggestion && printed === String(value ?? "").trim())) {
    return null;
  }

  return (
    <p
      id={id}
      className={`mt-1 text-xs tabular-nums ${suggestion ? "font-semibold text-warning" : "text-muted-foreground"} ${className}`}
    >
      No cartaz: <span className="whitespace-nowrap">R$ {printed}.</span>
      {suggestion && (
        <>
          {" "}
          <button
            type="button"
            onClick={() => onUseSuggestion(suggestion)}
            className="whitespace-nowrap underline underline-offset-2 transition hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Quis dizer {suggestion}?
          </button>
        </>
      )}
    </p>
  );
}

PriceHint.propTypes = {
  id: PropTypes.string,
  value: PropTypes.string,
  onUseSuggestion: PropTypes.func.isRequired,
  className: PropTypes.string
};

export default PriceHint;
