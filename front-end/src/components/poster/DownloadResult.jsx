import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { AnimatePresence, motion } from "framer-motion";
import { MdCheckCircle, MdDownload, MdVisibility } from "react-icons/md";

import Button from "../ui/Button";
import { BASE_CLASS, VARIANT_CLASS } from "../ui/buttonClasses";
import PosterPreview from "./PosterPreview";

function DownloadResult({ downloadUrl, message, onReset, resetLabel = "Criar outro cartaz" }) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const messageRef = useRef(null);

  // Cartaz pronto: leva a tela e o foco até o resultado, que pode ter aparecido
  // abaixo da dobra (e o botão que tinha o foco ficou desabilitado).
  useEffect(() => {
    if (!downloadUrl || !messageRef.current) {
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    messageRef.current.focus({ preventScroll: true });
    messageRef.current.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
  }, [downloadUrl]);

  return (
    <>
      <AnimatePresence mode="wait">
        {downloadUrl && (
          <motion.div
            key="download-section"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <p
              ref={messageRef}
              tabIndex={-1}
              className="mt-4 flex items-center justify-center gap-1.5 font-semibold text-success outline-none"
            >
              <MdCheckCircle aria-hidden="true" className="shrink-0 text-xl" />
              {message}
            </p>
            <p className="mt-1 text-center text-sm text-muted-foreground">O PDF fica disponível por 1 hora.</p>

            <div className="mx-auto mt-4 grid w-full max-w-sm grid-cols-2 gap-3">
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => setIsPreviewOpen(true)}
                text={
                  <>
                    <MdVisibility className="mr-2 text-xl" />
                    Prévia
                  </>
                }
              />
              <a
                href={downloadUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Baixar cartazes em PDF"
                className={`${BASE_CLASS} ${VARIANT_CLASS.primary} w-full`}
              >
                <MdDownload aria-hidden="true" className="mr-2 text-xl" />
                Baixar
              </a>
            </div>

            <div className="mt-3 flex justify-center">
              <Button variant="secondary" onClick={onReset} text={resetLabel} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isPreviewOpen && downloadUrl && (
          <PosterPreview
            key="poster-preview"
            url={downloadUrl}
            onClose={() => setIsPreviewOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}

DownloadResult.propTypes = {
  downloadUrl: PropTypes.string,
  message: PropTypes.string,
  onReset: PropTypes.func.isRequired,
  resetLabel: PropTypes.string
};

export default DownloadResult;
