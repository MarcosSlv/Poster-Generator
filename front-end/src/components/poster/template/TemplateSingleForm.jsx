import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { templateService } from "../../../services/templateService";
import usePosterGeneration from "../../../hooks/usePosterGeneration";

import Input from "../../ui/Input";
import ErrorText from "../../ui/ErrorText";
import DownloadResult from "../DownloadResult";
import SubmitPosterButton from "../SubmitPosterButton";
import { MEASURES, PRICE_PATTERN, defaultValues, isFullWidth } from "./templateFields";
import { templateShape } from "./templateShape";

const CONTROL_CLASS = "w-full rounded-lg border border-border bg-input px-4 py-2 text-foreground outline-none transition placeholder:text-muted-foreground hover:border-secondary focus:border-ring focus:ring-1 focus:ring-ring";

const validationFor = (field) => {
  const rules = field.required ? { required: "Campo obrigatório" } : {};

  if (field.type === "price") {
    rules.pattern = { value: PRICE_PATTERN, message: "Use o formato 2,50 ou 2.50" };
  }

  return rules;
};

function TemplateSingleForm({ template }) {
  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm({
    defaultValues: defaultValues(template)
  });
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();

  useEffect(() => {
    const subscription = watch(() => clearResult());
    return () => subscription.unsubscribe();
  }, [watch, clearResult]);

  const onSubmit = (data) => generate(() => templateService.generate(template.id, [data]));

  const handleReset = () => {
    clearResult();
    reset(defaultValues(template));
  };

  const renderControl = (field) => {
    if (field.type === "measure") {
      return (
        <select id={field.name} {...register(field.name, validationFor(field))} className={CONTROL_CLASS}>
          {MEASURES.map((measure) => <option key={measure} value={measure}>{measure}</option>)}
        </select>
      );
    }

    if (field.multiline) {
      return (
        <textarea
          id={field.name}
          rows={3}
          placeholder={field.placeholder}
          {...register(field.name, validationFor(field))}
          className={`${CONTROL_CLASS} resize-y text-center`}
        />
      );
    }

    return (
      <Input
        type="text"
        name={field.name}
        placeholder={field.placeholder}
        register={register}
        validation={validationFor(field)}
        className="w-full text-center"
      />
    );
  };

  return (
    <div className="space-y-4 text-card-foreground">
      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-2 gap-4">
          {template.fields.map((field) => (
            <div key={field.name} className={`flex flex-col items-center ${isFullWidth(field) ? "col-span-2" : ""}`}>
              <label htmlFor={field.name} className="mb-1 block text-center">
                {field.label}
                {!field.required && <span className="text-sm text-muted-foreground"> (opcional)</span>}
              </label>
              {renderControl(field)}
              {field.multiline && (
                <p className="mt-1 text-center text-xs text-muted-foreground">
                  Enter quebra a linha no cartaz. Sem quebras, o sistema ajusta sozinho.
                </p>
              )}
              <ErrorText className="mt-1">{errors[field.name]?.message}</ErrorText>
            </div>
          ))}
        </div>

        <div className="mt-6">
          <ErrorText alert className="mb-2">{submitError}</ErrorText>

          <SubmitPosterButton isSubmiting={isSubmiting} disabled={!!downloadUrl} />
        </div>
      </form>

      <DownloadResult downloadUrl={downloadUrl} message={successMessage} onReset={handleReset} />
    </div>
  );
}

TemplateSingleForm.propTypes = {
  template: templateShape.isRequired
};

export default TemplateSingleForm;
