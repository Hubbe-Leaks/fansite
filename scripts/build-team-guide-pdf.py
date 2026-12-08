"""Gera o PDF "Leaks — Guia da equipe" (docs/guia-da-equipe.pdf): contas de teste, insígnias, recompensas e painel.

Uso (na raiz do projeto, com `pip install reportlab`):
    python scripts/build-team-guide-pdf.py docs/guia-da-equipe.pdf ../logo/LeaksLogo.png

As contas de teste saíram da tela de login e ficam só aqui. Quando mudar o seed, as insígnias ou o painel, atualize as
listas abaixo e gere de novo. Mesmo visual de scripts/build-badges-pdf.py.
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
from reportlab.platypus import Image, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

HERE = Path(__file__).parent
OUT = Path(sys.argv[1])
LOGO = Path(sys.argv[2])

pdfmetrics.registerFont(TTFont("Ubuntu", str(HERE / "fonts" / "Ubuntu-Regular.ttf")))
pdfmetrics.registerFont(TTFont("Ubuntu-Bold", str(HERE / "fonts" / "Ubuntu-Bold.ttf")))
pdfmetrics.registerFontFamily("Ubuntu", normal="Ubuntu", bold="Ubuntu-Bold", italic="Ubuntu", boldItalic="Ubuntu-Bold")

# Paleta do tema claro do site
NAVY = colors.HexColor("#103B5D")
BLUE = colors.HexColor("#1268AF")
ORANGE = colors.HexColor("#F7A21B")
MUTED = colors.HexColor("#4A6280")
DIVIDER = colors.HexColor("#D3DEEA")
ICE = colors.HexColor("#EEF3F9")
ZEBRA = colors.HexColor("#F7FAFD")
WARN_BG = colors.HexColor("#FFF4E0")
WARN_TEXT = colors.HexColor("#995900")
WHITE = colors.white
CHIPS = {
    "Bronze": (colors.HexColor("#8A4B1C"), colors.HexColor("#F6E7DA")),
    "Prata": (colors.HexColor("#4A5563"), colors.HexColor("#ECEFF3")),
    "Ouro": (colors.HexColor("#7A5A00"), colors.HexColor("#FBF0C9")),
    "Automática": (colors.HexColor("#0B7046"), colors.HexColor("#E2F7EC")),
    "Pendente": (WARN_TEXT, WARN_BG),
    "Conta oficial": (colors.HexColor("#7B3FD1"), colors.HexColor("#F0E8FC")),
    "Admin": (BLUE, colors.HexColor("#E3EEFA")),
    "Editor": (colors.HexColor("#0B7046"), colors.HexColor("#E2F7EC")),
    "Membro": (colors.HexColor("#4A5563"), colors.HexColor("#ECEFF3")),
    "Todos": (colors.HexColor("#0B7046"), colors.HexColor("#E2F7EC")),
}

title = ParagraphStyle("title", fontName="Ubuntu-Bold", fontSize=24, leading=28, textColor=NAVY)
subtitle = ParagraphStyle("subtitle", fontName="Ubuntu", fontSize=10.5, leading=15, textColor=MUTED)
h2 = ParagraphStyle("h2", fontName="Ubuntu-Bold", fontSize=15, leading=19, textColor=NAVY, spaceBefore=4, spaceAfter=2, keepWithNext=1)
h3 = ParagraphStyle("h3", fontName="Ubuntu-Bold", fontSize=11.5, leading=15, textColor=BLUE, spaceBefore=2, spaceAfter=1, keepWithNext=1)
body = ParagraphStyle("body", fontName="Ubuntu", fontSize=9.5, leading=13.5, textColor=NAVY)
small = ParagraphStyle("small", fontName="Ubuntu", fontSize=8.5, leading=12, textColor=MUTED)
intro = ParagraphStyle("intro", parent=small, spaceAfter=6)
cell = ParagraphStyle("cell", fontName="Ubuntu", fontSize=9, leading=12, textColor=NAVY)
cell_bold = ParagraphStyle("cell_bold", parent=cell, fontName="Ubuntu-Bold")
cell_mono = ParagraphStyle("cell_mono", parent=cell, fontName="Ubuntu-Bold", textColor=BLUE)
cell_muted = ParagraphStyle("cell_muted", parent=cell, fontSize=8.5, leading=11.5, textColor=MUTED)
head = ParagraphStyle("head", fontName="Ubuntu-Bold", fontSize=8.5, leading=11, textColor=WHITE)
chip_style = ParagraphStyle("chip", fontName="Ubuntu-Bold", fontSize=8, leading=10, alignment=TA_CENTER)
callout_style = ParagraphStyle("callout", parent=body, textColor=NAVY)


def chip(name, width=20 * mm):
    fg, bg = CHIPS[name]
    t = Table([[Paragraph(name, ParagraphStyle("c", parent=chip_style, textColor=fg))]], colWidths=[width], rowHeights=[6 * mm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("BOX", (0, 0), (-1, -1), 0.6, fg),
        ("ROUNDEDCORNERS", [3, 3, 3, 3]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ("LEFTPADDING", (0, 0), (-1, -1), 2),
        ("RIGHTPADDING", (0, 0), (-1, -1), 2),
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


def callout(text, width, bg=WARN_BG, bar=ORANGE):
    t = Table([[Paragraph(text, callout_style)]], colWidths=[width])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("LINEBEFORE", (0, 0), (0, -1), 3, bar),
        ("TOPPADDING", (0, 0), (-1, -1), 7),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    return t


def bullets(items, color="#1268AF"):
    return [Paragraph(f"<font color='{color}'>•</font>&nbsp;&nbsp;{item}", body) for item in items]


# ---------------------------------------------------------------------------
# Dados (fonte: supabase/seed.sql, src/app/actions/auth.ts e supabase/migrations/0001_init.sql)
# ---------------------------------------------------------------------------
SEED_ACCOUNTS = [
    ("admin@leaks.com", "Leaks", "Conta oficial", "Dona do site: tudo do admin + Posts LEAK e Equipe."),
    ("editor@leaks.com", "DudaEditora", "Editor", "Modera a fila e as denúncias."),
    ("rafa@leaks.com", "Rafa.Raros", "Membro", "Várias insígnias e curtida Coração azul."),
    ("bia@leaks.com", "BiaFofoca", "Membro", "Insígnias Bronze e Prata, nick menta."),
    ("lucas@leaks.com", "lucas_bug", "Membro", "Conta quase nova: só Recém-chegado."),
    ("solido@leaks.com", "Mari.Cores", "Membro", "Nick nível 1: cor sólida livre."),
    ("brilho@leaks.com", "Nina.Brilho", "Membro", "Nick nível 2: brilhante."),
    ("gradiente@leaks.com", "LendaDoHotel", "Membro", "Nick nível 3: gradiente (recompensa máxima)."),
]

MOCK_ACCOUNTS = [
    ("admin@…", "Leaks (conta oficial)"),
    ("editor@…", "DudaEditora (editor)"),
    ("solido@…", "Mari.Cores (cor sólida)"),
    ("brilho@…", "Nina.Brilho (nick brilhante)"),
    ("gradiente@…", "LendaDoHotel (nick gradiente)"),
    ("qualquer outro e-mail", "Rafa.Raros (membro)"),
]

# (nome, como conquistar, nível, automática?)
BADGES = [
    ("Primeira palavra", "Primeiro comentário aprovado", "Bronze", True),
    ("Repórter", "Primeira publicação com perfil aprovada", "Bronze", True),
    ("Dedo nervoso", "100 curtidas dadas", "Bronze", True),
    ("Furo de reportagem", "Um dos 10 primeiros comentários num post LEAK", "Bronze", True),
    ("Recém-chegado", "Criar conta", "Bronze", False),
    ("Verificado", "Vincular a conta do hotel (integração em breve)", "Bronze", False),
    ("Fofoqueiro", "50 comentários", "Prata", True),
    ("Popular", "100 curtidas recebidas nos seus comentários", "Prata", True),
    ("Correspondente", "20 publicações com perfil aprovadas", "Prata", True),
    ("Coração do hotel", "1.000 curtidas dadas", "Prata", True),
    ("Sempre por aqui", "Entrar no site 30 dias seguidos", "Prata", False),
    ("Língua afiada", "500 comentários", "Ouro", True),
    ("Veterano", "1 ano de conta", "Ouro", True),
    ("Fundador", "Estar entre as 500 primeiras contas", "Ouro", False),
]

NICK_LEVELS = [
    ("Nível 1 — Cor do nick livre", "Qualquer cor sólida, escolhida na paleta.", "3 insígnias Bronze"),
    ("Nível 2 — Nick brilhante", "Cor sólida com um brilho na mesma cor.", "2 insígnias Prata ou Ouro"),
    ("Nível 3 — Nick gradiente", "Duas cores em degradê, com brilho. Recompensa máxima.", "2 insígnias Ouro"),
]

LIKE_STYLES = [
    ("Coração azul", "Insígnia Dedo nervoso"),
    ("Lupa LEAK", "Insígnia Furo de reportagem"),
    ("Confete", "Insígnia Coração do hotel"),
    ("Fundador", "Insígnia Fundador (ainda sem concessão automática)"),
]

PANEL_SECTIONS = [
    ("Fila de publicações", "Todos",
     "Cada publicação passa por Nova › Em análise › Aprovada ou Reprovada. Botões: <b>Aprovar</b>, <b>Aprovar com ajustes</b> "
     "(corrige só a digitação, sem mudar o sentido) e <b>Reprovar</b>, escolhendo o motivo. Dá para <b>desfazer</b> a decisão em até "
     "10 minutos (só quem decidiu). Nas anônimas ninguém vê o autor: o dado não existe."),
    ("Denúncias", "Todos",
     "Comentários com 3 denúncias ficam escondidos até a equipe revisar. Botões: <b>Remover comentário</b> ou <b>Restaurar</b>. "
     "Quem denunciou nunca aparece para o denunciado."),
    ("Registro", "Todos",
     "Histórico de quem aprovou, apagou, puniu, baniu ou mudou o acesso da equipe, e quando. Publicações anônimas aparecem sem autor."),
    ("Posts LEAK", "Conta oficial",
     "Publica pelo perfil Leaks com o selo LEAK: manchete, texto, imagens e categoria. Opções: <b>Publicar em</b> (agendar; vazio = agora), "
     "<b>Teaser</b> (imagem desfocada com contagem regressiva até a revelação) e <b>data no calendário</b> da home, que só aparece "
     "depois da revelação."),
    ("Equipe", "Conta oficial",
     "Busca pelo apelido e dá acesso de <b>Editor</b> ou <b>Admin</b>, troca o papel de quem já está na equipe ou retira o acesso. "
     "Toda mudança pede confirmação e fica no Registro. O banco confere de novo que quem pediu é a conta oficial."),
]

REJECTION_REASONS = ["Dados pessoais expostos", "Ofensa ou assédio", "Spam", "Fora do tema", "Imagem ilegível"]

# (o que pode fazer, editor, admin, conta oficial)
PERMISSIONS = [
    ("Aprovar, ajustar e reprovar publicações", True, True, True),
    ("Resolver denúncias de comentários", True, True, True),
    ("Ver o Registro de ações", True, True, True),
    ("Cuidar do calendário", True, True, True),
    ("Aplicar aviso, advertência e suspensão", True, True, True),
    ("Banir contas", False, True, True),
    ("Apagar publicações e gerenciar perfis", False, True, True),
    ("Publicar posts LEAK", False, False, True),
    ("Dar, trocar e retirar acesso da equipe", False, False, True),
]


def on_page(canvas, doc):
    w, h = A4
    canvas.saveState()
    canvas.setFillColor(ORANGE)
    canvas.rect(0, h - 4, w, 4, stroke=0, fill=1)
    canvas.setFont("Ubuntu", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(18 * mm, 10 * mm, "Uso interno da equipe Leaks. Não compartilhe fora da equipe.")
    canvas.drawRightString(w - 18 * mm, 10 * mm, f"Página {doc.page}")
    canvas.restoreState()


def build():
    doc = SimpleDocTemplate(
        str(OUT), pagesize=A4,
        leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=18 * mm,
        title="Leaks — Guia da equipe", author="Leaks",
        subject="Contas de teste, insígnias, recompensas e painel da equipe",
    )
    width = A4[0] - 36 * mm
    story = []

    today = date.today().strftime("%d/%m/%Y")
    logo = Image(str(LOGO), width=46 * mm, height=46 * mm * 941 / 1672)
    header = Table([[logo, [Paragraph("Guia da equipe", title), Spacer(1, 3),
                            Paragraph("Contas de teste, como funcionam as insígnias e recompensas e o que dá para fazer no painel. "
                                      f"Atualizado em {today}.", subtitle)]]],
                   colWidths=[52 * mm, width - 52 * mm])
    header.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    story += [header, Spacer(1, 6 * mm)]

    # ---------- 1. Contas de teste ----------
    story.append(Paragraph("1. Contas de teste", h2))
    story.append(Paragraph("Essas contas saíram da tela de login e ficam só neste guia.", intro))
    story.append(callout(
        "<b>Só existem no ambiente de teste.</b> Elas são criadas pelo <b>supabase/seed.sql</b> no Supabase local (Docker) e "
        "<b>nunca</b> devem ir para produção: a senha é pública. No site publicado, as contas são criadas pelo cadastro normal.",
        width))
    story.append(Spacer(1, 4 * mm))

    story.append(Paragraph("Banco local (Supabase no Docker) — senha de todas: <font color='#1268AF'>leaks123</font>", h3))
    rows = [[Paragraph(email, cell_mono), Paragraph(nick, cell_bold), chip(role, 24 * mm), Paragraph(note, cell_muted)]
            for email, nick, role, note in SEED_ACCOUNTS]
    story.append(data_table(["E-mail", "Apelido", "Papel", "O que dá para testar"], rows,
                            [42 * mm, 30 * mm, 28 * mm, width - 100 * mm]))
    story.append(Spacer(1, 5 * mm))

    rows = [[Paragraph(email, cell_mono), Paragraph(who, cell)] for email, who in MOCK_ACCOUNTS]
    story.append(KeepTogether([
        Paragraph("Modo de exemplo (sem banco, dados fictícios)", h3),
        Paragraph("Quando o site roda sem Supabase (LEAKS_DATA_SOURCE diferente de supabase), o login aceita <b>qualquer senha com 8 "
                  "caracteres ou mais</b> e escolhe a conta pelo começo do e-mail. Esse modo nunca funciona no site publicado.", intro),
        data_table(["E-mail começando com", "Entra como"], rows, [60 * mm, width - 60 * mm]),
    ]))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph("A conta oficial (dona do site) é o perfil <b>Leaks</b>. Em produção, essa marca só é dada pelo servidor "
                           "(SQL no painel do Supabase), nunca pela tela.", small))

    # ---------- 2. Insígnias ----------
    story.append(PageBreak())
    story.append(Paragraph("2. Como ganhar insígnias", h2))
    story.append(Paragraph("Conquistadas participando, com o perfil. Nada é pago e nada é aleatório. O banco recalcula o progresso "
                           "sozinho a cada comentário, curtida e publicação aprovada.", intro))
    rows = [[Paragraph(name, cell_bold), Paragraph(how, cell), chip(tier, 16 * mm), chip("Automática" if auto else "Pendente", 22 * mm)]
            for name, how, tier, auto in BADGES]
    story.append(data_table(["Insígnia", "Como conquistar", "Nível", "Concessão"], rows,
                            [38 * mm, width - 92 * mm, 24 * mm, 30 * mm]))
    story.append(Spacer(1, 2 * mm))
    story.append(Paragraph("<b>Pendente</b>: a insígnia existe no banco, mas ainda não é dada automaticamente. A regra está em aberto "
                           "(docs/em-aberto.md): Recém-chegado, Verificado (depende da integração com o hotel), Sempre por aqui "
                           "(falta registrar os dias seguidos de acesso) e Fundador (falta a contagem das 500 primeiras contas).", small))
    story.append(Spacer(1, 5 * mm))

    rules = [
        "Publicações anônimas nunca rendem insígnia, ponto nem contador.",
        "Curtir e descurtir o mesmo post conta uma vez.",
        "Comentários com menos de 10 caracteres, repetidos ou removidos não contam.",
        "Por dia, contam no máximo 50 comentários e 200 curtidas.",
        "Contas com menos de 24 horas não acumulam progresso.",
        "Conta suspensa ou banida não ganha nada; banimento por farm retira as insígnias ganhas com ele.",
    ]
    story.append(KeepTogether([Paragraph("Regras contra farm", h3), Spacer(1, 1 * mm)] + bullets(rules)))

    # ---------- 3. Recompensas ----------
    story.append(PageBreak())
    story.append(Paragraph("3. Recompensas", h2))
    story.append(Paragraph("Não existe loja: as insígnias liberam as recompensas na hora. A pessoa escolhe em "
                           "<b>perfil › Editar perfil</b>.", intro))
    rows = [[Paragraph(name, cell_bold), Paragraph(look, cell), Paragraph(how, cell)] for name, look, how in NICK_LEVELS]
    story.append(KeepTogether([
        Paragraph("Cor do nick (3 níveis)", h3),
        data_table(["Nível", "Como aparece", "Como desbloquear"], rows, [52 * mm, width - 104 * mm, 52 * mm]),
    ]))
    story.append(Spacer(1, 4 * mm))
    rows = [[Paragraph(name, cell_bold), Paragraph(how, cell)] for name, how in LIKE_STYLES]
    story.append(KeepTogether([
        Paragraph("Estilos de curtida", h3),
        data_table(["Estilo", "Como desbloquear"], rows, [52 * mm, width - 52 * mm]),
        Spacer(1, 2 * mm),
        Paragraph("As super curtidas (3 por dia) estão desligadas por enquanto e voltam numa versão mais elaborada.", small),
    ]))
    story.append(Spacer(1, 4 * mm))
    story.append(KeepTogether([
        Paragraph("Outras", h3),
        *bullets([
            "<b>Troca extra de apelido:</b> toda conta começa com uma troca; cada insígnia Prata ou Ouro libera mais uma.",
            "<b>Livre para todos:</b> foto de perfil, banner e curtidas normais, sem limite.",
            "<b>Equipe:</b> admins e editores têm cor e selo próprios, que ninguém desbloqueia.",
        ]),
    ]))

    # ---------- 4. Painel ----------
    story.append(Spacer(1, 8 * mm))
    story.append(Paragraph("4. Painel da equipe", h2))
    story.append(Paragraph("Fica em <b>/panel</b> e aparece no menu para editores e admins. Quem não é da equipe é mandado para a home. "
                           "No topo do painel aparece o seu papel (“Você está como…”).", intro))
    rows = [[Paragraph(name, cell_bold), chip(who, 24 * mm), Paragraph(desc, cell)] for name, who, desc in PANEL_SECTIONS]
    story.append(data_table(["Seção", "Quem vê", "O que faz"], rows, [32 * mm, 30 * mm, width - 62 * mm]))
    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph("<b>Motivos de reprovação:</b> " + ", ".join(REJECTION_REASONS) + ". Com perfil, o autor recebe o motivo "
                           "por notificação; no anônimo, o resultado aparece só pelo código de acompanhamento.", small))
    story.append(Spacer(1, 6 * mm))

    yes = Paragraph("<font color='#0B7046'><b>Sim</b></font>", ParagraphStyle("y", parent=cell, alignment=TA_CENTER))
    no = Paragraph("<font color='#4A6280'>—</font>", ParagraphStyle("n", parent=cell, alignment=TA_CENTER))
    rows = [[Paragraph(what, cell), yes if e else no, yes if a else no, yes if o else no] for what, e, a, o in PERMISSIONS]
    story.append(KeepTogether([
        Paragraph("Quem pode o quê", h3),
        Paragraph("Mesmas permissões do banco: mesmo que alguém mexa no navegador, o Supabase recusa o que o papel não permite.", intro),
        data_table(["Ação", "Editor", "Admin", "Conta oficial"], rows, [width - 84 * mm, 28 * mm, 28 * mm, 28 * mm]),
    ]))
    story.append(Spacer(1, 6 * mm))

    pending = [
        "<b>Punições</b> (aviso, advertência, suspensão, banimento): o banco já aceita, mas ainda não há tela no painel; "
        "a escada de punições está em aberto.",
        "<b>Editor de imagem</b> na fila (desfocar nomes e cortar imagem) entra numa próxima etapa.",
        "<b>Integração com o hotel</b> (vincular conta e insígnia Verificado) está pausada; nas Configurações aparece “Em breve”.",
    ]
    story.append(KeepTogether([Paragraph("Ainda em aberto no painel", h3), Spacer(1, 1 * mm)] + bullets(pending, "#995900")))

    doc.build(story, onFirstPage=on_page, onLaterPages=on_page)


build()
print(OUT)
