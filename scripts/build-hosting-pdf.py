"""Gera o PDF "Leaks — Hospedagem e domínio próprio" (docs/hospedagem-e-dominio.pdf).

Uso (na raiz do projeto, com `pip install reportlab`):
    python scripts/build-hosting-pdf.py docs/hospedagem-e-dominio.pdf ../logo/LeaksLogo.png

Público: quem vai registrar o domínio no registro.br (não precisa ser da área técnica).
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

pdfmetrics.registerFont(TTFont("Ubuntu", str(HERE / "fonts" / "Ubuntu-Regular.ttf")))
pdfmetrics.registerFont(TTFont("Ubuntu-Bold", str(HERE / "fonts" / "Ubuntu-Bold.ttf")))
# Sem isto, <b> dentro do texto não fica em negrito.
pdfmetrics.registerFontFamily("Ubuntu", normal="Ubuntu", bold="Ubuntu-Bold", italic="Ubuntu", boldItalic="Ubuntu-Bold")

NAVY = colors.HexColor("#103B5D")
BLUE = colors.HexColor("#1268AF")
ORANGE = colors.HexColor("#F7A21B")
ORANGE_TEXT = colors.HexColor("#995900")
GREEN = colors.HexColor("#0B7046")
RED = colors.HexColor("#B3261E")
MUTED = colors.HexColor("#4A6280")
DIVIDER = colors.HexColor("#D3DEEA")
ICE = colors.HexColor("#EEF3F9")
ZEBRA = colors.HexColor("#F7FAFD")
WHITE = colors.white

title = ParagraphStyle("title", fontName="Ubuntu-Bold", fontSize=23, leading=27, textColor=NAVY)
subtitle = ParagraphStyle("subtitle", fontName="Ubuntu", fontSize=10.5, leading=15, textColor=MUTED)
h2 = ParagraphStyle("h2", fontName="Ubuntu-Bold", fontSize=15, leading=19, textColor=NAVY, spaceBefore=6, spaceAfter=4, keepWithNext=1)
h3 = ParagraphStyle("h3", fontName="Ubuntu-Bold", fontSize=11.5, leading=15, textColor=BLUE, spaceBefore=4, spaceAfter=2, keepWithNext=1)
body = ParagraphStyle("body", fontName="Ubuntu", fontSize=10, leading=14.5, textColor=NAVY, spaceAfter=4)
small = ParagraphStyle("small", fontName="Ubuntu", fontSize=8.5, leading=12, textColor=MUTED)
cell = ParagraphStyle("cell", fontName="Ubuntu", fontSize=9, leading=12.5, textColor=NAVY)
cell_bold = ParagraphStyle("cell_bold", parent=cell, fontName="Ubuntu-Bold")
cell_mono = ParagraphStyle("cell_mono", parent=cell, fontName="Courier-Bold", fontSize=9)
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
    """Passo numerado: círculo laranja com o número + título e conteúdo."""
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
    canvas.drawString(18 * mm, 10 * mm, "Leaks — Hospedagem e domínio próprio")
    canvas.drawRightString(w - 18 * mm, 10 * mm, f"Página {doc.page}")
    canvas.restoreState()


def build():
    doc = SimpleDocTemplate(
        str(OUT), pagesize=A4,
        leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=18 * mm,
        title="Leaks — Hospedagem e domínio próprio", author="Leaks",
        subject="Como o site fica na Vercel e como registrar o domínio no registro.br",
    )
    W = A4[0] - 36 * mm
    s = []
    today = date.today().strftime("%d/%m/%Y")

    # ---------- Capa ----------
    logo = Image(str(LOGO), width=46 * mm, height=46 * mm * 941 / 1672)
    header = Table([[logo, [Paragraph("Hospedagem e domínio próprio", title), Spacer(1, 3),
                            Paragraph("Guia para quem vai registrar o endereço do site (ex.: <b>leaks.com.br</b>). "
                                      f"Não precisa ser da área técnica. Atualizado em {today}.", subtitle)]]],
                   colWidths=[52 * mm, W - 52 * mm])
    header.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (-1, -1), 0)]))
    s += [header, Spacer(1, 6 * mm)]

    s.append(box([
        Paragraph("<b>Resumo em 30 segundos</b>", ParagraphStyle("b", parent=body, fontSize=11)),
        *bullets([
            "O site do Leaks <b>já pode funcionar de graça</b> na Vercel, com um endereço como <b>leakshubbe.vercel.app</b>.",
            "Para ter um endereço próprio, como <b>leaks.com.br</b>, basta <b>registrar o domínio no registro.br</b> "
            "(cerca de <b>R$ 40 por ano</b>). A hospedagem continua grátis na Vercel.",
            "O registro.br <b>não hospeda o site</b>: ele só registra o nome. Depois, você aponta esse nome para a Vercel "
            "copiando 2 informações (o passo 6 deste guia).",
            "Nada precisa mudar no código. O endereço antigo passa a levar para o novo automaticamente.",
        ]),
    ], width=W))
    s.append(Spacer(1, 6 * mm))

    # ---------- As duas peças ----------
    s.append(Paragraph("As duas peças: a casa e o endereço", h2))
    s.append(Paragraph(
        "Pense no site como uma loja. A <b>hospedagem</b> é o imóvel onde a loja funciona (Vercel). O <b>domínio</b> é o "
        "endereço escrito na placa e no mapa (registro.br). Dá para abrir a loja antes de ter a placa definitiva: no começo, "
        "o endereço é o que o imóvel já oferece (<i>.vercel.app</i>).", body))
    rows = [
        [Paragraph("<b>Vercel</b><br/>(hospedagem)", cell),
         Paragraph("É o computador onde o site roda: páginas, login, imagens, publicação anônima e a limpeza diária de arquivos.", cell),
         Paragraph("<b>Grátis</b><br/>plano Hobby", cell)],
        [Paragraph("<b>Supabase</b><br/>(banco de dados)", cell),
         Paragraph("Guarda contas, publicações, comentários e imagens. Já está ligado ao site. Quem visita nunca vê o endereço dele.", cell),
         Paragraph("<b>Grátis</b><br/>plano Free", cell)],
        [Paragraph("<b>registro.br</b><br/>(domínio)", cell),
         Paragraph("É o “cartório” oficial dos endereços <b>.br</b>. Registra o nome (ex.: leaks.com.br) no nome de uma pessoa "
                   "ou empresa e diz para onde esse nome aponta. <b>Não guarda o site.</b>", cell),
         Paragraph("<b>~R$ 40/ano</b><br/>(.com.br)", cell)],
    ]
    s.append(data_table(["Serviço", "Para que serve", "Custo"], rows, [32 * mm, W - 62 * mm, 30 * mm]))
    s.append(Spacer(1, 6 * mm))

    # ---------- Fases ----------
    s.append(Paragraph("O plano em duas fases", h2))
    rows = [
        [Paragraph("<b>Fase 1 — agora</b>", cell_bold),
         Paragraph("O site é publicado na Vercel com endereço gratuito, por exemplo <b>leakshubbe.vercel.app</b>. "
                   "Funciona completo, com cadeado de segurança (HTTPS). <b>Você não precisa fazer nada nesta fase.</b>", cell)],
        [Paragraph("<b>Fase 2 — quando registrar o domínio</b>", cell_bold),
         Paragraph("Você registra o nome no registro.br e cria 2 registros de “DNS” com valores que a Vercel informa. "
                   "A pessoa técnica liga o domínio no projeto. O endereço <i>.vercel.app</i> passa a redirecionar para o novo; "
                   "links já compartilhados continuam funcionando e o Google transfere a indexação.", cell)],
    ]
    s.append(data_table(["Fase", "O que acontece"], rows, [45 * mm, W - 45 * mm]))
    s.append(Spacer(1, 6 * mm))

    # ---------- Antes de começar ----------
    s.append(Paragraph("Antes de começar: 5 decisões", h2))
    s.append(Paragraph("Combine estes pontos com a equipe <b>antes</b> de registrar:", body))
    s += bullets([
        "<b>Quem será o titular.</b> O titular é o dono legal do domínio, com CPF (pessoa física) ou CNPJ (empresa). "
        "O <b>.com.br</b> aceita CPF, não precisa ter empresa. Escolha alguém que vai continuar no projeto: trocar o "
        "titular depois é possível, mas dá trabalho.",
        "<b>O nome.</b> Curto, fácil de digitar e de falar em voz alta (ex.: <i>leaks.com.br</i>, <i>leakshubbe.com.br</i>). "
        "Evite hífens e números. Não use marcas de terceiros no nome: o Leaks é um fansite e não faz parte do Hubbe Hotel.",
        "<b>Um e-mail que vai durar.</b> É para ele que chegam os avisos de renovação. Use um e-mail que a equipe acessa "
        "sempre (de preferência não o pessoal de quem pode sair do projeto).",
        "<b>Por quanto tempo.</b> Dá para pagar 1 ano ou vários de uma vez (sai um pouco mais barato por ano).",
        "<b>Forma de pagamento.</b> O registro.br aceita as formas mostradas no momento do pagamento (confira no site).",
    ])
    s.append(Spacer(1, 4 * mm))

    # ---------- Passo a passo ----------
    s.append(Paragraph("Passo a passo no registro.br", h2))
    s.append(Paragraph("Os nomes dos botões podem mudar um pouco com o tempo; o caminho é o mesmo. "
                       "Use sempre o site oficial: <b>registro.br</b> (digite o endereço, não clique em anúncios).", small))
    s.append(Spacer(1, 3 * mm))

    s.append(step(1, "Pesquisar se o nome está livre", [
        Paragraph("Na página inicial do registro.br, digite o nome desejado (ex.: <i>leaks.com.br</i>) e pesquise. "
                  "Se aparecer como disponível, siga. Se não, teste outras opções combinadas com a equipe.", body),
    ], W))
    s.append(step(2, "Criar a conta (ID do registro.br)", [
        Paragraph("Clique em entrar/cadastrar e crie a conta com os dados do <b>titular</b> (nome, CPF ou CNPJ, e-mail e "
                  "telefone). Confirme o e-mail que o registro.br enviar.", body),
    ], W))
    s.append(step(3, "Registrar o domínio e pagar", [
        Paragraph("Volte à pesquisa, escolha o nome, confirme o titular e o período (1 ano ou mais) e conclua o pagamento. "
                  "O domínio só fica ativo depois que o pagamento é confirmado.", body),
        Paragraph("Se perguntar sobre “servidores DNS”, deixe a opção <b>usar os servidores DNS do Registro.br</b> "
                  "(é a mais simples para o passo 6).", body),
    ], W))
    s.append(step(4, "Proteger a conta (importante)", [
        *bullets([
            "Ative a <b>verificação em duas etapas</b> nas configurações da conta.",
            "Use uma senha forte e exclusiva. <b>Não compartilhe a senha</b>, nem com a pessoa técnica: para o passo 6 ela "
            "só precisa que você copie 2 valores.",
            "Ative a <b>renovação automática</b> ou anote a data de vencimento num calendário compartilhado.",
        ]),
    ], W))
    s.append(step(5, "Avisar a pessoa técnica do projeto", [
        Paragraph("Envie <b>só o nome registrado</b> (ex.: leaks.com.br). Ela vai adicioná-lo no projeto da Vercel e "
                  "responder com os <b>2 registros de DNS</b> que você vai criar no passo 6, no formato da tabela abaixo.", body),
    ], W))
    rows = [
        [Paragraph("A", cell_mono), Paragraph("<i>(vazio)</i> ou @", cell), Paragraph("o número que a Vercel mostrar (costuma ser <b>76.76.21.21</b>)", cell),
         Paragraph("faz <b>leaks.com.br</b> abrir o site", cell)],
        [Paragraph("CNAME", cell_mono), Paragraph("www", cell), Paragraph("o endereço que a Vercel mostrar (algo como <b>…vercel-dns…com</b>)", cell),
         Paragraph("faz <b>www.leaks.com.br</b> abrir o site", cell)],
    ]
    s.append(step(6, "Criar os 2 registros de DNS (apontar o nome para a Vercel)", [
        Paragraph("No painel do registro.br, abra o domínio e procure <b>DNS</b> › <b>Configurar zona DNS</b> (ou “Editar zona”). "
                  "Adicione os registros que a pessoa técnica enviar:", body),
        data_table(["Tipo", "Nome", "Valor", "Para quê"], rows, [18 * mm, 26 * mm, (W - 13 * mm) - 98 * mm, 54 * mm]),
        Spacer(1, 2 * mm),
        Paragraph("<b>Copie os valores exatamente como a Vercel mostrar</b> (cada projeto pode ter valores próprios). "
                  "Se já existir outro registro A ou AAAA para o nome vazio/@, apague-o: registros antigos fazem o site "
                  "abrir às vezes sim, às vezes não. Salve as alterações.", body),
    ], W))
    s.append(step(7, "Esperar e testar", [
        Paragraph("A mudança costuma valer em minutos, mas pode levar até algumas horas (isso se chama “propagação”). "
                  "Depois, abra <b>https://leaks.com.br</b> e <b>https://www.leaks.com.br</b>: os dois devem mostrar o site "
                  "com o cadeado. A Vercel gera o certificado de segurança (HTTPS) sozinha e de graça.", body),
        Paragraph("Enquanto isso, o endereço <i>.vercel.app</i> continua funcionando: <b>o site não sai do ar</b> durante a troca.", body),
    ], W))

    # ---------- O que a equipe técnica faz ----------
    s.append(Paragraph("O que a pessoa técnica faz (para você saber)", h2))
    s += bullets([
        "Adiciona o domínio no projeto da Vercel (<i>Settings › Domains</i>) e envia os 2 registros de DNS.",
        "Troca o endereço oficial do site (<i>NEXT_PUBLIC_SITE_URL</i>), usado pelo Google, pelo mapa do site e pelos links de compartilhamento.",
        "Atualiza o Supabase para os e-mails de confirmação de cadastro apontarem para o domínio novo.",
        "Configura o redirecionamento do <i>.vercel.app</i> e do <i>www</i> para o endereço principal e testa login, cadastro e publicação.",
    ])
    s.append(Spacer(1, 4 * mm))

    # ---------- Depois de pronto ----------
    s.append(Paragraph("Depois de pronto: cuidados que evitam dor de cabeça", h2))
    s.append(box([
        Paragraph("<b>O domínio vence.</b> Se não for renovado, o site deixa de abrir pelo endereço e, depois de um prazo, "
                  "o nome pode ser liberado para outra pessoa registrar. Renove com antecedência.", body),
    ], bg=colors.HexColor("#FDF1E0"), border=ORANGE, width=W))
    s.append(Spacer(1, 3 * mm))
    s += bullets([
        "<b>Golpes:</b> aparecem e-mails e boletos de “renovação de domínio” de outras empresas. Pague <b>só dentro do site "
        "registro.br</b>, entrando pela sua conta.",
        "<b>Não apague</b> os registros de DNS da Vercel sem falar com a pessoa técnica.",
        "Mantenha o <b>e-mail de contato</b> da conta sempre válido (é por ele que chegam os avisos).",
        "Guarde num lugar seguro e combinado com a equipe: quem é o titular, a data de vencimento e como pagar.",
    ])
    s.append(Spacer(1, 4 * mm))

    # ---------- Custos ----------
    s.append(Paragraph("Quanto custa", h2))
    rows = [
        [Paragraph("Hospedagem (Vercel Hobby)", cell), Paragraph("R$ 0", cell_bold), Paragraph("Sem cartão de crédito.", cell)],
        [Paragraph("Banco de dados e arquivos (Supabase Free)", cell), Paragraph("R$ 0", cell_bold), Paragraph("Até 500 MB de dados e 1 GB de imagens.", cell)],
        [Paragraph("Anti-robô (Cloudflare Turnstile)", cell), Paragraph("R$ 0", cell_bold), Paragraph("Usado na publicação anônima.", cell)],
        [Paragraph("Certificado de segurança (HTTPS)", cell), Paragraph("R$ 0", cell_bold), Paragraph("Gerado pela Vercel.", cell)],
        [Paragraph("<b>Domínio .com.br (registro.br)</b>", cell), Paragraph("~R$ 40/ano", cell_bold),
         Paragraph("Valor oficial informado pelo NIC.br em 2026; confira no site antes de pagar. Pagar vários anos sai um pouco mais barato por ano.", cell)],
    ]
    s.append(data_table(["Item", "Custo", "Observação"], rows, [62 * mm, 26 * mm, W - 88 * mm]))
    s.append(Spacer(1, 2 * mm))
    s.append(Paragraph("O projeto segue a regra de <b>custo zero</b>; o domínio é a única exceção, e só se a equipe decidir ter um endereço próprio.", small))
    s.append(Spacer(1, 5 * mm))

    s.append(Paragraph("Limites dos planos gratuitos (bom saber)", h3))
    s += bullets([
        "<b>Vercel Hobby é para uso não comercial.</b> Um fansite sem anúncios nem vendas se encaixa. Se um dia houver "
        "monetização, será preciso rever o plano.",
        "<b>Supabase Free pausa o projeto depois de 7 dias sem nenhum acesso.</b> Com visitas normais isso não acontece; "
        "se acontecer, dá para reativar no painel, de graça.",
        "Os limites de uso dos planos gratuitos são suficientes para começar; a equipe técnica acompanha o consumo.",
    ])
    s.append(Spacer(1, 4 * mm))

    # ---------- Perguntas frequentes ----------
    s.append(Paragraph("Perguntas frequentes", h2))
    faq = [
        ("Preciso contratar hospedagem no registro.br ou em outro lugar?", "Não. A hospedagem é a Vercel, de graça. No registro.br você só registra o nome."),
        ("O site sai do ar quando trocarmos para o domínio?", "Não. O endereço .vercel.app continua funcionando até o domínio novo ficar pronto, e depois passa a redirecionar para ele."),
        ("E se eu errar algum valor no DNS?", "O site simplesmente não abre pelo domínio novo (o .vercel.app continua normal). É só corrigir o registro; nada se perde."),
        ("O domínio inclui e-mail (ex.: contato@leaks.com.br)?", "Não. E-mail com o domínio é um serviço separado e não faz parte deste plano."),
        ("A pessoa técnica precisa da minha senha do registro.br?", "Não. Ela só precisa do nome registrado e de você copiar os 2 registros de DNS. Nunca compartilhe a senha."),
        ("Quanto tempo leva tudo?", "Registro e pagamento: no mesmo dia (depende da confirmação do pagamento). DNS: de minutos a algumas horas."),
    ]
    for q, a in faq:
        s.append(KeepTogether([Paragraph(f"<b>{q}</b>", body), Paragraph(a, ParagraphStyle("a", parent=body, textColor=MUTED, spaceAfter=6))]))
    s.append(Spacer(1, 3 * mm))

    # ---------- Glossário ----------
    s.append(Paragraph("Glossário rápido", h2))
    glossary = [
        ("Domínio", "O nome do site na internet, como leaks.com.br."),
        ("Hospedagem", "O serviço que mantém o site no ar (aqui, a Vercel)."),
        ("Titular", "A pessoa (CPF) ou empresa (CNPJ) dona do domínio."),
        ("DNS", "A “agenda” que diz para onde cada nome aponta."),
        ("Registro A", "Aponta o nome principal (leaks.com.br) para um número de servidor."),
        ("Registro CNAME", "Aponta um subdomínio (www.leaks.com.br) para outro nome."),
        ("Propagação", "O tempo até a internet inteira enxergar a mudança de DNS."),
        ("HTTPS", "A conexão segura (o cadeado no navegador)."),
    ]
    rows = [[Paragraph(f"<b>{t}</b>", cell), Paragraph(d, cell)] for t, d in glossary]
    s.append(data_table(["Termo", "O que é"], rows, [36 * mm, W - 36 * mm]))
    s.append(Spacer(1, 5 * mm))

    # ---------- Checklist ----------
    checklist = [
        "Titular, nome, e-mail de contato e período combinados com a equipe",
        "Nome pesquisado e disponível no registro.br",
        "Conta criada no registro.br com os dados do titular",
        "Domínio registrado e pagamento confirmado",
        "Verificação em duas etapas ativada e senha guardada com segurança",
        "Renovação automática ativada ou vencimento anotado no calendário da equipe",
        "Nome do domínio enviado para a pessoa técnica",
        "Os 2 registros de DNS criados exatamente como a Vercel informou",
        "https://leaks.com.br e https://www.leaks.com.br abrindo com cadeado",
    ]
    rows = [[CheckBox(), Paragraph(item, cell)] for item in checklist]
    t = Table(rows, colWidths=[9 * mm, W - 9 * mm])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LINEBELOW", (0, 0), (-1, -1), 0.5, DIVIDER),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))
    s.append(KeepTogether([Paragraph("Checklist", h2), t]))

    doc.build(s, onFirstPage=on_page, onLaterPages=on_page)


build()
print(OUT)
