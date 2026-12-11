export const posterCount = (count) => (count === 1 ? "1 cartaz" : `${count} cartazes`);

// Texto do botão de envio de uma planilha: diz quantos cartazes vão sair.
export const sheetSubmitLabel = (rows) => (rows.length > 0 ? `Criar ${posterCount(rows.length)}` : "Criar Cartazes");
