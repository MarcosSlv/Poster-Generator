import { useEffect, useId } from "react";
import { useForm } from "react-hook-form";

import { posterService } from "../../../services/posterService";
import { withSheetLines } from "../../../services/sheetParser";
import useSheetReader from "../../../hooks/useSheetReader";
import usePosterGeneration from "../../../hooks/usePosterGeneration";

import Input from "../../ui/Input";
import { errorIdFor } from "../../ui/fieldIds";
import ErrorText from "../../ui/ErrorText";
import LockedFields from "../../ui/LockedFields";
import DownloadResult from "../DownloadResult";
import SheetHelp from "../SheetHelp";
import SheetPreview from "../SheetPreview";
import { sheetSubmitLabel } from "../sheetPreviewText";
import SubmitPosterButton from "../SubmitPosterButton";

const IMAGE_PATH = "/assets/images/tabela-modelo-cartaz-combo.png";
const MODEL_PATH = "/assets/sheets/modelo-cartaz-combo.xlsx";

const PREVIEW_COLUMNS = [
  { key: "produto", label: "Produto" },
  { key: "comboQtd", label: "Qtd.", numeric: true },
  { key: "comboVlr", label: "Preço de cada", numeric: true },
  { key: "medida", label: "Medida" }
];

function ComboSheetUpload() {
  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm();
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();
  // Os formulários de todas as abas ficam montados juntos: cada um tem ids próprios.
  const fileId = `${useId()}-file`;

  const fileWatch = watch("file");
  const { dataArray, lines, loading: dataLoading, error } = useSheetReader(fileWatch, "combo");

  useEffect(() => {
    clearResult();
  }, [fileWatch, clearResult]);

  const onSubmit = () => generate(
    () => posterService.generateComboPoster({ sheet: dataArray }),
    (message) => withSheetLines(message, lines)
  );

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

          <div className="mt-6">
            <ErrorText alert className="mb-2">{submitError}</ErrorText>

            <SubmitPosterButton
              isSubmiting={isSubmiting}
              disabled={!!error || dataLoading || !!downloadUrl}
              label={sheetSubmitLabel(dataArray)}
            />
          </div>
        </LockedFields>
      </form>

      <SheetHelp imagePath={IMAGE_PATH} fileDownloadPath={MODEL_PATH} />

      <DownloadResult downloadUrl={downloadUrl} message={successMessage} onReset={handleReset} />
    </div>
  );
}

export default ComboSheetUpload;
