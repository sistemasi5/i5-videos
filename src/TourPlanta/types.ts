/** Ponto em pixels da imagem ORIGINAL da planta (canto superior esquerdo = 0,0). */
export type Ponto = { x: number; y: number };

export type CenaTour = {
  /** Nome do cômodo que aparece na etiqueta (ex.: "Cozinha"). */
  nome: string;
  /** Arquivo em public/ (vídeo .mp4 ou imagem .jpg/.png). */
  src: string;
  tipo: "video" | "imagem";
  duracao: number; // segundos
  /** Trecho da rota que esta cena percorre (índices de `rota`). */
  rotaDe: number;
  rotaAte: number;
};

export type TourPlantaProps = {
  plantaSrc: string;
  plantaLargura: number; // px da imagem original
  plantaAltura: number;
  rota: Ponto[];
  abertura: { linhaTopo: string; destaque: string; local: string };
  cenas: CenaTour[];
  final: { linhaTopo: string; destaque: string };
  aviso: string; // ex.: "Imagens ilustrativas"
  corRota: string;
  tempos: { abertura: number; rota: number; mergulho: number; final: number };
  mostrarGuias: boolean;
};
