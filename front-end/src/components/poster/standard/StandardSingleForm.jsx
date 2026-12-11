import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";

import { posterService } from "../../../services/posterService";
import { formatPrice, priceRules } from "../../../services/price";
import usePosterGeneration from "../../../hooks/usePosterGeneration";
import { useFormDraft } from "../../../hooks/useSessionState";

import Input from "../../ui/Input";
import { errorIdFor, hintIdFor } from "../../ui/fieldIds";
import PriceHint from "../../ui/PriceHint";
import ErrorText from "../../ui/ErrorText";
import LockedFields from "../../ui/LockedFields";
import SwitchPosterSize from "../../ui/SwitchPosterSize";
import DownloadResult from "../DownloadResult";
import SubmitPosterButton from "../SubmitPosterButton";

function StandardSingleForm() {
  const { register, handleSubmit, formState: { errors }, watch, reset, setValue } = useForm();
  // Recarregar a página não perde o que já foi digitado.
  useFormDraft("cartazes:rascunho:padrao", { watch, reset });
  const [posterSize, setPosterSize] = useState("cartaz-grande");
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();
  // Os formulários de todas as abas ficam montados juntos: cada um tem ids próprios.
  const uid = useId();
  const idFor = (name) => `${uid}-${name}`;

  const formValues = watch();

  useEffect(() => {
    clearResult();
  }, [formValues.produto, formValues.preco, formValues.medida, formValues.limite, posterSize, clearResult]);

  const onSubmit = (data) => {
    const payload = { tamanho: posterSize, sheet: [{ ...data, preco: formatPrice(data.preco) }] };

    return generate(() => posterSize === "cartaz-grande"
      ? posterService.generateBigPoster(payload)
      : posterService.generateSmallPoster(payload));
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
              <label htmlFor={idFor("preco")} className="block mb-1 text-center">Preço</label>
              <Input
                id={idFor("preco")}
                invalid={!!errors.preco}
                type="text"
                inputMode="decimal"
                name="preco"
                placeholder="9,99"
                register={register}
                validation={priceRules('O preço é obrigatório')}
                hintId={hintIdFor(idFor("preco"))}
                className="w-full text-center rounded-md"
              />
              <ErrorText className="mt-1" id={errorIdFor(idFor("preco"))}>{errors.preco?.message}</ErrorText>
              {!errors.preco && (
                <PriceHint
                  id={hintIdFor(idFor("preco"))}
                  value={formValues.preco}
                  onUseSuggestion={(price) => setValue("preco", price, { shouldValidate: true })}
                  className="text-center"
                />
              )}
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
              <label htmlFor={idFor("limite")} className="block mb-1 text-center">Limite</label>
              <Input
                id={idFor("limite")}
                type="text"
                name="limite"
                placeholder="02 UN."
                register={register}
                className="w-full text-center rounded-md"
              />
              <ErrorText>{errors.limite?.message}</ErrorText>
            </div>
          </div>

          <SwitchPosterSize handleSizeChange={setPosterSize} errors={errors} />

          <ErrorText alert className="mb-2">{submitError}</ErrorText>

          <SubmitPosterButton isSubmiting={isSubmiting} disabled={!!downloadUrl} />
        </LockedFields>
      </form>

      <DownloadResult downloadUrl={downloadUrl} message={successMessage} onReset={handleReset} />
    </div>
  );
}

export default StandardSingleForm;
