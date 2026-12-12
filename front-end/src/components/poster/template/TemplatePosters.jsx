import PropTypes from "prop-types";

import TemplateSheetUpload from "./TemplateSheetUpload";
import TemplateSingleForm from "./TemplateSingleForm";
import { templateShape } from "./templateShape";

// Aba de um modelo do servidor: a descrição e o formulário individual ou o upload
// de planilha dele. O nome já está na aba.
function TemplatePosters({ template, mode }) {
  const Content = mode === "sheet" ? TemplateSheetUpload : TemplateSingleForm;

  return (
    <div className="space-y-5">
      <p className="text-center text-sm text-muted-foreground">{template.description}</p>
      <Content template={template} />
    </div>
  );
}

TemplatePosters.propTypes = {
  template: templateShape.isRequired,
  mode: PropTypes.oneOf(["single", "sheet"]).isRequired
};

export default TemplatePosters;
