import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";

import { templateService } from "../../../services/templateService";
import { templateSheetLayout } from "../../../services/sheetParser";
import useSheetReader from "../../../hooks/useSheetReader";
import usePosterGeneration from "../../../hooks/usePosterGeneration";

import Input from "../../ui/Input";
import ErrorText from "../../ui/ErrorText";
import DownloadResult from "../DownloadResult";
import SubmitPosterButton from "../SubmitPosterButton";
import TemplateSheetHelp from "./TemplateSheetHelp";
import { templateShape } from "./templateShape";

function TemplateSheetUpload({ template }) {
  const { register, handleSubmit, formState: { errors }, watch, reset } = useForm();
  const { downloadUrl, successMessage, submitError, isSubmiting, generate, clearResult } = usePosterGeneration();

  const layout = useMemo(() => templateSheetLayout(template), [template]);

  const fileWatch = watch("file");
  const { dataArray, loading: dataLoading, error } = useSheetReader(fileWatch, layout);

  useEffect(() => {
    clearResult();
  }, [fileWatch, clearResult]);

  const onSubmit = () =>
    generate(() => templateService.generate(template.id, dataArray));

  const handleReset = () => {
    clearResult();
    reset();
  };

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)}>
        <label htmlFor="file" className="mb-2 block text-center text-card-foreground">Selecione o Arquivo</label>
        <div className="mb-4 flex justify-center">
          <Input
            id="file"
            type="file"
            name="file"
            placeholder="Selecione o arquivo"
            accept=".xlsx, .xls"
            register={register}
            validation={{ required: 'O arquivo é obrigatório' }}
            className="w-64"
          />
        </div>
        <ErrorText>{errors.file?.message}</ErrorText>
        <ErrorText>{error}</ErrorText>

        <ErrorText alert className="mb-2">{submitError}</ErrorText>

        <SubmitPosterButton
          isSubmiting={isSubmiting}
          disabled={!!error || dataLoading || !!downloadUrl}
        />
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
