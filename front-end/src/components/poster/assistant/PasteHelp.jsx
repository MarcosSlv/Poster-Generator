import { useState } from "react";
import PropTypes from "prop-types";
import { AnimatePresence } from "framer-motion";

import Button from "../../ui/Button";
import ModalOverlay from "../../ui/ModalOverlay";

// Uma célula por coluna: as do fim podem faltar na linha (ex.: sem limite).
const cells = (line, columns) => {
  const values = line.split("\t");

  return columns.map((_, index) => values[index] ?? "");
};

function SampleLines({ sample }) {
  const lines = sample.text.split("\n");

  if (sample.columns) {
    return (
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-border text-muted-foreground">
            <tr>
              {sample.columns.map((column) => <th key={column} className="px-2 py-2 font-semibold sm:px-3">{column}</th>)}
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line} className="border-b border-border last:border-0">
                {cells(line, sample.columns).map((cell, index) => (
                  <td key={sample.columns[index]} className={`px-2 py-2 sm:px-3 ${cell.startsWith("R$") ? "whitespace-nowrap" : ""}`}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-border text-sm">
      {lines.map((line) => <li key={line} className="px-3 py-2">{line}</li>)}
    </ul>
  );
}

function Sample({ sample, showTitle }) {
  return (
    <section className="mt-4">
      {showTitle && <h6 className="mb-1 font-bold">{sample.title}</h6>}
      {sample.hint && <p className="mb-2 text-sm text-muted-foreground">{sample.hint}</p>}
      <SampleLines sample={sample} />
    </section>
  );
}

// Amostra de como colar a lista do modelo escolhido. No automático, mostra o padrão e
// o 10zão, e depois os modelos com formato próprio (otherSamples).
function PasteHelp({ samples, otherSamples = [] }) {
  const [isOpen, setIsOpen] = useState(false);
  const several = samples.length > 1;

  return (
    <>
      <p className="mb-3 text-center text-sm text-muted-foreground">
        Dúvidas de como colar?{" "}
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="font-semibold text-card-foreground underline transition hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Veja a amostra
        </button>
      </p>

      <AnimatePresence>
        {isOpen && (
          <ModalOverlay
            key="paste-help"
            title={several ? "Como colar a lista" : `Como colar a lista: ${samples[0].title}`}
            onClose={() => setIsOpen(false)}
            cardClassName="max-w-xl"
            footer={<Button className="px-4 py-2" onClick={() => setIsOpen(false)} text="Ok, entendi." />}
          >
            <p>
              Uma oferta por linha, copiada da planilha ou digitada.{several && " Padrão e 10zão podem vir na mesma lista."}
            </p>

            {samples.map((sample) => <Sample key={sample.title} sample={sample} showTitle={several} />)}

            {otherSamples.length > 0 && (
              <div className="mt-6 border-t border-border pt-4">
                <p>Para colar neste formato, escolha antes o modelo do cartaz:</p>
                {otherSamples.map((sample) => <Sample key={sample.title} sample={sample} showTitle />)}
              </div>
            )}
          </ModalOverlay>
        )}
      </AnimatePresence>
    </>
  );
}

const sampleShape = PropTypes.shape({
  title: PropTypes.string.isRequired,
  hint: PropTypes.string,
  columns: PropTypes.arrayOf(PropTypes.string),
  text: PropTypes.string.isRequired
});

SampleLines.propTypes = { sample: sampleShape.isRequired };

Sample.propTypes = { sample: sampleShape.isRequired, showTitle: PropTypes.bool };

PasteHelp.propTypes = {
  samples: PropTypes.arrayOf(sampleShape).isRequired,
  otherSamples: PropTypes.arrayOf(sampleShape)
};

export default PasteHelp;
