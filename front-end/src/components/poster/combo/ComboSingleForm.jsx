import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";

import { posterService } from "../../../services/posterService";
import { comboUnitPrice } from "../../../services/price";
import usePosterGeneration from "../../../hooks/usePosterGeneration";
import { useFormDraft } from "../../../hooks/useSessionState";

import Input from "../../ui/Input";
import { errorIdFor } from "../../ui/fieldIds";
import ErrorText from "../../ui/ErrorText";
import LockedFields from "../../ui/LockedFields";
import DownloadResult from "../DownloadResult";
import SubmitPosterButton from "../SubmitPosterButton";

function ComboSingleForm() {
  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm();
  // Recarregar a página não perde o que já foi digitado.
  useFormDraft("cartazes:rascunho:10zao", { watch, reset });
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();
  // Os formulários de todas as abas ficam montados juntos: cada um tem ids próprios.
  const uid = useId();
  const idFor = (name) => `${uid}-${name}`;

  const formValues = watch();

  useEffect(() => {
    clearResult();
  }, [formValues.produto, formValues.medida, formValues.comboQtd, clearResult]);

  // Não é digitado: R$ 10,00 dividido pela quantidade.
  const unitPrice = comboUnitPrice(formValues.comboQtd);

  const onSubmit = (data) => {
    const payload = {
      sheet: [{
        ...data,
        comboQtd: String(data.comboQtd).padStart(2, '0'),
        comboVlr: comboUnitPrice(data.comboQtd)
      }]
    };

    return generate(() => posterService.generateComboPoster(payload));
  };

  const handleReset = () => {
    clearResult();
    reset();
  };

  return (
    <div className="space-y-4 text-card-foreground">
      <form onSubmit={handleSubmit(onSubmit)}>
        <LockedFields locked={isSubmiting}>
          <div className="flex flex-col items-center">
            <label htmlFor={idFor("produto")} className="block mb-2 text-center">Produto</label>
            <Input
              id={idFor("produto")}
              invalid={!!errors.produto}
              type="text"
              name="produto"
              placeholder="Descrição do Produto"
              register={register}
              validation={{ required: 'A descrição é obrigatória' }}
              className="w-full text-center"
            />
            <ErrorText id={errorIdFor(idFor("produto"))}>{errors.produto?.message}</ErrorText>
          </div>

          {/* Cada coluna ocupa três linhas da grade (rótulo, campo, mensagem): os campos ficam
              alinhados mesmo quando um rótulo quebra em duas linhas. */}
          <div className="mt-4 grid grid-cols-3 gap-x-3">
            <div className="row-span-3 grid min-w-0 grid-rows-subgrid justify-items-center [&>label]:self-end">
              <label htmlFor={idFor("comboQtd")} className="block mb-1 text-center">Quantidade</label>
              <Input
                id={idFor("comboQtd")}
                invalid={!!errors.comboQtd}
                type="text"
                inputMode="numeric"
                name="comboQtd"
                placeholder="03"
                register={register}
                validation={{
                  required: 'A quantidade é obrigatória',
                  pattern: {
                    value: /^\d+$/,
                    message: 'Informe apenas números'
                  },
                  validate: (value) => Number(value) > 0 || 'A quantidade deve ser maior que 0'
                }}
                className="w-full text-center rounded-md"
              />
              <ErrorText className="mt-1" id={errorIdFor(idFor("comboQtd"))}>{errors.comboQtd?.message}</ErrorText>
            </div>

            <div className="row-span-3 grid min-w-0 grid-rows-subgrid justify-items-center [&>label]:self-end">
              <label htmlFor={idFor("medida")} className="block mb-1 text-center">Medida</label>
              <select
                id={idFor("medida")}
                {...register("medida", { required: 'A medida é obrigatória' })}
                className="w-full rounded-md border border-field bg-input p-2 text-foreground outline-none transition hover:border-foreground focus:border-ring focus:ring-1 focus:ring-ring"
              >
                <option value="UN">UN</option>
                <option value="KG">KG</option>
              </select>
              <ErrorText className="mt-1">{errors.medida?.message}</ErrorText>
            </div>

            <div className="row-span-3 grid min-w-0 grid-rows-subgrid justify-items-center [&>label]:self-end">
              <label htmlFor={idFor("comboVlr")} className="block mb-1 text-center">Preço de cada</label>
              <output
                id={idFor("comboVlr")}
                htmlFor={idFor("comboQtd")}
                aria-describedby={`${idFor("comboVlr")}-conta`}
                className="w-full rounded-md border border-dashed border-border px-2 py-2 text-center tabular-nums"
              >
                {unitPrice ? <span className="whitespace-nowrap">R$ {unitPrice}</span> : <span className="text-muted-foreground">—</span>}
              </output>
              <p id={`${idFor("comboVlr")}-conta`} className="mt-1 text-center text-xs text-muted-foreground">
                R$ 10,00 ÷ quantidade
              </p>
            </div>
          </div>

          <div className="mt-6">
            <ErrorText alert className="mb-2">{submitError}</ErrorText>

            <SubmitPosterButton isSubmiting={isSubmiting} disabled={!!downloadUrl} />
          </div>
        </LockedFields>
      </form>

      <DownloadResult downloadUrl={downloadUrl} message={successMessage} onReset={handleReset} />
    </div>
  );
}

export default ComboSingleForm;
