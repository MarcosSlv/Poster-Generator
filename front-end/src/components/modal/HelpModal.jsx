import PropTypes from "prop-types";
import { MdDownload } from "react-icons/md";

import FormButton from "../ui/Button";
import { BASE_CLASS, VARIANT_CLASS } from "../ui/buttonClasses";
import ModalOverlay from "../ui/ModalOverlay";

function HelpModal({ fileDownloadPath, imagePath, onClose }) {
  return (
    <ModalOverlay
      title="Como montar a planilha"
      onClose={onClose}
      footer={<FormButton type="button" className="px-4 py-2" onClick={onClose} text={"Ok, entendi."} />}
    >
      <p>Use uma planilha do Excel (.xlsx ou .xls) com estas colunas na primeira linha:</p>
      <div className="overflow-auto mt-4">
        <img className="w-full" src={imagePath} alt="Modelo de tabela" />
      </div>
      <div className="flex flex-wrap items-center gap-3 pt-4">
        <p>Para começar com as colunas certas:</p>
        <a
          href={fileDownloadPath}
          download={fileDownloadPath.split('/').pop()}
          className={`${BASE_CLASS} ${VARIANT_CLASS.secondary}`}
        >
          <MdDownload aria-hidden="true" className="mr-2 text-xl" />
          Baixar modelo
        </a>
      </div>
    </ModalOverlay>
  );
}

HelpModal.propTypes = {
  fileDownloadPath: PropTypes.string.isRequired,
  imagePath: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired
};

export default HelpModal;
