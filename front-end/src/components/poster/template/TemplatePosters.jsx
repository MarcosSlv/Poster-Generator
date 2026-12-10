import { useState } from "react";
import PropTypes from "prop-types";

import useTemplates from "../../../hooks/useTemplates";
import Button from "../../ui/Button";
import ErrorText from "../../ui/ErrorText";
import Spinner from "../../ui/Spinner";
import TemplateSheetUpload from "./TemplateSheetUpload";
import TemplateSingleForm from "./TemplateSingleForm";

const SELECT_CLASS = "w-full rounded-lg border border-border bg-input px-4 py-2 text-foreground outline-none transition hover:border-secondary focus:border-ring focus:ring-1 focus:ring-ring";

// Aba "Personalizado": escolhe o modelo e mostra o formulário individual
// ou o upload de planilha dele.
function TemplatePosters({ mode }) {
  const { templates, loading, error, retry } = useTemplates();
  const [selectedId, setSelectedId] = useState("");

  if (loading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner label="Carregando modelos" />
      </div>
    );
  }

  if (error || templates.length === 0) {
    return (
      <div className="space-y-4 py-2">
        <ErrorText alert>{error || "Nenhum modelo personalizado disponível."}</ErrorText>
        <div className="flex justify-center">
          <Button variant="secondary" onClick={retry} text="Tentar de novo" />
        </div>
      </div>
    );
  }

  const template = templates.find((item) => item.id === selectedId) ?? templates[0];
  const Content = mode === "sheet" ? TemplateSheetUpload : TemplateSingleForm;

  return (
    <div className="space-y-5">
      <div className="text-center">
        {templates.length > 1 ? (
          <>
            <label htmlFor="template" className="mb-2 block">Modelo</label>
            <select
              id="template"
              value={template.id}
              onChange={(event) => setSelectedId(event.target.value)}
              className={SELECT_CLASS}
            >
              {templates.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </>
        ) : (
          <h5 className="text-lg font-semibold">{template.label}</h5>
        )}
        <p className="mt-1 text-sm text-muted-foreground">{template.description}</p>
      </div>

      <Content key={template.id} template={template} />
    </div>
  );
}

TemplatePosters.propTypes = {
  mode: PropTypes.oneOf(["single", "sheet"]).isRequired
};

export default TemplatePosters;
