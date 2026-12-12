import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";

import { templateService } from "../../../services/templateService";
import usePosterGeneration from "../../../hooks/usePosterGeneration";
import { useFormDraft } from "../../../hooks/useSessionState";

import Input from "../../ui/Input";
import { errorIdFor, hintIdFor } from "../../ui/fieldIds";
import PriceHint from "../../ui/PriceHint";
import ErrorText from "../../ui/ErrorText";
import LockedFields from "../../ui/LockedFields";
import DownloadResult from "../DownloadResult";
import SubmitPosterButton from "../SubmitPosterButton";
import { MEASURES, comparisonProblem, defaultValues, discountPercent, fieldColumns, preparedTemplateRow, validationFor } from "./templateFields";
import { templateShape } from "./templateShape";

const CONTROL_CLASS = "w-full rounded-lg border border-field bg-input px-4 py-2 text-foreground outline-none transition placeholder:text-muted-foreground hover:border-foreground focus:border-ring focus:ring-1 focus:ring-ring";

function TemplateSingleForm({ template }) {
  const { register, handleSubmit, formState: { errors, touchedFields }, watch, reset, setValue } = useForm({
    defaultValues: defaultValues(template)
  });
  // Recarregar a página não perde o que já foi digitado.
  useFormDraft(`cartazes:rascunho:${template.id}`, { watch, reset });
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();
  // Os formulários de todas as abas ficam montados juntos: cada um tem ids próprios.
  const uid = useId();
  const idFor = (name) => `${uid}-${name}`;

  const values = watch();
  const discount = discountPercent(template.fields, values);
  const columns = fieldColumns(template.fields);

  useEffect(() => {
    const subscription = watch(() => clearResult());
    return () => subscription.unsubscribe();
  }, [watch, clearResult]);

  const onSubmit = (data) => generate(() => templateService.generate(template.id, [preparedTemplateRow(template.fields, data)]));

  const handleReset = () => {
    clearResult();
    reset(defaultValues(template));
  };

  // Erro do campo: o do envio, ou, já na digitação, a comparação entre os preços
  // (depois que o campo foi preenchido uma vez, para não piscar enquanto digita).
  const errorFor = (field) =>
    errors[field.name]?.message
    ?? (touchedFields[field.name] ? comparisonProblem(field, values, template.fields) : null);

  const renderControl = (field, error) => {
    const rules = validationFor(field, template.fields);
    const describedBy = {
      "aria-invalid": error ? true : undefined,
      "aria-describedby": error ? errorIdFor(idFor(field.name)) : undefined
    };

    if (field.type === "measure") {
      return (
        <select id={idFor(field.name)} {...describedBy} {...register(field.name, rules)} className={CONTROL_CLASS}>
          {MEASURES.map((measure) => <option key={measure} value={measure}>{measure}</option>)}
        </select>
      );
    }

    if (field.multiline) {
      return (
        <textarea
          id={idFor(field.name)}
          {...describedBy}
          rows={3}
          placeholder={field.placeholder}
          {...register(field.name, rules)}
          className={`${CONTROL_CLASS} resize-y text-center`}
        />
      );
    }

    return (
      <Input
        id={idFor(field.name)}
        type="text"
        inputMode={field.type === "price" ? "decimal" : undefined}
        name={field.name}
        placeholder={field.placeholder}
        register={register}
        validation={rules}
        invalid={!!error}
        hintId={field.type === "price" ? hintIdFor(idFor(field.name)) : undefined}
        className="w-full text-center"
      />
    );
  };

  return (
    <div className="space-y-4 text-card-foreground">
      <form onSubmit={handleSubmit(onSubmit)}>
        <LockedFields locked={isSubmiting}>
          {/* Cada campo ocupa três linhas da grade (rótulo, campo, mensagens): numa
              linha de campos curtos, eles ficam alinhados mesmo quando um rótulo quebra. */}
          <div className="grid grid-cols-6 gap-x-3">
            {template.fields.map((field) => {
              const error = errorFor(field);

              return (
                <div
                  key={field.name}
                  className={`${columns[field.name]} row-span-3 grid min-w-0 grid-rows-subgrid justify-items-center [&>label]:self-end`}
                >
                  <label htmlFor={idFor(field.name)} className="mb-1 block text-center">
                    {field.label}
                    {!field.required && <span className="text-sm text-muted-foreground"> (opcional)</span>}
                  </label>
                  {renderControl(field, error)}
                  <div className="w-full pb-4">
                    {field.multiline && (
                      <p className="mt-1 text-center text-xs text-muted-foreground">
                        Enter quebra a linha no cartaz. Sem quebras, o sistema ajusta sozinho.
                      </p>
                    )}
                    <ErrorText id={errorIdFor(idFor(field.name))} className="mt-1">{error}</ErrorText>
                    {field.type === "price" && !error && (
                      <PriceHint
                        id={hintIdFor(idFor(field.name))}
                        value={values[field.name]}
                        onUseSuggestion={(price) => setValue(field.name, price, { shouldValidate: true, shouldTouch: true })}
                        className="text-center"
                      />
                    )}
                    {field.greaterThan && !error && discount !== null && (
                      <p className="mt-1 text-center text-sm text-muted-foreground">Desconto de {discount}%</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-2">
            <ErrorText alert className="mb-2">{submitError}</ErrorText>

            <SubmitPosterButton isSubmiting={isSubmiting} disabled={!!downloadUrl} />
          </div>
        </LockedFields>
      </form>

      <DownloadResult downloadUrl={downloadUrl} message={successMessage} onReset={handleReset} />
    </div>
  );
}

TemplateSingleForm.propTypes = {
  template: templateShape.isRequired
};

export default TemplateSingleForm;
