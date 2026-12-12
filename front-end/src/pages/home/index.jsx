import { useState } from 'react';
import PropTypes from 'prop-types';
import * as Tabs from '@radix-ui/react-tabs';

import HeaderComponent from "../../components/ui/Header";

import ComboSingleForm from "../../components/poster/combo/ComboSingleForm";
import StandardSingleForm from "../../components/poster/standard/StandardSingleForm";
import StandardSheetUpload from "../../components/poster/standard/StandardSheetUpload";
import ComboSheetUpload from "../../components/poster/combo/ComboSheetUpload";
import SheetAssistant from "../../components/poster/SheetAssistant";
import TemplatePosters from "../../components/poster/template/TemplatePosters";
import Spinner from "../../components/ui/Spinner";
import useTemplates from "../../hooks/useTemplates";

const TRIGGER_CLASS = "px-6 py-3 font-medium transition hover:text-secondary data-[state=active]:-mb-[2px] data-[state=active]:border-b-2 data-[state=active]:border-secondary data-[state=active]:text-secondary";

const MODEL_TRIGGER_CLASS = TRIGGER_CLASS.replace("px-6", "whitespace-nowrap px-3 sm:px-4");

// No celular as três formas dividem a largura em partes iguais; a partir do sm,
// cada aba tem o tamanho do rótulo.
const PROCESS_TRIGGER_CLASS = TRIGGER_CLASS.replace("px-6", "min-w-0 flex-1 whitespace-nowrap px-2 sm:flex-none sm:px-6");

// Painéis inativos continuam montados, só escondidos: trocar de aba não apaga
// o que foi digitado nem o cartaz já gerado.
const PANEL_CLASS = "panel-enter data-[state=inactive]:hidden";

const PROCESS_TYPES = ["Individuais", "Planilhas", "Assistente"];

// Modelos fixos; os do servidor entram depois deles, cada um com a sua aba.
const BUILT_IN_MODELS = [
  { value: "padrao", label: "Padrão", Individuais: <StandardSingleForm />, Planilhas: <StandardSheetUpload /> },
  { value: "10zao", label: "10zão", Individuais: <ComboSingleForm />, Planilhas: <ComboSheetUpload /> }
];

const templateModel = (template) => ({
  value: `modelo-${template.id}`,
  label: template.label,
  Individuais: <TemplatePosters template={template} mode="single" />,
  Planilhas: <TemplatePosters template={template} mode="sheet" />
});

function ModelTabs({ processType, value, onChange }) {
  const { templates, loading, error, retry } = useTemplates();
  const models = [...BUILT_IN_MODELS, ...templates.map(templateModel)];

  return (
    <Tabs.Root value={value} onValueChange={onChange} className="w-full">
      <Tabs.List
        aria-label="Modelo do cartaz"
        className="flex flex-wrap justify-center gap-x-2 border-b-2 border-border text-muted-foreground"
      >
        {models.map((model) => (
          <Tabs.Trigger key={model.value} value={model.value} className={MODEL_TRIGGER_CLASS}>
            {model.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      <div role="status" className="mt-2 flex min-h-6 flex-wrap items-center justify-center gap-x-2 text-center text-sm text-muted-foreground">
        {loading && <><Spinner label="Carregando modelos" /> Carregando modelos…</>}
        {error && (
          <>
            Modelos personalizados indisponíveis.
            <button
              type="button"
              onClick={retry}
              className="whitespace-nowrap font-semibold underline transition hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Tentar de novo
            </button>
          </>
        )}
      </div>

      <div className="mt-4">
        {models.map((model) => (
          <Tabs.Content key={model.value} value={model.value} forceMount className={PANEL_CLASS}>
            {model[processType]}
          </Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}

ModelTabs.propTypes = {
  processType: PropTypes.oneOf(["Individuais", "Planilhas"]).isRequired,
  value: PropTypes.string.isRequired,
  onChange: PropTypes.func.isRequired
};

function Home() {
  const [processType, setProcessType] = useState("Individuais");
  const [modelType, setModelType] = useState("padrao");

  return (
    <div className="overflow-x-clip">
      <HeaderComponent title={"Criação de cartazes"} />
      <Tabs.Root value={processType} onValueChange={setProcessType} className="container mx-auto my-5">
        <div className="mb-6 flex justify-center">
          <Tabs.List
            aria-label="Forma de criar os cartazes"
            className="flex w-full max-w-md justify-center border-b-2 sm:gap-2 border-border text-muted-foreground"
          >
            {PROCESS_TYPES.map((process) => (
              <Tabs.Trigger key={process} value={process} className={PROCESS_TRIGGER_CLASS}>
                {process}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
        </div>

        <div className="form-container mx-auto max-w-lg rounded-lg border border-border bg-card p-6 text-card-foreground shadow-md">
          {PROCESS_TYPES.map((process) => (
            <Tabs.Content key={process} value={process} forceMount className={PANEL_CLASS}>
              {process === "Assistente"
                ? <SheetAssistant />
                : <ModelTabs processType={process} value={modelType} onChange={setModelType} />}
            </Tabs.Content>
          ))}
        </div>
      </Tabs.Root>
    </div>
  );
}

export default Home;
