import { useState } from 'react';
import * as Tabs from '@radix-ui/react-tabs';

import HeaderComponent from "../../components/ui/Header";

import { motion, AnimatePresence } from "framer-motion";
import ComboSingleForm from "../../components/poster/combo/ComboSingleForm";
import StandardSingleForm from "../../components/poster/standard/StandardSingleForm";
import StandardSheetUpload from "../../components/poster/standard/StandardSheetUpload";
import ComboSheetUpload from "../../components/poster/combo/ComboSheetUpload";
import SheetAssistant from "../../components/poster/SheetAssistant";
import TemplatePosters from "../../components/poster/template/TemplatePosters";

const TRIGGER_CLASS = "px-6 py-3 font-medium transition hover:text-secondary data-[state=active]:-mb-[2px] data-[state=active]:border-b-2 data-[state=active]:border-secondary data-[state=active]:text-secondary";

const MODEL_TRIGGER_CLASS = TRIGGER_CLASS.replace("px-6", "px-4");

const TRANSITION = { duration: 0.3, ease: "easeOut" };

const MODEL_TYPES = ["Padrão", "Combo", "Personalizado"];

const FORMS = {
  Individuais: {
    Padrão: <StandardSingleForm />,
    Combo: <ComboSingleForm />,
    Personalizado: <TemplatePosters mode="single" />
  },
  Planilhas: {
    Padrão: <StandardSheetUpload />,
    Combo: <ComboSheetUpload />,
    Personalizado: <TemplatePosters mode="sheet" />
  }
};

function Home() {
  const [processType, setProcessType] = useState("Individuais");
  const [modelType, setModelType] = useState("Padrão");

  const isAssistant = processType === "Assistente";

  return (
    <>
      <div className="overflow-hidden">
        <HeaderComponent title={"Criação de cartazes"} />
        <div className="container mx-auto my-5">
          <div className="flex justify-center mb-6">
            <Tabs.Root value={processType} onValueChange={setProcessType} className="w-full max-w-md">
              <Tabs.List className="flex justify-center gap-2 border-b-2 border-border text-muted-foreground">
                <Tabs.Trigger value="Individuais" className={TRIGGER_CLASS}>
                  Individuais
                </Tabs.Trigger>
                <Tabs.Trigger value="Planilhas" className={TRIGGER_CLASS}>
                  Planilhas
                </Tabs.Trigger>
                <Tabs.Trigger value="Assistente" className={TRIGGER_CLASS}>
                  Assistente
                </Tabs.Trigger>
              </Tabs.List>
            </Tabs.Root>
          </div>

          <div className="form-container mx-auto max-w-lg rounded-lg border border-border bg-card p-6 text-card-foreground shadow-md">
            {isAssistant ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key="Assistente"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={TRANSITION}
                >
                  <SheetAssistant />
                </motion.div>
              </AnimatePresence>
            ) : (
              <Tabs.Root value={modelType} onValueChange={setModelType} className="w-full">
                <Tabs.List className="mb-6 flex flex-wrap justify-center gap-2 border-b-2 border-border text-muted-foreground">
                  {MODEL_TYPES.map((model) => (
                    <Tabs.Trigger key={model} value={model} className={MODEL_TRIGGER_CLASS}>
                      {model}
                    </Tabs.Trigger>
                  ))}
                </Tabs.List>

                {MODEL_TYPES.map((model) => (
                  <Tabs.Content key={model} value={model}>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`${processType}-${model}`}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={TRANSITION}
                      >
                        {FORMS[processType][model]}
                      </motion.div>
                    </AnimatePresence>
                  </Tabs.Content>
                ))}
              </Tabs.Root>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default Home;
