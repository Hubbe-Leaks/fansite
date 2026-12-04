"""Gera o PDF "Leaks — Integração com a API do Hubbe" (docs/integracao-hubbe.pdf).

Uso (na raiz do projeto, com `pip install reportlab`):
    python scripts/build-hubbe-pdf.py docs/integracao-hubbe.pdf ../logo/LeaksLogo.png

Público: a equipe do Leaks e quem vai conseguir as informações com o Hubbe (não precisa ser da área técnica).
Situação: plano PAUSADO até chegarem as informações da seção "O que falta".
Obs.: a fonte Ubuntu não tem setas (→); use "›".
"""
import sys
from datetime import date
from pathlib import Path

from reportlab.lib import colors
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
DOC_TITLE = "Leaks — Integração com a API do Hubbe"

pdfmetrics.registerFont(TTFont("Ubuntu", str(HERE / "fonts" / "Ubuntu-Regular.ttf")))
pdfmetrics.registerFont(TTFont("Ubuntu-Bold", str(HERE / "fonts" / "Ubuntu-Bold.ttf")))
pdfmetrics.registerFontFamily("Ubuntu", normal="Ubuntu", bold="Ubuntu-Bold", italic="Ubuntu", boldItalic="Ubuntu-Bold")

NAVY = colors.HexColor("#103B5D")
BLUE = colors.HexColor("#1268AF")
ORANGE = colors.HexColor("#F7A21B")
GREEN = colors.HexColor("#0B7046")
RED = colors.HexColor("#B3261E")
MUTED = colors.HexColor("#4A6280")
DIVIDER = colors.HexColor("#D3DEEA")
ICE = colors.HexColor("#EEF3F9")
ZEBRA = colors.HexColor("#F7FAFD")
CREAM = colors.HexColor("#FDF1E0")
WHITE = colors.white

title = ParagraphStyle("title", fontName="Ubuntu-Bold", fontSize=23, leading=27, textColor=NAVY)
subtitle = ParagraphStyle("subtitle", fontName="Ubuntu", fontSize=10.5, leading=15, textColor=MUTED)
h2 = ParagraphStyle("h2", fontName="Ubuntu-Bold", fontSize=15, leading=19, textColor=NAVY, spaceBefore=6, spaceAfter=4, keepWithNext=1)
h3 = ParagraphStyle("h3", fontName="Ubuntu-Bold", fontSize=11.5, leading=15, textColor=BLUE, spaceBefore=4, spaceAfter=2, keepWithNext=1)
body = ParagraphStyle("body", fontName="Ubuntu", fontSize=10, leading=14.5, textColor=NAVY, spaceAfter=4)
small = ParagraphStyle("small", fontName="Ubuntu", fontSize=8.5, leading=12, textColor=MUTED)
cell = ParagraphStyle("cell", fontName="Ubuntu", fontSize=9, leading=12.5, textColor=NAVY)
cell_bold = ParagraphStyle("cell_bold", parent=cell, fontName="Ubuntu-Bold")
cell_mono = ParagraphStyle("cell_mono", parent=cell, fontName="Courier-Bold", fontSize=8.5)
head = ParagraphStyle("head", fontName="Ubuntu-Bold", fontSize=8.5, leading=11, textColor=WHITE)
step_num = ParagraphStyle("step_num", fontName="Ubuntu-Bold", fontSize=13, leading=15, textColor=WHITE, alignment=1)


def bullets(items, color="#1268AF"):
    return [Paragraph(f"<font color='{color}'>•</font>&nbsp;&nbsp;{item}", body) for item in items]


def box(flowables, bg=ICE, border=None, width=None):
    t = Table([[flowables]], colWidths=[width])
    style = [
        ("BACKGROUND", (0, 0), (-1, -1), bg),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("ROUNDEDCORNERS", [6, 6, 6, 6]),
    ]
    if border:
        style.append(("LINEBEFORE", (0, 0), (0, -1), 4, border))
    t.setStyle(TableStyle(style))
    return t


def data_table(header, rows, widths):
    data = [[Paragraph(h, head) for h in header]] + rows
    t = Table(data, colWidths=widths, repeatRows=1)
    style = [
        ("BACKGROUND", (0, 0), (-1, 0), NAVY),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW", (0, 1), (-1, -1), 0.5, DIVIDER),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
    ]
    for i in range(2, len(data), 2):
        style.append(("BACKGROUND", (0, i), (-1, i), ZEBRA))
    t.setStyle(TableStyle(style))
    return t


def step(number, heading, content, width):
    num = Table([[Paragraph(str(number), step_num)]], colWidths=[9 * mm], rowHeights=[9 * mm])
    num.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), BLUE),
        ("ROUNDEDCORNERS", [13, 13, 13, 13]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
    ]))
    t = Table([[num, [Paragraph(heading, h3)] + content]], colWidths=[13 * mm, width - 13 * mm])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
    ]))
    return KeepTogether([t, Spacer(1, 3 * mm)])


class CheckBox(Flowable):
    def __init__(self, size=4.2 * mm):
        super().__init__()
        self.size = size

    def wrap(self, *_):
        return self.size, self.size

    def draw(self):
        self.canv.setStrokeColor(BLUE)
        self.canv.setLineWidth(1)
        self.canv.roundRect(0, 0, self.size, self.size, 1, stroke=1, fill=0)


def on_page(canvas, doc):
    w, h = A4
    canvas.saveState()
    canvas.setFillColor(ORANGE)
    canvas.rect(0, h - 4, w, 4, stroke=0, fill=1)
    canvas.setFont("Ubuntu", 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(18 * mm, 10 * mm, DOC_TITLE)
    canvas.drawRightString(w - 18 * mm, 10 * mm, f"Página {doc.page}")
    canvas.restoreState()


def status(text, color):
    return Paragraph(f"<font color='{color}'><b>{text}</b></font>", cell)


def build():
    doc = SimpleDocTemplate(
        str(OUT), pagesize=A4,
        leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=18 * mm,
        title=DOC_TITLE, author="Leaks",
        subject="Plano de verificação de conta Hubbe, conquistas e visual no perfil",
    )
    W = A4[0] - 36 * mm
    s = []
    today = date.today().strftime("%d/%m/%Y")

    # ---------- Capa ----------
    logo = Image(str(LOGO), width=46 * mm, height=46 * mm * 941 / 1672)
    header = Table([[logo, [Paragraph("Integração com a API do Hubbe", title), Spacer(1, 3),
                            Paragraph("Plano para verificar a conta do Hubbe, mostrar emblemas e o visual (boneco) no perfil. "
                                      f"Atualizado em {today}.", subtitle)]]],
                   colWidths=[52 * mm, W - 52 * mm])
    header.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    s += [header, Spacer(1, 5 * mm)]

    s.append(box([
        Paragraph("<b>Situação: PAUSADO</b>", ParagraphStyle("st", parent=body, fontSize=11)),
        Paragraph("Nada disto foi implementado ainda. O trabalho começa quando as informações da seção "
                  "<b>“O que falta para começar”</b> estiverem em mãos. Já temos o token de acesso à API.", body),
    ], bg=CREAM, border=ORANGE, width=W))
    s.append(Spacer(1, 4 * mm))

    s.append(box([
        Paragraph("<b>Resumo em 30 segundos</b>", ParagraphStyle("b", parent=body, fontSize=11)),
        *bullets([
            "A pessoa liga a conta do Leaks à conta do Hubbe colocando um <b>código temporário na missão</b> do Hubbe.",
            "Depois de verificada, o perfil mostra o selo <b>Conta Hubbe verificada</b>, o <b>boneco</b> e os <b>emblemas</b>.",
            "O token da API fica <b>só no servidor</b>. Ninguém que visita o site consegue vê-lo.",
            "Custo: <b>zero</b>, desde que o Hubbe confirme que o token é gratuito e sem cobrança por consulta.",
        ]),
    ], width=W))
    s.append(Spacer(1, 5 * mm))

    # ---------- O que a API oferece ----------
    s.append(Paragraph("O que a API do Hubbe oferece", h2))
    s.append(Paragraph("Documentação: <b>https://api.hubbe.biz</b>. Todas as consultas exigem o token no cabeçalho "
                       "<i>Authorization</i>. Limite observado: <b>250 consultas</b> por período (provavelmente por minuto). "
                       "A API aceita chamadas de outros sites (CORS liberado), mas vamos chamar sempre pelo servidor.", body))
    GREEN_HEX, ORANGE_HEX = "#0B7046", "#995900"
    rows = [
        [Paragraph("Dados do usuário", cell_bold), Paragraph("GET /users/{nickname}", cell_mono),
         Paragraph("id, nick, missão (<i>motto</i>), online, código do visual (<i>figure</i>), emblemas e emblemas em uso.", cell),
         status("Disponível", GREEN_HEX)],
        [Paragraph("Verificar dono da conta", cell_bold), Paragraph("—", cell_mono),
         Paragraph("Não há login nem OAuth. Faremos pela missão (veja o fluxo abaixo).", cell),
         status("Contornado", ORANGE_HEX)],
        [Paragraph("Conquistas", cell_bold), Paragraph("—", cell_mono),
         Paragraph("Não existe consulta de conquistas por usuário. Os pontos de conquista só aparecem no ranking dos primeiros. "
                   "Por usuário existem os <b>emblemas</b>.", cell),
         status("Limitado", ORANGE_HEX)],
        [Paragraph("Visual (boneco)", cell_bold), Paragraph("—", cell_mono),
         Paragraph("A API devolve só o código do visual. Falta o endereço do gerador de imagem do Hubbe.", cell),
         status("Falta info", ORANGE_HEX)],
        [Paragraph("Emblemas", cell_bold), Paragraph("GET /badges/{codigo}", cell_mono),
         Paragraph("O usuário traz emblemas como <b>números</b>; a consulta de emblemas usa <b>códigos em texto</b>. "
                   "Precisa ser testado com o token. Falta o endereço das imagens.", cell),
         status("Falta info", ORANGE_HEX)],
    ]
    s.append(data_table(["Item", "Consulta", "O que traz", "Situação"], rows, [30 * mm, 38 * mm, W - 92 * mm, 24 * mm]))
    s.append(Spacer(1, 5 * mm))

    # ---------- Fluxo ----------
    s.append(Paragraph("Como a pessoa verifica a conta", h2))
    s.append(Paragraph("A verificação fica no perfil do Leaks, em uma área “Conta do Hubbe”.", body))
    s.append(step(1, "Informar o nick do Hubbe", [
        Paragraph("A pessoa, já logada no Leaks, digita o nick que usa no Hubbe. O site confere se a conta existe.", body),
    ], W))
    s.append(step(2, "Receber um código temporário", [
        Paragraph("O site gera um código único, por exemplo <b>LEAKS-7K2Q</b>, válido por <b>15 minutos</b>, com botão de copiar.", body),
    ], W))
    s.append(step(3, "Colocar o código na missão do Hubbe", [
        Paragraph("Dentro do Hubbe, a pessoa cola o código na missão (o texto que aparece no perfil dela) e volta ao Leaks.", body),
    ], W))
    s.append(step(4, "Clicar em “Verificar”", [
        Paragraph("O servidor do Leaks consulta a API e confere se o código está na missão. Se estiver, a conta é ligada. "
                  "Se não, aparece uma mensagem clara do que fazer (ex.: “Ainda não encontramos o código na sua missão. "
                  "Pode levar alguns segundos para atualizar.”).", body),
    ], W))
    s.append(step(5, "Pronto: perfil verificado", [
        *bullets([
            "Selo <b>Conta Hubbe verificada</b> ao lado do nick.",
            "Boneco (visual atual) e emblemas aparecem no perfil.",
            "A pessoa já pode tirar o código da missão.",
            "Também pode <b>desligar</b> a conta do Hubbe quando quiser, nas configurações.",
        ]),
    ], W))

    # ---------- Regras ----------
    s.append(Paragraph("Regras de segurança e privacidade", h2))
    s += bullets([
        "Guardamos o <b>id</b> da conta do Hubbe, não só o nick: se a pessoa trocar de nick no Hubbe, o vínculo continua valendo.",
        "<b>Uma conta do Hubbe só pode estar ligada a uma conta do Leaks.</b> Ninguém consegue se passar por outra pessoa.",
        "O código expira em 15 minutos e só vale uma vez. Há limite de tentativas para evitar abuso.",
        "O token fica em variável de ambiente no servidor (<i>HUBBE_API_TOKEN</i>), nunca no código público nem no navegador.",
        "A API também devolve o <b>ID do Discord</b> e a <b>lista de amigos</b>. <b>Não guardamos nem mostramos</b> esses dados.",
        "Os dados do Hubbe ficam em cache por cerca de <b>10 minutos</b>, para respeitar o limite de 250 consultas e deixar o perfil rápido.",
        "Se a API do Hubbe cair, o perfil continua abrindo normalmente, só sem o boneco e os emblemas naquele momento.",
    ])
    s.append(Spacer(1, 4 * mm))

    # ---------- Ligação com insígnias ----------
    s.append(Paragraph("Ligação com as insígnias do Leaks", h2))
    s.append(Paragraph("A insígnia <b>Verificado</b> (já prevista em <i>docs/insignias-e-recompensas.pdf</i>) depende deste vínculo. "
                       "Quando a integração estiver pronta, ela pode ser concedida automaticamente ao verificar a conta. "
                       "As regras de insígnias continuam em aberto e serão confirmadas junto com a equipe.", body))
    s.append(Spacer(1, 4 * mm))

    # ---------- O que falta ----------
    s.append(Paragraph("O que falta para começar", h2))
    s.append(Paragraph("Quem tiver contato com o Hubbe pode ajudar com os itens 2 a 4. <b>Nunca envie o token por chat ou e-mail aberto.</b>", body))
    rows = [
        [Paragraph("1", cell_bold), Paragraph("<b>Token no projeto</b>", cell),
         Paragraph("Colocar <i>HUBBE_API_TOKEN=...</i> no arquivo <i>.env.local</i> (local) e, depois, na Vercel com "
                   "<i>npx vercel env add HUBBE_API_TOKEN production</i>. Feito pela própria dona do token.", cell)],
        [Paragraph("2", cell_bold), Paragraph("<b>Imagem do boneco</b>", cell),
         Paragraph("Endereço do gerador de imagem do visual. Ex.: algo como <i>https://.../avatarimage?figure=...</i>. "
                   "Dá para descobrir clicando com o botão direito num boneco no site do Hubbe › “Copiar endereço da imagem”.", cell)],
        [Paragraph("3", cell_bold), Paragraph("<b>Imagem dos emblemas</b>", cell),
         Paragraph("Endereço das imagens dos emblemas (mesmo jeito, com um emblema). E como ligar o <b>número</b> do emblema "
                   "que vem no usuário ao <b>código</b> do emblema.", cell)],
        [Paragraph("4", cell_bold), Paragraph("<b>Autorização e custo</b>", cell),
         Paragraph("Confirmação do Hubbe de que o fansite pode usar a API assim e de que o token é gratuito, sem cobrança por "
                   "consulta (regra de custo zero do projeto). Se houver termos de uso, guardar o link.", cell)],
        [Paragraph("5", cell_bold), Paragraph("<b>“Nick próprio”</b>", cell),
         Paragraph("Escolher uma opção:<br/>"
                   "<b>(a)</b> só o selo de verificado ao lado do nick do Leaks;<br/>"
                   "<b>(b)</b> o nick do Leaks passa a ser igual ao do Hubbe depois de verificar;<br/>"
                   "<b>(c)</b> nicks de contas do Hubbe ficam reservados: só o dono verificado pode usar.", cell)],
        [Paragraph("6", cell_bold), Paragraph("<b>“Conquistas”</b>", cell),
         Paragraph("Confirmar se mostrar os <b>emblemas</b> (em uso e total) atende, já que a API não tem conquistas por usuário. "
                   "Ou perguntar ao Hubbe se existe uma consulta de conquistas que não está na documentação.", cell)],
    ]
    s.append(data_table(["#", "Item", "O que precisa"], rows, [9 * mm, 36 * mm, W - 45 * mm]))
    s.append(Spacer(1, 5 * mm))

    # ---------- Como será feito ----------
    s.append(Paragraph("Como será feito (parte técnica)", h2))
    s += bullets([
        "Banco (Supabase): tabela de vínculo (conta do Leaks, id do Hubbe único, nick, data da verificação) e tabela de "
        "códigos temporários, ambas com RLS; só o servidor grava.",
        "Servidor (Next.js): um cliente da API do Hubbe com tempo limite e cache, e ações para iniciar, conferir e desligar a verificação.",
        "Perfil: área “Conta do Hubbe” com o passo a passo; no perfil público, boneco, emblemas e selo.",
        "Imagens do boneco e dos emblemas com tamanho fixo (sem pulo de layout) e carregamento tardio quando abaixo da dobra.",
        "Versão de teste (mock) para desenvolver sem gastar consultas da API.",
        "Acessibilidade: textos alternativos no boneco e nos emblemas, mensagens de erro claras e anunciadas para leitor de tela.",
    ])
    s.append(Spacer(1, 4 * mm))

    # ---------- Checklist ----------
    checklist = [
        "Token colocado no .env.local (e, na hora de publicar, na Vercel)",
        "Endereço da imagem do boneco",
        "Endereço da imagem dos emblemas e como ligar número ao código",
        "Autorização do Hubbe e confirmação de que é gratuito",
        "Decisão sobre “nick próprio”: (a), (b) ou (c)",
        "Decisão sobre “conquistas”: emblemas atendem?",
    ]
    rows = [[CheckBox(), Paragraph(item, cell)] for item in checklist]
    t = Table(rows, colWidths=[9 * mm, W - 9 * mm])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW", (0, 0), (-1, -1), 0.5, DIVIDER),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    s.append(KeepTogether([Paragraph("Checklist para retomar", h2), t]))

    doc.build(s, onFirstPage=on_page, onLaterPages=on_page)


build()
print(OUT)
