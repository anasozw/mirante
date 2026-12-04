"""
Gera public/fonts/bullio-digitos.woff2: só os dígitos 0–9 da Schibsted Grotesk,
já na versão tabular (todos com a mesma largura), mantendo o eixo de peso (variável).

Por quê: com `font-variant-numeric: tabular-nums`, a Schibsted também troca a vírgula
e o ponto por versões da largura de um dígito ("R$ 36 , 67"). Com esta fonte na frente
da Schibsted (unicode-range só dos dígitos), os dígitos alinham em coluna e a pontuação
continua normal. Uso: classe `.num` em src/app/globals.css.

Como gerar de novo (precisa de Python com `fonttools` e `brotli`):
  curl -LO "https://raw.githubusercontent.com/google/fonts/main/ofl/schibstedgrotesk/SchibstedGrotesk%5Bwght%5D.ttf"
  python scripts/fonte-digitos.py "SchibstedGrotesk[wght].ttf" public/fonts/bullio-digitos.woff2

Licença: SIL Open Font License 1.1 (public/fonts/OFL.txt), como a fonte original.
"""

import sys

from fontTools import subset
from fontTools.ttLib import TTFont

NOME = "Bullio Digitos"
DIGITOS = [0x30 + i for i in range(10)]
GLIFOS_TABULARES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]


def main(origem: str, destino: str) -> None:
    fonte = TTFont(origem)

    # 1) Os dígitos passam a apontar para as versões tabulares (".tf").
    for tabela in fonte["cmap"].tables:
        if not tabela.isUnicode():
            continue
        for cp, nome in zip(DIGITOS, GLIFOS_TABULARES):
            alvo = f"{nome}.tf"
            if alvo not in fonte.getGlyphOrder():
                raise SystemExit(f"A fonte não tem o glifo {alvo}")
            tabela.cmap[cp] = alvo

    # 2) Fica só com os dígitos (sem GSUB/GPOS: tabulares não precisam de kerning).
    opcoes = subset.Options()
    opcoes.layout_features = []
    opcoes.name_IDs = ["*"]
    opcoes.notdef_outline = True
    opcoes.flavor = "woff2"
    sub = subset.Subsetter(opcoes)
    sub.populate(unicodes=DIGITOS)
    sub.subset(fonte)

    # 3) Nome novo (versão modificada; a OFL pede que não se confunda com a original).
    nomes = fonte["name"]
    for registro in list(nomes.names):
        if registro.nameID in (1, 16):
            registro.string = NOME
        elif registro.nameID == 4:
            registro.string = f"{NOME} Regular"
        elif registro.nameID == 6:
            registro.string = NOME.replace(" ", "") + "-Regular"
        elif registro.nameID == 3:
            registro.string = f"{NOME}; dígitos tabulares da Schibsted Grotesk"

    fonte.flavor = "woff2"
    fonte.save(destino)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2])
