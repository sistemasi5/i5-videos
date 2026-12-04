import { loadFont as loadPoppins } from "@remotion/google-fonts/Poppins";
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { acumulado, amostraDoPonto, caminhoSvg, cortarAte, suavizar } from "./rota";
import type { CenaTour, Ponto, TourPlantaProps } from "./types";

export const LARGURA = 1080;
export const ALTURA = 1920;
export const FPS = 30;
export const SAFE = { topo: 140, base: 420, direita: 140 };

const fonte = loadPoppins("normal", { weights: ["400", "600", "800"] }).fontFamily;
const LARANJA = "#F96830";
const TRANSICAO = 8; // quadros de fusão entre cenas

export const tourPlantaDefaults: TourPlantaProps = {
  plantaSrc: "videos/tour-planta-kings/planta.png",
  plantaLargura: 930,
  plantaAltura: 490,
  rota: [
    { x: 130, y: 284 },
    { x: 165, y: 284 },
    { x: 215, y: 284 },
    { x: 270, y: 290 },
    { x: 365, y: 290 },
    { x: 450, y: 277 },
    { x: 505, y: 265 },
    { x: 595, y: 265 },
    { x: 628, y: 265 },
    { x: 685, y: 260 },
    { x: 755, y: 250 },
    { x: 705, y: 185 },
    { x: 628, y: 180 },
    { x: 555, y: 195 },
  ],
  abertura: { linhaTopo: "da planta", destaque: "ao tour", local: "Winter Park, Flórida" },
  cenas: [
    { nome: "Entrada e cozinha", src: "videos/tour-planta-kings/s1.jpg", tipo: "imagem", duracao: 4, rotaDe: 0, rotaAte: 4 },
    { nome: "Jantar e sala", src: "videos/tour-planta-kings/s2.jpg", tipo: "imagem", duracao: 4, rotaDe: 4, rotaAte: 7 },
    { nome: "Lanai e piscina", src: "videos/tour-planta-kings/cena_s3.mp4", tipo: "video", duracao: 5, rotaDe: 7, rotaAte: 10 },
    { nome: "Suíte master", src: "videos/tour-planta-kings/s4.jpg", tipo: "imagem", duracao: 4, rotaDe: 10, rotaAte: 13 },
  ],
  final: { linhaTopo: "você moraria", destaque: "nessa casa?" },
  aviso: "Imagens ilustrativas",
  corRota: LARANJA,
  tempos: { abertura: 1.2, rota: 3, mergulho: 1.2, final: 2.5 },
  mostrarGuias: false,
};

export const duracaoTourPlanta = (p: TourPlantaProps) =>
  p.tempos.abertura + p.tempos.rota + p.tempos.mergulho + p.cenas.reduce((s, c) => s + c.duracao, 0) + p.tempos.final;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** A planta com a rota por cima, posicionada por escala e ponto de foco. */
const PlantaComRota: React.FC<{
  p: TourPlantaProps;
  curva: Ponto[];
  feita: Ponto[];
  ponta: Ponto | null;
  escala: number;
  foco: Ponto; // ponto da planta que fica em (cx, cy)
  cx: number;
  cy: number;
  espessura: number; // px na tela
}> = ({ p, curva, feita, ponta, escala, foco, cx, cy, espessura }) => {
  const tx = cx - foco.x * escala;
  const ty = cy - foco.y * escala;
  const e = espessura / escala;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: p.plantaLargura,
        height: p.plantaAltura,
        transformOrigin: "0 0",
        transform: `translate(${tx}px, ${ty}px) scale(${escala})`,
      }}
    >
      <Img src={staticFile(p.plantaSrc)} style={{ width: p.plantaLargura, height: p.plantaAltura, display: "block" }} />
      <svg width={p.plantaLargura} height={p.plantaAltura} style={{ position: "absolute", left: 0, top: 0 }}>
        {/* rota inteira bem fraca (o caminho que ainda vai ser feito) */}
        <path d={caminhoSvg(curva)} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={e} strokeDasharray={`${e * 1.5} ${e * 1.5}`} strokeLinecap="round" />
        <path d={caminhoSvg(feita)} fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={e * 1.8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={caminhoSvg(feita)} fill="none" stroke={p.corRota} strokeWidth={e} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={curva[0].x} cy={curva[0].y} r={e * 1.1} fill="#fff" stroke={p.corRota} strokeWidth={e * 0.5} />
        {ponta ? (
          <>
            <circle cx={ponta.x} cy={ponta.y} r={e * 2.4} fill={p.corRota} opacity={0.3} />
            <circle cx={ponta.x} cy={ponta.y} r={e * 1.3} fill={p.corRota} stroke="#fff" strokeWidth={e * 0.45} />
          </>
        ) : null}
      </svg>
    </div>
  );
};

const Titulo: React.FC<{ topo: string; destaque: string; sub?: string; opacidade: number; sobe: number; y: number }> = ({
  topo,
  destaque,
  sub,
  opacidade,
  sobe,
  y,
}) => (
  <div
    style={{
      position: "absolute",
      left: 60,
      right: SAFE.direita,
      top: y,
      opacity: opacidade,
      transform: `translateY(${sobe}px)`,
      fontFamily: fonte,
      color: "#fff",
      lineHeight: 1,
    }}
  >
    <div style={{ fontSize: 64, fontWeight: 600, textTransform: "lowercase" }}>{topo}</div>
    <div style={{ fontSize: 118, fontWeight: 800, color: LARANJA, textTransform: "uppercase", marginTop: 6 }}>{destaque}</div>
    {sub ? <div style={{ fontSize: 40, fontWeight: 400, marginTop: 22, opacity: 0.85 }}>{sub}</div> : null}
  </div>
);

const CenaVisual: React.FC<{ cena: CenaTour; dur: number; primeira: boolean }> = ({ cena, dur, primeira }) => {
  const frame = useCurrentFrame();
  // A primeira cena já começa inteira (quem se dissolve é o clarão do mergulho).
  const entra = primeira ? 1 : interpolate(frame, [0, TRANSICAO], [0, 1], clamp);
  if (cena.tipo === "video") {
    return (
      <AbsoluteFill style={{ opacity: entra }}>
        <OffthreadVideo src={staticFile(cena.src)} muted style={{ width: LARGURA, height: ALTURA, objectFit: "cover" }} />
      </AbsoluteFill>
    );
  }
  // Imagem parada: empurra a câmera devagar para dar vida.
  const zoom = interpolate(frame, [0, dur], [1, 1.12], clamp);
  return (
    <AbsoluteFill style={{ opacity: entra, overflow: "hidden" }}>
      <Img
        src={staticFile(cena.src)}
        style={{ width: LARGURA, height: ALTURA, objectFit: "cover", transform: `scale(${zoom})` }}
      />
    </AbsoluteFill>
  );
};

export const TourPlanta: React.FC<TourPlantaProps> = (p) => {
  const frame = useCurrentFrame();
  const curva = suavizar(p.rota);
  const acc = acumulado(curva);
  const total = acc[acc.length - 1];
  const distDoPonto = (i: number) => acc[Math.min(amostraDoPonto(i), acc.length - 1)];

  const fAb = Math.round(p.tempos.abertura * FPS);
  const fRota = Math.round(p.tempos.rota * FPS);
  const fMerg = Math.round(p.tempos.mergulho * FPS);
  const fIniCenas = fAb + fRota + fMerg;
  const durCenas = p.cenas.map((c) => Math.round(c.duracao * FPS));
  const iniCena = durCenas.map((_, i) => fIniCenas + durCenas.slice(0, i).reduce((s, d) => s + d, 0));
  const fIniFinal = fIniCenas + durCenas.reduce((s, d) => s + d, 0);

  const centro: Ponto = { x: p.plantaLargura / 2, y: p.plantaAltura / 2 };
  const s0 = 1000 / p.plantaLargura;
  // O mergulho entra na planta exatamente onde a primeira cena começa.
  const inicioRota = curva[Math.min(amostraDoPonto(p.cenas[0]?.rotaDe ?? 0), curva.length - 1)];

  // ---------- Parte 1: abertura + desenho da rota + mergulho ----------
  let blocoPlanta: React.ReactNode = null;
  if (frame < fIniCenas + TRANSICAO + 4) {
    const entrada = interpolate(frame, [0, fAb], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const progRota = interpolate(frame, [fAb, fAb + fRota], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    const merg = interpolate(frame, [fAb + fRota, fIniCenas], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
    // A abertura desenha a rota inteira; as cenas depois percorrem cada trecho.
    const { pts, ponta } = cortarAte(curva, acc, progRota * total);
    // Câmera: acompanha a ponta da linha com um leve zoom; no fim mergulha no início da rota.
    const segue: Ponto = {
      x: centro.x + (ponta.x - centro.x) * 0.45 * progRota,
      y: centro.y + (ponta.y - centro.y) * 0.45 * progRota,
    };
    const escRota = s0 * (0.94 + 0.06 * entrada) * (1 + 0.35 * Math.sin(Math.PI * progRota));
    const foco: Ponto = {
      x: segue.x + (inicioRota.x - segue.x) * merg,
      y: segue.y + (inicioRota.y - segue.y) * merg,
    };
    const escala = escRota * Math.pow(16, merg);
    const branco = interpolate(merg, [0.45, 1], [0, 0.92], clamp);
    const tituloSai = interpolate(frame, [fAb + fRota - 10, fAb + fRota + 6], [1, 0], clamp);
    // O clarão branco do mergulho se dissolve por cima da primeira cena.
    // Clarão nunca 100% branco e dissolve mais longo: um quadro todo branco isolado era
    // confundido pelo verificar_fluidez.py com "quadro fora de ordem".
    // O clarão fica parado 3 quadros (patamar) antes de dissolver.
    const sai = interpolate(frame, [fIniCenas + 3, fIniCenas + TRANSICAO + 4], [1, 0], clamp);
    blocoPlanta = (
      <AbsoluteFill style={{ background: "#0E0E0E", opacity: sai }}>
        <div style={{ position: "absolute", inset: 0, opacity: entrada }}>
          <PlantaComRota
            p={p}
            curva={curva}
            feita={pts}
            ponta={progRota > 0 ? ponta : null}
            escala={escala}
            foco={foco}
            cx={LARGURA / 2}
            cy={1010}
            espessura={10}
          />
        </div>
        <Titulo
          topo={p.abertura.linhaTopo}
          destaque={p.abertura.destaque}
          sub={p.abertura.local}
          opacidade={entrada * tituloSai}
          sobe={(1 - entrada) * 30}
          y={250}
        />
        <AbsoluteFill style={{ background: "#fff", opacity: branco }} />
      </AbsoluteFill>
    );
  }

  // ---------- Parte 2: cenas com mini-planta ----------
  const idx = iniCena.findIndex((ini, i) => frame >= ini && frame < ini + durCenas[i]);
  let miniPlanta: React.ReactNode = null;
  let etiqueta: React.ReactNode = null;
  if (idx >= 0) {
    const cena = p.cenas[idx];
    const local = frame - iniCena[idx];
    const t = interpolate(local, [0, durCenas[idx]], [0, 1], clamp);
    const d = distDoPonto(cena.rotaDe) + (distDoPonto(cena.rotaAte) - distDoPonto(cena.rotaDe)) * t;
    const { pts, ponta } = cortarAte(curva, acc, d);
    const larg = 560;
    const esc = larg / p.plantaLargura;
    const alt = p.plantaAltura * esc;
    const entraMini = interpolate(frame, [fIniCenas, fIniCenas + 12], [0, 1], clamp);
    miniPlanta = (
      <div
        style={{
          position: "absolute",
          left: 50,
          top: SAFE.topo + 40,
          width: larg,
          height: alt,
          borderRadius: 22,
          overflow: "hidden",
          boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
          border: "4px solid rgba(255,255,255,0.9)",
          opacity: entraMini,
        }}
      >
        <PlantaComRota p={p} curva={curva} feita={pts} ponta={ponta} escala={esc} foco={{ x: 0, y: 0 }} cx={0} cy={0} espessura={6} />
      </div>
    );
    const entraEt = interpolate(local, [4, 16], [0, 1], clamp);
    const saiEt = interpolate(local, [durCenas[idx] - 8, durCenas[idx]], [1, 0], clamp);
    etiqueta = (
      <div
        style={{
          position: "absolute",
          left: 60,
          top: 1300,
          opacity: Math.min(entraEt, saiEt),
          transform: `translateX(${(1 - entraEt) * -40}px)`,
          fontFamily: fonte,
          display: "flex",
          flexDirection: "column",
          gap: 10,
        }}
      >
        <div style={{ fontSize: 30, fontWeight: 600, color: "#fff", letterSpacing: 3, textShadow: "0 2px 10px rgba(0,0,0,0.6)" }}>
          {String(idx + 1).padStart(2, "0")} / {String(p.cenas.length).padStart(2, "0")}
        </div>
        <div
          style={{
            alignSelf: "flex-start",
            background: LARANJA,
            color: "#fff",
            fontSize: 58,
            fontWeight: 800,
            padding: "10px 28px 14px",
            borderRadius: 14,
          }}
        >
          {cena.nome}
        </div>
      </div>
    );
  }

  // ---------- Parte 3: tela final ----------
  let blocoFinal: React.ReactNode = null;
  if (frame >= fIniFinal - TRANSICAO) {
    const entra = interpolate(frame, [fIniFinal - TRANSICAO, fIniFinal + 6], [0, 1], clamp);
    const sobe = interpolate(frame, [fIniFinal, fIniFinal + 18], [30, 0], { ...clamp, easing: Easing.out(Easing.cubic) });
    blocoFinal = (
      <AbsoluteFill style={{ background: "#0E0E0E", opacity: entra }}>
        <PlantaComRota
          p={p}
          curva={curva}
          feita={curva}
          ponta={curva[curva.length - 1]}
          escala={s0}
          foco={centro}
          cx={LARGURA / 2}
          cy={1010}
          espessura={10}
        />
        <Titulo topo={p.final.linhaTopo} destaque={p.final.destaque} opacidade={1} sobe={sobe} y={330} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: "#0E0E0E" }}>
      {p.cenas.map((c, i) => (
        <Sequence key={i} from={iniCena[i]} durationInFrames={durCenas[i] + (i < p.cenas.length - 1 ? TRANSICAO : 0)}>
          <CenaVisual cena={c} dur={durCenas[i]} primeira={i === 0} />
        </Sequence>
      ))}
      {miniPlanta}
      {etiqueta}
      {idx >= 0 && p.aviso ? (
        <div
          style={{
            position: "absolute",
            left: 60,
            top: 1478,
            fontFamily: fonte,
            fontSize: 24,
            color: "rgba(255,255,255,0.8)",
            textShadow: "0 1px 6px rgba(0,0,0,0.7)",
          }}
        >
          {p.aviso}
        </div>
      ) : null}
      {blocoPlanta}
      {blocoFinal}
      {p.mostrarGuias ? (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: SAFE.topo, background: "rgba(255,0,0,0.25)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: SAFE.base, background: "rgba(255,0,0,0.25)" }} />
          <div style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: SAFE.direita, background: "rgba(255,0,0,0.25)" }} />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
