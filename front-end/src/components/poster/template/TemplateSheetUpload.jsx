import { useEffect, useId, useMemo } from "react";
import { useForm } from "react-hook-form";

import { templateService } from "../../../services/templateService";
import { templateSheetLayout, withSheetLines } from "../../../services/sheetParser";
import useSheetReader from "../../../hooks/useSheetReader";
import usePosterGeneration from "../../../hooks/usePosterGeneration";

import Input from "../../ui/Input";
import { errorIdFor } from "../../ui/fieldIds";
import ErrorText from "../../ui/ErrorText";
import LockedFields from "../../ui/LockedFields";
import DownloadResult from "../DownloadResult";
import SheetPreview from "../SheetPreview";
import { sheetSubmitLabel } from "../sheetPreviewText";
import SubmitPosterButton from "../SubmitPosterButton";
import TemplateSheetHelp from "./TemplateSheetHelp";
import { templateShape } from "./templateShape";

// Na prévia, só os campos obrigatórios: o que muda de um cartaz para outro.
const previewColumns = (template) =>
  template.fields
    .filter((field) => field.required)
    .map((field) => ({ key: field.name, label: field.label, numeric: field.type === "price" }));

function TemplateSheetUpload({ template }) {
  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm();
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();
  // Os formulários de todas as abas ficam montados juntos: cada um tem ids próprios.
  const fileId = `${useId()}-file`;

  const layout = useMemo(() => templateSheetLayout(template), [template]);
  const columns = useMemo(() => previewColumns(template), [template]);

  const fileWatch = watch("file");
  const { dataArray, lines, loading: dataLoading, error } = useSheetReader(fileWatch, layout);

  useEffect(() => {
    clearResult();
  }, [fileWatch, clearResult]);

  const onSubmit = () => generate(
    () => templateService.generate(template.id, dataArray),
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
          <div className="mb-4 flex justify-center">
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

          <SheetPreview lines={lines} columns={columns} loading={dataLoading} />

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

      <TemplateSheetHelp template={template} layout={layout} />

      <DownloadResult downloadUrl={downloadUrl} message={successMessage} onReset={handleReset} />
    </div>
  );
}

TemplateSheetUpload.propTypes = {
  template: templateShape.isRequired
};

export default TemplateSheetUpload;
