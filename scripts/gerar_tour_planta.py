"""Monta um vídeo do modelo "Tour pela planta", de ponta a ponta (parte local, sem custo).

As cenas (vídeos do Seedance ou imagens) já precisam existir: elas são feitas antes, pelo Claude,
no Higgsfield (veja .claude/skills/tour-planta/SKILL.md). Este script só prepara e renderiza.

Uso (a partir da raiz do projeto):
  python scripts/gerar_tour_planta.py --nome casa-winter-park \
      --planta referencias/casa/planta.png [--recorte 160,70,1090,560] \
      --rota '[[130,284],[165,284],...]' \
      --cenas '[{"nome":"Lanai e piscina","arquivo":"cena_s3.mp4","rotaDe":7,"rotaAte":10}, ...]' \
      [--abertura '{"linhaTopo":"da planta","destaque":"ao tour","local":"Winter Park, Flórida"}'] \
      [--final '{"linhaTopo":"você moraria","destaque":"nessa casa?"}'] [--aviso "Imagens ilustrativas"]

  Só conferir a rota (gera uma imagem com os pontos numerados, sem renderizar):
  python scripts/gerar_tour_planta.py --nome casa-winter-park --planta ... --rota ... --previa-rota

--rota: pontos [x, y] em pixels da planta JÁ RECORTADA (canto superior esquerdo = 0,0).
--cenas: "arquivo" é um .mp4 ou imagem; caminho relativo vale dentro de public/videos/<nome>/.
         "duracao" (s) é opcional: vídeo usa a duração do arquivo; imagem usa 4 s.
--rota, --cenas, --abertura e --final aceitam JSON direto ou o caminho de um .json.

Etapas: 1. planta  2. cenas  3. render  4. fluidez.   Saída: out/<nome>.mp4 (sem som).
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parent.parent
CLI = RAIZ / "node_modules/@remotion/cli/remotion-cli.js"
PY = sys.executable
EXT_IMG = {".jpg", ".jpeg", ".png", ".webp"}


def ffmpeg(*args):
    subprocess.run(["node", str(CLI), "ffmpeg", "-y", "-loglevel", "error", *map(str, args)], check=True, cwd=RAIZ)


def duracao(arquivo):
    r = subprocess.run(["node", str(CLI), "ffprobe", str(arquivo)], capture_output=True, text=True, cwd=RAIZ)
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r.stdout + r.stderr)
    if not m:
        sys.exit(f"Não consegui ler a duração de {arquivo}")
    h, mi, s = m.groups()
    return round(int(h) * 3600 + int(mi) * 60 + float(s), 2)


def ler_json(valor, nome):
    # utf-8-sig: aceita arquivos salvos pelo Windows (Bloco de Notas/PowerShell) com BOM.
    texto = Path(valor).read_text(encoding="utf-8-sig") if Path(valor).is_file() else valor
    try:
        return json.loads(texto)
    except json.JSONDecodeError as e:
        sys.exit(f"--{nome} não é um JSON válido: {e}")


def previa_rota(planta, rota, destino):
    """Desenha a rota numerada sobre a planta, para conferir antes de gastar créditos."""
    im = Image.open(planta).convert("RGB")
    d = ImageDraw.Draw(im)
    d.line([tuple(p) for p in rota], fill=(249, 104, 48), width=4)
    for i, (x, y) in enumerate(rota):
        d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(255, 255, 255), outline=(249, 104, 48), width=3)
        d.text((x - 4 if i < 10 else x - 7, y - 6), str(i), fill=(0, 0, 0))
    im.save(destino)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    p.add_argument("--nome", required=True)
    p.add_argument("--planta", required=True, help="imagem da planta (png/jpg)")
    p.add_argument("--recorte", help="x0,y0,x1,y1 para cortar selos/margens da planta")
    p.add_argument("--rota", required=True)
    p.add_argument("--cenas")
    p.add_argument("--abertura")
    p.add_argument("--final")
    p.add_argument("--aviso", default="Imagens ilustrativas")
    p.add_argument("--previa-rota", action="store_true", help="só gera a imagem da rota e para")
    a = p.parse_args()

    pasta = RAIZ / "public/videos" / a.nome
    pasta.mkdir(parents=True, exist_ok=True)

    print("1/4 Planta")
    im = Image.open(a.planta).convert("RGB")
    if a.recorte:
        x0, y0, x1, y1 = (int(v) for v in a.recorte.split(","))
        im = im.crop((x0, y0, x1, y1))
    im.save(pasta / "planta.png")
    larg, alt = im.size
    rota = ler_json(a.rota, "rota")
    if len(rota) < 2:
        sys.exit("--rota precisa de pelo menos 2 pontos.")
    for i, (x, y) in enumerate(rota):
        if not (0 <= x <= larg and 0 <= y <= alt):
            sys.exit(f"Ponto {i} da rota ({x},{y}) está fora da planta ({larg}x{alt}).")
    if a.previa_rota:
        destino = pasta / "previa_rota.png"
        previa_rota(pasta / "planta.png", rota, destino)
        print(f"Prévia da rota: {destino}")
        return
    if not a.cenas:
        sys.exit("Falta --cenas (ou use --previa-rota para só conferir a rota).")

    print("2/4 Cenas")
    cenas = []
    for i, c in enumerate(ler_json(a.cenas, "cenas"), 1):
        for campo in ("nome", "arquivo", "rotaDe", "rotaAte"):
            if campo not in c:
                sys.exit(f"Cena {i} sem o campo '{campo}'.")
        if not (0 <= c["rotaDe"] < c["rotaAte"] < len(rota)):
            sys.exit(f"Cena {i}: rotaDe/rotaAte precisam ser índices da rota (0 a {len(rota) - 1}), com De < Até.")
        origem = Path(c["arquivo"])
        if not origem.is_absolute() and not origem.exists():
            origem = pasta / origem
        if not origem.exists():
            sys.exit(f"Cena {i}: arquivo não encontrado: {c['arquivo']}")
        if origem.suffix.lower() in EXT_IMG:
            destino = pasta / f"cena{i}{origem.suffix.lower()}"
            if origem.resolve() != destino.resolve():
                destino.write_bytes(origem.read_bytes())
            tipo, dur = "imagem", c.get("duracao", 4)
        else:
            # Seedance entrega 24 fps e resolução variável: converte para 1080x1920, 30 fps, sem som.
            destino = pasta / f"cena{i}.mp4"
            ffmpeg("-i", origem, "-an", "-r", 30,
                   "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920",
                   "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", destino)
            tipo, dur = "video", c.get("duracao", duracao(destino))
        cenas.append({"nome": c["nome"], "src": f"videos/{a.nome}/{destino.name}", "tipo": tipo,
                      "duracao": dur, "rotaDe": c["rotaDe"], "rotaAte": c["rotaAte"]})
        print(f"   {i}. {c['nome']} ({tipo}, {dur} s)")

    props = {
        "plantaSrc": f"videos/{a.nome}/planta.png",
        "plantaLargura": larg,
        "plantaAltura": alt,
        "rota": [{"x": x, "y": y} for x, y in rota],
        "cenas": cenas,
        "aviso": a.aviso,
    }
    if a.abertura:
        props["abertura"] = ler_json(a.abertura, "abertura")
    if a.final:
        props["final"] = ler_json(a.final, "final")
    props_json = pasta / "props.json"
    props_json.write_text(json.dumps(props, ensure_ascii=False, indent=1), encoding="utf-8")

    print("3/4 Render")
    saida = RAIZ / "out" / f"{a.nome}.mp4"
    saida.parent.mkdir(exist_ok=True)
    cmd = ["node", str(CLI), "render", "src/index.ts", "TourPlanta", str(saida), f"--props={props_json}", "--crf=20"]
    for tentativa, extra in enumerate(([], ["--concurrency=2"], ["--concurrency=1"]), 1):
        if subprocess.run(cmd + extra, cwd=RAIZ).returncode == 0:
            break
        if tentativa == 3:
            sys.exit("O render falhou 3 vezes. Feche outros programas (navegador, Slack...) e tente de novo.")
        print(f"   falhou, tentando de novo com menos carga ({tentativa}/3)")

    print("4/4 Fluidez")
    subprocess.run([PY, "scripts/verificar_fluidez.py", str(saida)], check=True, cwd=RAIZ)
    print(f"\nPronto: {saida}")


if __name__ == "__main__":
    main()
