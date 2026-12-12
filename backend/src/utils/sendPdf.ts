import { Response } from "express";

// O PDF volta direto na resposta: nada é gravado em disco e não há link que expira.
export const sendPdf = (res: Response, pdf: Buffer) => {
  res.status(200)
    .set({
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="cartazes.pdf"',
      "Content-Length": String(pdf.length),
      "Cache-Control": "no-store"
    })
    .send(pdf);
};
