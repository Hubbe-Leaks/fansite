"""Gera o PDF "Leaks — Insígnias: o que falta para a v1" (docs/insignias-pendencias-v1.pdf).

Uso (na raiz do projeto, com `pip install reportlab`):
    python scripts/build-badges-pending-pdf.py docs/insignias-pendencias-v1.pdf logo/LeaksLogo.png

Quando uma pendência for resolvida, atualize as listas abaixo e gere de novo.
"""
import sys
from datetime import date
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Image, KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

HERE = Path(__file__).parent
OUT = Path(sys.argv[1])
LOGO = Path(sys.argv[2])

pdfmetrics.registerFont(TTFont("Ubuntu", str(HERE / "fonts" / "Ubuntu-Regular.ttf")))
pdfmetrics.registerFont(TTFont("Ubuntu-Bold", str(HERE / "fonts" / "Ubuntu-Bold.ttf")))
pdfmetrics.registerFontFamily("Ubuntu", normal="Ubuntu", bold="Ubuntu-Bold", italic="Ubuntu", boldItalic="Ubuntu-Bold")

NAVY = colors.HexColor("#103B5D")
BLUE = colors.HexColor("#1268AF")
ORANGE = colors.HexColor("#F7A21B")
MUTED = colors.HexColor("#4A6280")
DIVIDER = colors.HexColor("#D3DEEA")
ICE = colors.HexColor("#EEF3F9")
ZEBRA = colors.HexColor("#F7FAFD")
WHITE = colors.white
STATUS = {
    "Automática": (colors.HexColor("#0B7046"), colors.HexColor("#E2F7EC")),
    "Parcial": (colors.HexColor("#7A5A00"), colors.HexColor("#FBF0C9")),
    "Não funciona": (colors.HexColor("#B3261E"), colors.HexColor("#FBE4E2")),
    "Fora da v1": (colors.HexColor("#4A5563"), colors.HexColor("#ECEFF3")),
}

title = ParagraphStyle("title", fontName="Ubuntu-Bold", fontSize=24, leading=28, textColor=NAVY)
subtitle = ParagraphStyle("subtitle", fontName="Ubuntu", fontSize=10.5, leading=15, textColor=MUTED)
h2 = ParagraphStyle("h2", fontName="Ubuntu-Bold", fontSize=15, leading=19, textColor=NAVY, spaceBefore=6, spaceAfter=4, keepWithNext=1)
h3 = ParagraphStyle("h3", fontName="Ubuntu-Bold", fontSize=11.5, leading=15, textColor=BLUE, keepWithNext=1)
body = ParagraphStyle("body", fontName="Ubuntu", fontSize=9.5, leading=13.5, textColor=NAVY)
small = ParagraphStyle("small", fontName="Ubuntu", fontSize=8.5, leading=12, textColor=MUTED)
cell = ParagraphStyle("cell", fontName="Ubuntu", fontSize=9, leading=12, textColor=NAVY)
cell_bold = ParagraphStyle("cell_bold", parent=cell, fontName="Ubuntu-Bold")
head = ParagraphStyle("head", fontName="Ubuntu-Bold", fontSize=8.5, leading=11, textColor=WHITE)
pill = ParagraphStyle("pill", fontName="Ubuntu-Bold", fontSize=8, leading=10, alignment=TA_CENTER)

BADGES = [
    ("Primeira palavra", "Bronze", "Primeiro comentário aprovado", "Automática", ""),
    ("Dedo nervoso", "Bronze", "100 curtidas dadas", "Automática", ""),
    ("Repórter", "Bronze", "Primeira publicação com perfil aprovada", "Automática", ""),
    ("Furo de reportagem", "Bronze", "Um dos 10 primeiros comentários num post LEAK", "Automática", ""),
    ("Recém-chegado", "Bronze", "Criar conta", "Não funciona", "Ninguém recebe ao criar a conta."),
    ("Verificado", "Bronze", "Vincular a conta do Hubbe", "Fora da v1", "Depende da integração com o Hubbe."),
    ("Fofoqueiro", "Prata", "50 comentários", "Automática", ""),
    ("Coração do hotel", "Prata", "1.000 curtidas dadas", "Automática", ""),
    ("Popular", "Prata", "100 curtidas recebidas nos comentários", "Automática", ""),
    ("Correspondente", "Prata", "20 publicações com perfil aprovadas", "Automática", ""),
    ("Sempre por aqui", "Prata", "Entrar no site 30 dias seguidos", "Não funciona", "Os dias seguidos de acesso não são contados."),
    ("Língua afiada", "Ouro", "500 comentários", "Automática", ""),
    ("Veterano", "Ouro", "1 ano de conta", "Parcial", "Só é dada quando a pessoa interage depois de 1 ano."),
    ("Fundador", "Ouro", "Estar entre as 500 primeiras contas", "Não funciona", "Nada concede esta insígnia."),
]

PENDING = [
    (
        "1. Recompensa suprema impossível de ganhar",
        "Crítico",
        "O “Fundo do perfil” exige todas as 14 insígnias. Verificado fica fora da v1 e Fundador não é concedida por nada, então ninguém "
        "completa a coleção.",
        "Contar só as insígnias disponíveis na v1 (sem Verificado). Fundador só entra na conta se for possível ganhá-la.",
        "A coleção completa da v1 tem 13 insígnias (sem Verificado) ou 12 (sem Verificado e sem Fundador)?",
    ),
    (
        "2. Fundador nunca é concedida",
        "Alto",
        "A regra diz “500 primeiras contas confirmadas”, mas a confirmação por e-mail foi desligada no cadastro. Hoje nenhuma conta recebe.",
        "Dar Fundador às 500 primeiras contas criadas (pela data de cadastro), automaticamente e também para as contas que já existem.",
        "Fundador vale para as 500 primeiras contas criadas? Contas da equipe entram na contagem?",
    ),
    (
        "3. Sempre por aqui nunca é concedida",
        "Alto",
        "A insígnia depende de “dias seguidos de acesso”, mas o site não registra os acessos. O contador fica sempre em zero.",
        "Registrar 1 acesso por dia (no horário de Brasília) quando a pessoa logada abre o site; zerar a sequência se pular um dia.",
        "Basta abrir o site logado ou precisa interagir (curtir, comentar)?",
    ),
    (
        "4. Recém-chegado não é dada ao criar a conta",
        "Médio",
        "A insígnia existe, mas nenhuma regra a concede. Com a confirmação de e-mail desligada, a conta já fica pronta no cadastro.",
        "Conceder no cadastro. Ela não precisa da carência de 24 horas porque não dá vantagem.",
        "Recém-chegado sai no cadastro ou depois das 24 horas de carência?",
    ),
    (
        "5. Veterano só aparece com atividade",
        "Baixo",
        "As insígnias são recalculadas quando a pessoa interage. Quem completa 1 ano de conta sem interagir não recebe Veterano até voltar a usar.",
        "Recalcular Veterano numa rotina diária (o cron grátis da Vercel já existe para a limpeza do Storage).",
        "Pode ficar assim na v1?",
    ),
    (
        "6. Regras das cores do nick ainda não confirmadas",
        "Médio",
        "As regras foram propostas e estão no ar: cor livre com 3 Bronze, nick brilhante com 2 Prata ou Ouro e gradiente com 2 Ouro.",
        "Manter como está. A progressão é alcançável só com insígnias automáticas.",
        "Confirma essas três regras?",
    ),
    (
        "7. Retirada de insígnias por farm",
        "Feito em parte",
        "Agora o banimento com o motivo “Farm de insígnias” retira as insígnias da conta. Mas ele retira todas, não só as ganhas com farm, "
        "porque o sistema não sabe quais vieram do farm.",
        "Manter: o banimento por farm retira todas. Se um admin desfizer o banimento, as insígnias voltam a ser ganhas com o uso.",
        "Está de acordo que o banimento por farm retire todas as insígnias?",
    ),
    (
        "8. Curtidas personalizadas sem uso na v1",
        "Baixo",
        "As recompensas Coração azul, Lupa LEAK, Confete e Fundador são estilos da super curtida, que ficou fora da v1. Hoje "
        "aparecem como recompensa, mas não mudam nada no site.",
        "Esconder essas 4 recompensas na v1 e mostrar de novo quando a super curtida voltar.",
        "Esconde na v1 ou mostra como “em breve”?",
    ),
    (
        "9. Ícones das insígnias e recompensas",
        "Médio",
        "Faltam 22 ícones: 14 insígnias e 8 recompensas. Hoje aparecem marcadores provisórios.",
        "Seguir o estilo pixel art dos ícones dos filtros, sem selo ou carimbo igual em todas.",
        "Você vai gerar os 22 ícones, como fez com os dos filtros?",
    ),
    (
        "10. Documento de insígnias desatualizado",
        "Baixo",
        "O PDF “Insígnias e recompensas” ainda não traz o Fundo do perfil (recompensa suprema) nem as decisões deste documento.",
        "Atualizar o PDF depois que as decisões acima forem tomadas.",
        "",
    ),
]


def status_pill(text):
    """Selo colorido com a situação da insígnia (automática, parcial, não funciona ou fora da v1)."""
    fg, bg = STATUS[text]
    table = Table([[Paragraph(text, ParagraphStyle("p", parent=pill, textColor=fg))]], colWidths=[26 * mm])
    table.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), bg), ("ROUNDEDCORNERS", [4, 4, 4, 4]), ("TOPPADDING", (0, 0), (-1, -1), 2), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]))
    return table


def badges_table():
    """Tabela com as 14 insígnias, a regra de cada uma e se funciona hoje."""
    rows = [[Paragraph(text, head) for text in ("Insígnia", "Nível", "Como ganha", "Situação", "Observação")]]
    for name, tier, rule, state, note in BADGES:
        rows.append([Paragraph(name, cell_bold), Paragraph(tier, cell), Paragraph(rule, cell), status_pill(state), Paragraph(note, cell)])
    table = Table(rows, colWidths=[32 * mm, 15 * mm, 47 * mm, 29 * mm, 51 * mm], repeatRows=1)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW", (0, 1), (-1, -1), 0.5, DIVIDER),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]
    style += [("BACKGROUND", (0, i), (-1, i), ZEBRA) for i in range(2, len(rows), 2)]
    table.setStyle(TableStyle(style))
    return table


def pending_card(name, level, problem, proposal, question):
    """Cartão de uma pendência: problema, proposta e a pergunta que precisa de decisão."""
    lines = [
        [Paragraph(f"{name} <font color='#4A6280' size='8.5'>· prioridade: {level}</font>", h3)],
        [Paragraph(f"<b>Hoje:</b> {problem}", body)],
        [Paragraph(f"<b>Proposta:</b> {proposal}", body)],
    ]
    if question:
        lines.append([Paragraph(f"<b>Para decidir:</b> {question}", ParagraphStyle("q", parent=body, textColor=BLUE))])
    card = Table(lines, colWidths=[174 * mm])
    card.setStyle(
        TableStyle(
            [
                ("BOX", (0, 0), (-1, -1), 0.8, DIVIDER),
                ("LINEBEFORE", (0, 0), (0, -1), 3, ORANGE if level in ("Crítico", "Alto") else BLUE),
                ("BACKGROUND", (0, 0), (-1, -1), WHITE),
                ("LEFTPADDING", (0, 0), (-1, -1), 9),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return KeepTogether([card, Spacer(1, 5 * mm)])


def build():
    """Monta o PDF: capa curta, resumo das insígnias, pendências e próximos passos."""
    doc = SimpleDocTemplate(str(OUT), pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=16 * mm, title="Leaks — Insígnias: o que falta para a v1")
    story = []
    if LOGO.exists():
        story += [Image(str(LOGO), width=42 * mm, height=42 * mm * 0.56, hAlign="LEFT"), Spacer(1, 4 * mm)]
    automatic = sum(1 for badge in BADGES if badge[3] == "Automática")
    story += [
        Paragraph("Insígnias: o que falta para a v1", title),
        Spacer(1, 2 * mm),
        Paragraph(f"Levantamento do código e do banco em {date.today().strftime('%d/%m/%Y')}. Integração com o Hubbe e super curtidas ficaram fora da v1.", subtitle),
        Spacer(1, 6 * mm),
        Paragraph("Resumo", h2),
        Paragraph(
            f"Das 14 insígnias, <b>{automatic} funcionam sozinhas</b>, 1 funciona em parte, 3 não são concedidas por nada e 1 fica fora da v1. "
            "O ponto mais urgente: hoje <b>ninguém consegue a recompensa suprema</b>, porque ela exige todas as insígnias.",
            body,
        ),
        Spacer(1, 4 * mm),
        badges_table(),
        Spacer(1, 6 * mm),
        Paragraph("Pendências e decisões", h2),
        Paragraph("Em ordem de prioridade. Cada item traz uma proposta. Para seguir, basta responder a pergunta em azul.", small),
        Spacer(1, 3 * mm),
    ]
    story += [pending_card(*item) for item in PENDING]
    story += [
        Paragraph("Próximos passos", h2),
        Paragraph(
            "1. Responder as perguntas em azul. 2. Implementar os itens 1 a 5 (só código e banco, sem custo). "
            "3. Gerar os 22 ícones. 4. Atualizar o PDF “Insígnias e recompensas” e o arquivo docs/em-aberto.md.",
            body,
        ),
    ]
    doc.build(story)


build()
print("PDF gerado em", OUT)
