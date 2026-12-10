// Tipos mínimos do @foliojs-fork/fontkit (o pacote não traz tipos próprios).
declare module "@foliojs-fork/fontkit" {
  export interface Font {
    unitsPerEm: number;
    ascent: number;
    descent: number;
    layout(text: string): { advanceWidth: number };
  }

  export function create(buffer: Buffer): Font;
}
