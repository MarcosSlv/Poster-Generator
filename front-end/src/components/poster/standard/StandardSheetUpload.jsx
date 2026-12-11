import { useEffect, useId, useState } from "react";
import { useForm } from "react-hook-form";

import { posterService } from "../../../services/posterService";
import { withSheetLines } from "../../../services/sheetParser";
import useSheetReader from "../../../hooks/useSheetReader";
import usePosterGeneration from "../../../hooks/usePosterGeneration";

import Input from "../../ui/Input";
import { errorIdFor } from "../../ui/fieldIds";
import ErrorText from "../../ui/ErrorText";
import LockedFields from "../../ui/LockedFields";
import SwitchPosterSize from "../../ui/SwitchPosterSize";
import DownloadResult from "../DownloadResult";
import SheetHelp from "../SheetHelp";
import SheetPreview from "../SheetPreview";
import { sheetSubmitLabel } from "../sheetPreviewText";
import SubmitPosterButton from "../SubmitPosterButton";

const IMAGE_PATH = "/assets/images/tabela-modelo-cartaz-comum.png";
const MODEL_PATH = "/assets/sheets/modelo-cartaz-comum.xlsx";

const PREVIEW_COLUMNS = [
  { key: "produto", label: "Produto" },
  { key: "preco", label: "Preço", numeric: true },
  { key: "medida", label: "Medida" },
  { key: "limite", label: "Limite" }
];

function StandardSheetUpload() {
  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm();
  const [posterSize, setPosterSize] = useState("cartaz-grande");
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();
  // Os formulários de todas as abas ficam montados juntos: cada um tem ids próprios.
  const fileId = `${useId()}-file`;

  const fileWatch = watch("file");
  const { dataArray, lines, loading: dataLoading, error } = useSheetReader(fileWatch, "standard");

  useEffect(() => {
    clearResult();
  }, [fileWatch, posterSize, clearResult]);

  const onSubmit = () => {
    const payload = { tamanho: posterSize, sheet: dataArray };

    return generate(
      () => (posterSize === "cartaz-grande"
        ? posterService.generateBigPoster(payload)
        : posterService.generateSmallPoster(payload)),
      (message) => withSheetLines(message, lines)
    );
  };

  const handleReset = () => {
    clearResult();
    reset();
  };

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)}>
        <LockedFields locked={isSubmiting}>
          <label htmlFor={fileId} className="mb-2 block text-center text-card-foreground">Selecione o Arquivo</label>
          <div className="flex justify-center mb-4">
            <Input
              id={fileId}
              type="file"
              name="file"
              placeholder="Selecione o arquivo"
              accept=".xlsx, .xls"
              register={register}
              validation={{ required: 'O arquivo é obrigatório' }}
              invalid={!!(errors.file || error)}
              className="w-64"
            />
          </div>
          <ErrorText id={errorIdFor(fileId)}>{errors.file?.message || error}</ErrorText>

          <SheetPreview lines={lines} columns={PREVIEW_COLUMNS} loading={dataLoading} />

          <SwitchPosterSize handleSizeChange={setPosterSize} errors={errors} />

          <ErrorText alert className="mb-2">{submitError}</ErrorText>

          <SubmitPosterButton
            isSubmiting={isSubmiting}
            disabled={!!error || dataLoading || !!downloadUrl}
            label={sheetSubmitLabel(dataArray)}
          />
        </LockedFields>
      </form>

      <SheetHelp imagePath={IMAGE_PATH} fileDownloadPath={MODEL_PATH} />

      <DownloadResult downloadUrl={downloadUrl} message={successMessage} onReset={handleReset} />
    </div>
  );
}

export default StandardSheetUpload;
