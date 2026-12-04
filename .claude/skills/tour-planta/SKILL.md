---
name: tour-planta
description: Gera vídeos 9:16 no modelo "Tour pela planta" da I5 (a planta baixa de uma casa vira um tour em vídeo feito por IA: a planta aparece na tela, uma linha laranja desenha a rota, a câmera mergulha na planta e passeia pelos cômodos; mini-planta no canto mostra onde se está). Fluxo: planta → casa 3D no Higgsfield 3D Jutsu → caminho da câmera → foto de cada cômodo com materiais fixos → Seedance 2.5 → montagem no Remotion. Use quando pedirem "tour a partir da planta", "transforma essa planta em vídeo", "tour 3D da casa", "faz no modelo Tour pela planta", ou mandarem uma planta baixa pedindo um vídeo.
---

# Tour pela planta (9:16, 15 a 35 s)

Exemplo de pedido: *"Faz um tour pela planta dessa casa: [imagem da planta]. Passa pela cozinha,
sala, piscina e suíte. Cidade: Winter Park, FL."*

O vídeo final tem:
1. **Abertura**: título ("da planta / AO TOUR" + cidade) sobre a planta.
2. **Rota**: a linha laranja `#F96830` desenha o caminho por cima da planta; a câmera acompanha.
3. **Mergulho**: zoom na planta até o ponto onde a 1ª cena começa, clarão branco, entra a cena.
4. **Cenas** (uma por trecho da rota): vídeo do Seedance com mini-planta no canto (ponto andando
   pela rota), contador `01 / 04` e etiqueta laranja com o nome do cômodo; aviso "Imagens ilustrativas".
5. **Tela final**: a planta com a rota completa + pergunta ("você moraria / NESSA CASA?").

Sai **sem som** (música escolhida no Instagram).

## Regra de ouro: créditos só com aprovação

A casa 3D, a rota, os vídeos-guia e a montagem são **grátis**. Fotos e vídeos de IA **gastam créditos
Higgsfield**. Antes de gerar qualquer foto ou cena:
1. Consulte o saldo (`balance`) e cote (`estimate_image_cost` / `estimate_video_cost`).
2. Mostre o custo total ao usuário e **espere o "pode"**. Não gere nada "para adiantar".
3. Depois de gerar, confira o saldo de novo e informe o gasto **real** (a cena com vídeo-guia saiu
   ~40% acima da cotação no teste).

Custos medidos (dez/2026): foto de cômodo 2,5 · cena Seedance 5 s com vídeo-guia ≈ 21 (480p,
cotação 15) · 720p cotada a 35 (espere mais). Tempo do Seedance: **~25 min por cena**: rode e
avise; não fique esperando em primeiro plano.

## O que pedir ao usuário

- **A planta** (imagem). Plantas de anúncio costumam estar entre as fotos do Zillow/Redfin/construtora.
  O Zillow bloqueia acesso automático: peça para a pessoa salvar a imagem.
- **Cidade/estado** (vai na abertura).
- **Quais cômodos mostrar** (3 a 5). Se não disser, proponha começar pelos **pontos altos**
  (área social integrada, piscina/lanai, suíte master) e deixar garagem/lavanderia de fora.
- Se a casa tiver 2 andares, a planta do andar de cima (senão o tour fica no térreo).
- **Nome do vídeo** (curto, sem espaços).

Planta sem medidas: estime a escala por algo de tamanho conhecido (garagem 2 carros ≈ 6,7 m,
porta ≈ 0,9 m, cama queen ≈ 1,5 × 2 m) e avise que as medidas são aproximadas.

## Passo a passo (Claude)

### 1. Ler a planta e mapear as paredes
Amplie a área da casa (PIL, recorte + 2x) e anote as paredes em **pixels**: externas, internas,
portas, janelas, portas de correr; os móveis principais (ilha, mesa, sofá, cama). Converta com uma
escala `S` (m por px) e inverta o Y (no Blender, Y cresce para cima).

### 2. Montar a casa no 3D Jutsu (grátis)
Carregue antes `get_preset_instructions` com `/3d-jutsu` e `/3d-jutsu/references/scene-building`.
Crie o projeto (`scene_builder_3d_create_project`) e use o código de
[recursos/blender_casa.py](recursos/blender_casa.py): funções `box`, `wall` (com aberturas
`door`/`win`/`slider`/`garage`), pisos por cômodo, teto, luzes e câmeras. Paredes 2,9 m;
externas 0,25 m; internas 0,13 m. Renderize a **vista de cima** e compare com a planta antes de seguir.

### 3. Rota e câmeras (grátis)
- Uma câmera por cena (`CAM_s1_...`), altura 1,55 m, lente 18 mm, 120 quadros a 24 fps (5 s),
  com alvo (`TGT_...`) e restrição Track To. 4 pontos de caminho + 4 de olhar por cena.
- A câmera **nunca atravessa parede**: passe pelas aberturas (portas, portas de correr).
- Renderize início e fim de cada cena (WORKBENCH, 540x960) e olhe.
- A mesma rota, em pixels da planta recortada, vira o `--rota` do script; a cena N cobre os índices
  `rotaDe..rotaAte`.
- Confira a rota com `--previa-rota` (abaixo) e mostre ao usuário.

### 4. Vídeos-guia (grátis)
Por cena: WORKBENCH, **360x640**, 120 quadros, MP4 (~45 s cada). Baixe e envie ao Higgsfield
(`media_upload` + PUT com curl + `media_confirm`).

### 5. Foto de cada cômodo (paga, com aprovação)
`scene_builder_3d_generate_angles` a partir do render do **primeiro quadro** da cena (PNG 720x1280),
`aspectRatio 9:16`, `resolution 1.5k`. Use o pedido de [recursos/prompts.md](recursos/prompts.md):
**a mesma receita de materiais em todos os cômodos**; é isso que faz tudo parecer uma casa só.
Olhe a foto antes de seguir.

### 6. Cena no Seedance 2.5 (paga, com aprovação)
`scene_builder_3d_generate_video`, `mode omni_reference`, `medias`: a foto (`start_image`, tipo
`image_job`) + o vídeo-guia (`video`, tipo `media_input`); `duration 5`, `aspectRatio 9:16`,
`generateAudio false`; `draft true` + `480p` para teste, `720p` para publicar.
Acompanhe com `scene_builder_3d_get_generation` (espere em segundo plano). Baixe o `.mp4` para
`public/videos/<nome>/` e confira 4 a 5 quadros.

### 7. Montar o vídeo (grátis)

```bash
python scripts/gerar_tour_planta.py --nome casa-winter-park \
  --planta referencias/casa/planta.png --recorte 160,70,1090,560 \
  --rota '[[130,284],[165,284],[215,284],[270,290],[365,290],[450,277],[505,265],[595,265],[628,265],[685,260],[755,250],[705,185],[628,180],[555,195]]' \
  --cenas '[{"nome":"Entrada e cozinha","arquivo":"cena_s1.mp4","rotaDe":0,"rotaAte":4},
            {"nome":"Jantar e sala","arquivo":"cena_s2.mp4","rotaDe":4,"rotaAte":7},
            {"nome":"Lanai e piscina","arquivo":"cena_s3.mp4","rotaDe":7,"rotaAte":10},
            {"nome":"Suíte master","arquivo":"cena_s4.mp4","rotaDe":10,"rotaAte":13}]' \
  --abertura '{"linhaTopo":"da planta","destaque":"ao tour","local":"Winter Park, Flórida"}'
```

- `--recorte` tira selos ("10 of 11"), margens e avisos em inglês da imagem do anúncio.
- `--previa-rota` só gera `public/videos/<nome>/previa_rota.png` com os pontos numerados.
- Opcionais: `--final '{"linhaTopo":"você moraria","destaque":"nessa casa?"}'`, `--aviso "..."`.
- Cena pode ser imagem (fica 4 s com zoom lento): útil para testar a montagem sem gastar créditos.

Saída: `out/<nome>.mp4`. Confira `fora de ordem: 0`. Os "repetidos" são esperados (Seedance a 24 fps
num vídeo de 30 fps, e as telas paradas).

## Armadilhas do 3D Jutsu (já aconteceram)

- **EEVEE estoura o limite de 5 min** do servidor (sem GPU). Use `BLENDER_WORKBENCH` em tudo.
- **Marcadores "Shot"**: ao abrir a casa no editor web, o Higgsfield cria marcadores que trocam a
  câmera no meio do render (a foto de uma cena sai com a vista de outra). Em toda query de render,
  rode `for m in sc.timeline_markers: m.camera = None` antes (query não salva; não apague os Shots).
- **Vidro opaco**: no WORKBENCH o vidro vira um painel cinza. Deixe a coleção `ARCH_glass` com
  `hide_render = True`.
- A versão do projeto pode mudar sozinha (outra pessoa no editor): sempre leia o estado antes de editar.

## Decisões que não devem ser desfeitas

- A rota passa **primeiro pelos pontos altos** da casa.
- Mesma receita de materiais em todas as fotos (consistência > variedade).
- O mergulho entra na planta **onde a 1ª cena começa**.
- Aviso "Imagens ilustrativas" sempre que o imóvel for real (a IA inventa acabamento).
- Render local, nunca na VPS. Mídia pesada fora do Git.

## Arquivos

- `src/TourPlanta/`: `TourPlanta.tsx` (composição), `rota.ts` (curva suave e corte da linha), `types.ts`
- `scripts/gerar_tour_planta.py`: prepara planta e cenas, renderiza, confere fluidez
- `recursos/blender_casa.py`: funções para montar a casa e as câmeras no 3D Jutsu
- `recursos/prompts.md`: pedidos da foto do cômodo e da cena do Seedance
- Exemplo completo: `public/videos/tour-planta-kings/` (fora do Git), projeto 3D Jutsu
  `e011ca43-744b-4cfb-a11b-5cbef6c64edf`
