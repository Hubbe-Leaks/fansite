"""Gera o PDF "Leaks — Insígnias e recompensas" (docs/insignias-e-recompensas.pdf).

Uso (na raiz do projeto, com `pip install reportlab`):
    python scripts/build-badges-pdf.py docs/insignias-e-recompensas.pdf ../logo/LeaksLogo.png

Quando mudar insígnias ou recompensas no código/SQL, atualize as listas abaixo e gere de novo.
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
from reportlab.platypus import (
    Flowable,
    Image,
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

HERE = Path(__file__).parent
OUT = Path(sys.argv[1])
LOGO = Path(sys.argv[2])

pdfmetrics.registerFont(TTFont("Ubuntu", str(HERE / "fonts" / "Ubuntu-Regular.ttf")))
pdfmetrics.registerFont(TTFont("Ubuntu-Bold", str(HERE / "fonts" / "Ubuntu-Bold.ttf")))
# Sem isto, <b> dentro do texto não fica em negrito.
pdfmetrics.registerFontFamily("Ubuntu", normal="Ubuntu", bold="Ubuntu-Bold", italic="Ubuntu", boldItalic="Ubuntu-Bold")

# Paleta do tema claro do site
NAVY = colors.HexColor("#103B5D")
BLUE = colors.HexColor("#1268AF")
ORANGE = colors.HexColor("#F7A21B")
MUTED = colors.HexColor("#4A6280")
DIVIDER = colors.HexColor("#D3DEEA")
ICE = colors.HexColor("#EEF3F9")
ZEBRA = colors.HexColor("#F7FAFD")
WHITE = colors.white
TIER = {
    "Bronze": (colors.HexColor("#8A4B1C"), colors.HexColor("#F6E7DA")),
    "Prata": (colors.HexColor("#4A5563"), colors.HexColor("#ECEFF3")),
    "Ouro": (colors.HexColor("#7A5A00"), colors.HexColor("#FBF0C9")),
    "Livre": (colors.HexColor("#0B7046"), colors.HexColor("#E2F7EC")),
}

title = ParagraphStyle("title", fontName="Ubuntu-Bold", fontSize=24, leading=28, textColor=NAVY)
subtitle = ParagraphStyle("subtitle", fontName="Ubuntu", fontSize=10.5, leading=15, textColor=MUTED)
h2 = ParagraphStyle("h2", fontName="Ubuntu-Bold", fontSize=15, leading=19, textColor=NAVY, spaceBefore=4, spaceAfter=2, keepWithNext=1)
h3 = ParagraphStyle("h3", fontName="Ubuntu-Bold", fontSize=11.5, leading=15, textColor=BLUE, spaceBefore=2, spaceAfter=1, keepWithNext=1)
stat = ParagraphStyle("stat", fontName="Ubuntu", fontSize=9.5, leading=24, textColor=NAVY)
body = ParagraphStyle("body", fontName="Ubuntu", fontSize=9.5, leading=13.5, textColor=NAVY)
small = ParagraphStyle("small", fontName="Ubuntu", fontSize=8.5, leading=12, textColor=MUTED)
intro = ParagraphStyle("intro", parent=small, spaceAfter=6)
cell = ParagraphStyle("cell", fontName="Ubuntu", fontSize=9, leading=12, textColor=NAVY)
cell_bold = ParagraphStyle("cell_bold", parent=cell, fontName="Ubuntu-Bold")
cell_muted = ParagraphStyle("cell_muted", parent=cell, fontSize=8.5, leading=11.5, textColor=MUTED)
head = ParagraphStyle("head", fontName="Ubuntu-Bold", fontSize=8.5, leading=11, textColor=WHITE)
tier_style = ParagraphStyle("tier", fontName="Ubuntu-Bold", fontSize=8, leading=10, alignment=TA_CENTER)


class IconSlot(Flowable):
    """Caixa tracejada marcando o espaço do ícone que ainda será desenhado."""

    def __init__(self, size=15 * mm):
        super().__init__()
        self.size = size

    def wrap(self, *_):
        return self.size, self.size

    def draw(self):
        c = self.canv
        s = self.size
        c.setStrokeColor(BLUE)
        c.setFillColor(ICE)
        c.setDash(2.5, 2)
        c.setLineWidth(0.9)
        c.roundRect(0, 0, s, s, 2.5 * mm, stroke=1, fill=1)
        c.setDash()
        c.setFillColor(BLUE)
        c.setFont("Ubuntu-Bold", 6.5)
        c.drawCentredString(s / 2, s / 2 + 1, "ÍCONE")
        c.setFont("Ubuntu", 6)
        c.drawCentredString(s / 2, s / 2 - 7, "a definir")


class NickSample(Flowable):
    """Amostra do nick em cada nível: sólido, sólido com brilho e gradiente com brilho."""

    def __init__(self, kind, width=31 * mm, height=9 * mm):
        super().__init__()
        self.kind, self.width, self.height = kind, width, height

    def wrap(self, *_):
        return self.width, self.height

    def _glow(self, c, text, x, y, rgb):
        # Brilho aproximado: várias cópias deslocadas com transparência baixa.
        c.setFillColor(colors.Color(*rgb, alpha=0.18))
        for dx, dy in [(-0.9, 0), (0.9, 0), (0, -0.9), (0, 0.9), (-0.6, -0.6), (0.6, 0.6), (-0.6, 0.6), (0.6, -0.6)]:
            c.drawString(x + dx, y + dy, text)

    def draw(self):
        c = self.canv
        c.setFillColor(colors.HexColor("#121212"))
        c.roundRect(0, 0, self.width, self.height, 2 * mm, stroke=0, fill=1)
        c.setFont("Ubuntu-Bold", 9.5)
        text, x, y = "@SeuNick", 3 * mm, 3.1 * mm
        if self.kind == "solid":
            c.setFillColor(colors.HexColor("#FF6B9A"))
            c.drawString(x, y, text)
        elif self.kind == "glow":
            self._glow(c, text, x, y, (0.13, 0.71, 0.95))
            c.setFillColor(colors.HexColor("#21B4F3"))
            c.drawString(x, y, text)
        else:
            start, end = (0.97, 0.64, 0.11), (0.71, 0.36, 1.0)
            self._glow(c, text, x, y, start)
            # Degradê letra a letra, do laranja ao roxo.
            for i, ch in enumerate(text):
                t = i / (len(text) - 1)
                c.setFillColor(colors.Color(*[a + (b - a) * t for a, b in zip(start, end)]))
                c.drawString(x, y, ch)
                x += c.stringWidth(ch, "Ubuntu-Bold", 9.5)


def chip(name):
    fg, bg = TIER[name]
    t = Table([[Paragraph(name, ParagraphStyle("t", parent=tier_style, textColor=fg))]], colWidths=[16 * mm], rowHeights=[6 * mm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("BOX", (0, 0), (-1, -1), 0.6, fg),
        ("ROUNDEDCORNERS", [3, 3, 3, 3]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    return t


def data_table(header, rows, widths):
    data = [[Paragraph(h, head) for h in header]] + rows
    t = Table(data, colWidths=widths, repeatRows=1)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW", (0, 1), (-1, -1), 0.5, DIVIDER),
        ("TOPPADDING", (0, 0), (-1, 0), 6),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 6),
        ("TOPPADDING", (0, 1), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
    ]
    for i in range(2, len(data), 2):
        style.append(("BACKGROUND", (0, i), (-1, i), ZEBRA))
    t.setStyle(TableStyle(style))
    return t


def bullets(items, color="#1268AF"):
    return [Paragraph(f"<font color='{color}'>•</font>&nbsp;&nbsp;{item}", body) for item in items]


BADGES = [
    ("Recém-chegado", "Criar conta e confirmar o e-mail", "Bronze", "Envelope com check ou porta do hotel se abrindo"),
    ("Primeira palavra", "Primeiro comentário aprovado", "Bronze", "Balão de fala com uma estrela pequena"),
    ("Repórter", "Primeira publicação com perfil aprovada", "Bronze", "Microfone ou bloco de notas com lápis"),
    ("Dedo nervoso", "100 curtidas dadas", "Bronze", "Coração com dedo clicando"),
    ("Furo de reportagem", "Um dos 10 primeiros comentários num post LEAK", "Bronze", "Lupa sobre o selo LEAK (laranja)"),
    ("Verificado *", "Vincular a conta do Hubbe", "Bronze", "Escudo com check sobre o 'H' do hotel"),
    ("Fofoqueiro", "50 comentários", "Prata", "Dois balões de fala sobrepostos"),
    ("Popular", "100 curtidas recebidas nos seus comentários", "Prata", "Coração com brilhos"),
    ("Correspondente", "20 publicações com perfil aprovadas", "Prata", "Jornal dobrado (como na logo)"),
    ("Coração do hotel", "1.000 curtidas dadas", "Prata", "Coração em pixel art com o prédio do hotel"),
    ("Sempre por aqui *", "Entrar no site 30 dias seguidos", "Prata", "Calendário com '30' ou chama"),
    ("Língua afiada", "500 comentários", "Ouro", "Balão de fala com raio"),
    ("Veterano", "1 ano de conta", "Ouro", "Medalha com número '1' ou bolo"),
    ("Fundador *", "Estar entre as 500 primeiras contas confirmadas", "Ouro", "Pedra fundamental ou chave dourada"),
]

NICK_LEVELS = [
    ("1", "Cor do nick livre", "solid", "Qualquer cor sólida, escolhida na paleta.", "Conquistar 3 insígnias Bronze", "Paleta com uma gota de tinta"),
    ("2", "Nick brilhante", "glow", "Cor sólida com um brilho pequeno na mesma cor.", "Conquistar 2 insígnias Prata ou Ouro", "Gota de tinta com brilho em volta"),
    ("3", "Nick gradiente", "gradient", "Duas cores em degradê, com brilho nas duas cores. Recompensa máxima.",
     "Conquistar 2 insígnias Ouro", "Gota com degradê e brilho (do laranja ao roxo)"),
]

SUPER_LIKES = [
    ("Coração azul", "Coração azul; explosão de coraçõezinhos azuis", "Insígnia Dedo nervoso", "Coração azul"),
    ("Lupa LEAK", "Lupa na legenda; explosão de faíscas laranja", "Insígnia Furo de reportagem", "Lupa laranja da logo"),
    ("Confete", "Brilho na legenda; confete azul, laranja e menta subindo do botão", "Insígnia Coração do hotel", "Confete em pixel art"),
    ("Fundador *", "Estrela na legenda; explosão de estrelas", "Ser Fundador (500 primeiras contas)", "Coração com coroa ou chave dourada"),
]

FREE = [
    ("Foto de perfil", "JPG, PNG ou WebP até 5 MB; recortada em quadrado (320×320). Aparece no perfil, posts, comentários e cabeçalho."),
    ("Banner do perfil", "JPG, PNG ou WebP até 5 MB; recortado em 3:1 (1500×500). Fica no topo do perfil."),
    ("Curtidas normais", "Sem limite. Não tiram a super curtida do destaque."),
    ("1 troca de apelido", "Toda conta começa com uma; as extras vêm com insígnias (veja “Conta”, acima)."),
]


def on_page(canvas, doc):
    w, h = A4
    canvas.saveState()
    canvas.setFillColor(ORANGE)
    canvas.rect(0, h - 4, w, 4, stroke=0, fill=1)
    canvas.setFont("Ubuntu", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(18 * mm, 10 * mm, "Leaks é um fansite feito por fãs e não faz parte do Hubbe Hotel.")
    canvas.drawRightString(w - 18 * mm, 10 * mm, f"Página {doc.page}")
    canvas.restoreState()


def build():
    doc = SimpleDocTemplate(
        str(OUT), pagesize=A4,
        leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=18 * mm,
        title="Leaks — Insígnias e recompensas", author="Leaks",
        subject="Insígnias, níveis do nick, super curtidas e ícones a definir",
    )
    width = A4[0] - 36 * mm
    story = []

    today = date.today().strftime("%d/%m/%Y")
    logo = Image(str(LOGO), width=46 * mm, height=46 * mm * 941 / 1672)
    header = Table([[logo, [Paragraph("Insígnias e recompensas", title), Spacer(1, 3),
                            Paragraph("Tudo o que existe hoje no projeto, com o espaço reservado para cada ícone que ainda será desenhado. "
                                      f"Atualizado em {today}.", subtitle)]]],
                   colWidths=[52 * mm, width - 52 * mm])
    header.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    story += [header, Spacer(1, 6 * mm)]

    rewards_total = len(NICK_LEVELS) + len(SUPER_LIKES) + 1  # + troca extra de apelido
    icons_total = len(BADGES) + rewards_total
    summary = Table([[
        Paragraph(f"<font name='Ubuntu-Bold' size='18' color='#1268AF'>{len(BADGES)}</font><br/>insígnias", stat),
        Paragraph(f"<font name='Ubuntu-Bold' size='18' color='#1268AF'>{rewards_total}</font><br/>recompensas", stat),
        Paragraph("<font name='Ubuntu-Bold' size='18' color='#0B7046'>4</font><br/>livres para todos", stat),
        Paragraph(f"<font name='Ubuntu-Bold' size='18' color='#995900'>{icons_total}</font><br/>ícones a definir", stat),
    ]], colWidths=[width / 4] * 4)
    summary.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), ICE),
        ("LINEAFTER", (0, 0), (2, 0), 0.6, DIVIDER),
        ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("ROUNDEDCORNERS", [6, 6, 6, 6]),
    ]))
    story += [summary, Spacer(1, 4 * mm)]
    story.append(Paragraph("Onde escolher: <b>perfil › Editar perfil</b> (foto, banner, cor do nick e curtida). "
                           "Configurações guardam só os dados da conta (e-mail, apelido, senha).", small))
    story.append(Spacer(1, 6 * mm))

    # ---------- Insígnias ----------
    story.append(Paragraph("Insígnias", h2))
    story.append(Paragraph("Conquistadas participando. Publicações anônimas nunca rendem insígnia, ponto ou contador.", intro))
    rows = [[IconSlot(), Paragraph(name, cell_bold), Paragraph(how, cell), chip(tier), Paragraph(idea, cell_muted)]
            for name, how, tier, idea in BADGES]
    story.append(data_table(["Ícone", "Insígnia", "Como conquistar", "Nível", "Sugestão para o ícone"], rows,
                            [20 * mm, 32 * mm, 50 * mm, 21 * mm, width - 123 * mm]))
    story.append(Spacer(1, 2 * mm))
    story.append(Paragraph("* Existem no banco, mas a concessão automática ainda não foi feita (veja “Ainda em aberto”).", small))
    story.append(Spacer(1, 6 * mm))

    # ---------- Recompensas ----------
    story.append(Paragraph("Recompensas", h2))
    story.append(Paragraph("Não existe loja: tudo é desbloqueado participando. Nada é pago e nada é aleatório.", intro))

    # Cor do nick em 3 níveis
    story.append(Paragraph("Cor do nick — 3 níveis", h3))
    story.append(Paragraph("A pessoa escolhe a cor que quiser. O site ajusta o tom em cada tema para o nick manter contraste "
                           "mínimo de 4.5:1 (WCAG AA); o brilho usa a cor escolhida e some no modo de alto contraste.", intro))
    rows = [[IconSlot(), Paragraph(f"<b>Nível {lvl}</b><br/>{name}", cell), NickSample(kind), Paragraph(look, cell),
             Paragraph(how, cell), Paragraph(idea, cell_muted)]
            for lvl, name, kind, look, how, idea in NICK_LEVELS]
    story.append(data_table(["Ícone", "Nível", "Como aparece", "Descrição", "Como desbloquear", "Sugestão para o ícone"], rows,
                            [20 * mm, 24 * mm, 44 * mm, 34 * mm, 26 * mm, width - 148 * mm]))
    story.append(Spacer(1, 5 * mm))

    # Super curtidas
    story.append(Paragraph("Super curtidas", h3))
    story.append(Paragraph("No estilo das super reações do Discord Nitro: o botão “Super” fica ao lado do coração, o post ganha a cor do "
                           "estilo e sai uma explosão de partículas (menos de 1 s). A legenda vira “@nick deu uma super curtida”. "
                           "<b>Limite: 3 por dia</b> (vira à meia-noite de Brasília), uma por post. Só outra super curtida tira a atual do destaque.",
                           intro))
    rows = [[IconSlot(), Paragraph(name, cell_bold), Paragraph(effect, cell), Paragraph(how, cell), Paragraph(idea, cell_muted)]
            for name, effect, how, idea in SUPER_LIKES]
    story.append(data_table(["Ícone", "Estilo", "Efeito", "Como desbloquear", "Sugestão para o ícone"], rows,
                            [20 * mm, 28 * mm, 52 * mm, 38 * mm, width - 138 * mm]))
    story.append(Spacer(1, 5 * mm))

    # Conta
    story.append(Paragraph("Conta", h3))
    rows = [[IconSlot(), Paragraph("Troca extra de apelido", cell_bold), Paragraph("Uma a cada insígnia Prata ou Ouro", cell),
             Paragraph("Etiqueta de nome com setas de troca", cell_muted)]]
    story.append(data_table(["Ícone", "Recompensa", "Como desbloquear", "Sugestão para o ícone"], rows,
                            [20 * mm, 44 * mm, 56 * mm, width - 120 * mm]))
    story.append(Spacer(1, 2 * mm))
    story.append(Paragraph("Admins e editores têm cor e selo próprios (“Equipe Leaks” / “Editor”), que ninguém desbloqueia.", small))
    story.append(Spacer(1, 6 * mm))

    # ---------- Livre para todos ----------
    rows = [[chip("Livre"), Paragraph(name, cell_bold), Paragraph(desc, cell)] for name, desc in FREE]
    story.append(KeepTogether([
        Paragraph("Livre para todos (sem insígnia)", h2),
        Paragraph("Personalização básica que qualquer conta usa desde o primeiro dia.", intro),
        data_table(["", "O quê", "Detalhes"], rows, [22 * mm, 38 * mm, width - 60 * mm]),
    ]))
    story.append(Spacer(1, 6 * mm))

    # ---------- Regras ----------
    rules = [
        "Publicações anônimas nunca rendem insígnia, ponto nem contador.",
        "Curtir e descurtir o mesmo post conta uma vez; curtir de novo só vale depois de 10 minutos.",
        "Comentários com menos de 10 caracteres, repetidos ou removidos não contam.",
        "Por dia, contam no máximo 50 comentários e 200 curtidas.",
        "Contas com menos de 24 horas não acumulam progresso.",
        "Conta suspensa ou banida não ganha nada; banimento por farm retira as insígnias ganhas com ele.",
        "Super curtidas: 3 por dia e uma por post; o banco trava cliques simultâneos para ninguém passar do limite.",
    ]
    story.append(KeepTogether([Paragraph("Regras contra farm", h2), Spacer(1, 1 * mm)] + bullets(rules)))
    story.append(Spacer(1, 6 * mm))

    # ---------- Para o design dos ícones ----------
    guide = [
        "Estilo pixel art, como a logo do Leaks e os mobis do hotel.",
        "Entregar em SVG ou PNG 128×128 px (o site gera 32/64 px); legível a 32 px.",
        "O nível precisa aparecer além da cor (moldura ou detalhe diferente para Bronze, Prata e Ouro), por acessibilidade.",
        "Os 3 níveis do nick devem ser fáceis de diferenciar entre si (sólido, com brilho, degradê com brilho).",
        "Funcionar sobre fundo preto (#020202) e sobre fundo claro (#EEF3F9).",
        "As sugestões das tabelas são ideias de partida, não decisões.",
    ]
    story.append(KeepTogether([Paragraph("Orientações para quem for desenhar os ícones", h2), Spacer(1, 1 * mm)] + bullets(guide, "#F7A21B")))
    story.append(Spacer(1, 6 * mm))

    pending = [
        "Confirmar as regras de desbloqueio da cor do nick (3 Bronze / 2 Prata ou Ouro / 2 Ouro): foram propostas, não decididas.",
        "Concessão automática de Verificado (depende do vínculo com o Hubbe) e de Fundador (contagem das 500 primeiras contas); "
        "sem Fundador, a super curtida Fundador também fica sem dono.",
        "Registro de dias seguidos de acesso, necessário para “Sempre por aqui”.",
        "Retirada automática das insígnias ganhas com farm (o campo já existe no banco).",
        "No site de teste (dados de exemplo) as curtidas liberam por quantidade de insígnias; no banco real, pela insígnia certa da tabela.",
        "Recém-chegado ainda não é dada automaticamente na confirmação do e-mail.",
        "<b>Punições</b> (advertir, suspender, banir) também estão em aberto: a escada da página de regras é provisória. "
        "Lista completa de perguntas em docs/em-aberto.md.",
    ]
    story.append(KeepTogether([Paragraph("Ainda em aberto", h2), Spacer(1, 1 * mm)] + bullets(pending, "#995900")))

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)


build()
print(OUT)
