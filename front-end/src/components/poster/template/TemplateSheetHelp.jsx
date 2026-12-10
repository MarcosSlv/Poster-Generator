import { useState } from "react";
import PropTypes from "prop-types";
import { AnimatePresence } from "framer-motion";
import { MdDownload } from "react-icons/md";

import { downloadSheet } from "../../../services/sheetWriter";
import Button from "../../ui/Button";
import ModalOverlay from "../../ui/ModalOverlay";
import { templateShape } from "./templateShape";

const TYPE_HINT = {
  price: "só o número: 16,99",
  measure: "UN ou KG"
};

function TemplateSheetHelp({ template, layout }) {
  const [isOpen, setIsOpen] = useState(false);

  const withDefault = template.fields.filter((field) => field.default);
  const example = template.example?.[0] ?? {};

  const downloadModel = () => downloadSheet(template.example ?? [], layout, `modelo-${template.id}.xlsx`);

  return (
    <>
      <div className="my-2 flex justify-center py-2 text-card-foreground">
        <p>
          Dúvidas quanto ao modelo da planilha?{" "}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="p-0 font-extrabold underline transition hover:cursor-pointer hover:text-secondary hover:duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Veja aqui
          </button>
        </p>
      </div>

      <AnimatePresence>
        {isOpen && (
          <ModalOverlay
            key="template-help"
            title={`Planilha: ${template.label}`}
            onClose={() => setIsOpen(false)}
            cardClassName="max-w-xl"
            footer={<Button className="px-4 py-2" onClick={() => setIsOpen(false)} text="Ok, entendi." />}
          >
            <p>A primeira linha da planilha (.xlsx) traz os cabeçalhos abaixo, em qualquer ordem:</p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Coluna</th>
                    <th className="py-2 pr-3 font-semibold">Exemplo</th>
                    <th className="py-2 font-semibold">Observação</th>
                  </tr>
                </thead>
                <tbody>
                  {template.fields.map((field) => (
                    <tr key={field.name} className="border-b border-border last:border-0">
                      <td className="py-2 pr-3 font-mono font-semibold">{field.column}</td>
                      <td className="py-2 pr-3">{example[field.name] || "—"}</td>
                      <td className="py-2 text-muted-foreground">
                        {field.required ? "obrigatória" : "opcional"}
                        {TYPE_HINT[field.type] ? ` · ${TYPE_HINT[field.type]}` : ""}
                        {field.default ? ` · sem a coluna: ${field.default}` : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {withDefault.length > 0 && (
              <p className="mt-4 text-sm text-muted-foreground">
                Célula de {withDefault.map((field) => field.column).join(" ou ")} em branco tira esse texto do cartaz. Sem a
                coluna na planilha, todos os cartazes usam o texto padrão.
              </p>
            )}
            <p className="mt-2 text-sm text-muted-foreground">
              Para quebrar a linha do produto num ponto escolhido, use Alt+Enter dentro da célula.
            </p>

            <div className="mt-4 flex justify-center">
              <Button
                onClick={downloadModel}
                text={
                  <>
                    <MdDownload className="mr-2 text-xl" />
                    Baixar modelo
                  </>
                }
              />
            </div>
          </ModalOverlay>
        )}
      </AnimatePresence>
    </>
  );
}

TemplateSheetHelp.propTypes = {
  template: templateShape.isRequired,
  layout: PropTypes.object.isRequired
};

export default TemplateSheetHelp;
