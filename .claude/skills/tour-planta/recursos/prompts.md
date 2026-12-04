# Pedidos para a IA (Tour pela planta)

Escreva em inglês (os modelos respondem melhor). Troque só o trecho **View** de cada cômodo; a
**receita de materiais** é a mesma em todas as fotos e cenas da casa. Se a planta colorida mostrar
outro acabamento (ex.: piso escuro), ajuste a receita uma vez e use igual em tudo.

## Receita de materiais (padrão)

```
Materials (use consistently, this is the house's finish palette): polished light-grey concrete
accents and smooth white plaster walls, wide-plank light oak wood flooring inside, white linen
upholstery and sheer white linen curtains, light travertine pavers outdoors, matte black slim
window frames, natural teak accents, a few green plants.
Lighting: bright natural daylight, soft sun from the side, warm and airy, no people, no text,
no watermark, high-end architectural photography, sharp, realistic proportions.
```

## Foto do cômodo (`scene_builder_3d_generate_angles`)

```
Photorealistic real-estate interior photograph, vertical 9:16, of a modern <tipo de casa, cidade>
home. Keep EXACTLY the camera position, lens, perspective and architecture of the reference
render: the same wall openings, the same furniture blocks in the same places, the same
background.

View: <o que a câmera vê: cômodo, para onde olha, o que aparece ao fundo>.

<receita de materiais>
```

Exemplo que funcionou (cena da piscina): *"View: from inside the family room looking out through
a wide, fully open sliding glass wall onto a covered lanai with a rectangular swimming pool and
spa beyond, green lawn and tropical hedge at the far edge, clear blue sky."*

## Cena do Seedance (`scene_builder_3d_generate_video`)

```
Smooth real-estate walkthrough, one continuous shot, starting exactly on the start image.
Follow the camera movement of the reference video precisely: <o trajeto em palavras: de onde sai,
por onde passa, onde termina>. The grey blocks in the reference video are only a guide for
geometry and motion; render everything with the start image's look: <materiais resumidos>,
<um detalhe vivo: cortina com brisa, água ondulando>, bright natural daylight. Stable gimbal
motion, no cuts, no shake, no people, no text.
```
