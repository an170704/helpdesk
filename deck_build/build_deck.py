# -*- coding: utf-8 -*-
"""Build the HurtDesk defense deck on the CTU 16:9 template."""
import os
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn
from PIL import Image
from lxml import etree

ROOT = r"C:\Project\helpdesk"
TEMPLATE = os.path.join(ROOT, "BC_LV_B2205970.pptx")
OUT = os.path.join(ROOT, "BC_LV_B2205970_defense.pptx")
FIG = os.path.join(ROOT, "assets", "figures")
SHOT = os.path.join(ROOT, "assets", "deck")
FIT = os.path.join(SHOT, "fit")
os.makedirs(FIT, exist_ok=True)

# ---------- palette ----------
BLUE = RGBColor(0x1F, 0x5C, 0xAA)
BLUE_DARK = RGBColor(0x14, 0x3F, 0x78)
BLUE_MID = RGBColor(0x2F, 0x80, 0xED)
BLUE_SOFT = RGBColor(0xEA, 0xF2, 0xFF)
BLUE_LINE = RGBColor(0xDC, 0xE6, 0xF5)
INK = RGBColor(0x1B, 0x2A, 0x41)
MUTED = RGBColor(0x5B, 0x6B, 0x82)
MUTED2 = RGBColor(0x8A, 0x9B, 0xB3)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
TEAL = RGBColor(0x0F, 0x76, 0x6E)
TEAL_SOFT = RGBColor(0xE7, 0xF6, 0xF4)
AMBER = RGBColor(0xB4, 0x53, 0x09)
AMBER_SOFT = RGBColor(0xFF, 0xF4, 0xE5)
AMBER_LINE = RGBColor(0xF6, 0xC9, 0x8A)
GREEN = RGBColor(0x15, 0x80, 0x3D)
GREEN_SOFT = RGBColor(0xE8, 0xF7, 0xEE)
RED = RGBColor(0xB9, 0x1C, 0x1C)
RED_SOFT = RGBColor(0xFD, 0xEC, 0xEC)
GREY_SOFT = RGBColor(0xF4, 0xF7, 0xFB)

FONT = "Segoe UI"
FONT_SEMI = "Segoe UI Semibold"
FONT_BOLD = "Segoe UI Bold"

TOTAL = 18

# ---------- low level ----------
def rgb_hex(c):
    return str(c)

def add_text(slide, x, y, w, h, text, size=16, bold=False, color=INK,
             font=FONT, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP,
             italic=False, spacing=1.0, margin=0.0, wrap=True):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = wrap
    tf.margin_left = Inches(margin)
    tf.margin_right = Inches(margin)
    tf.margin_top = Inches(margin)
    tf.margin_bottom = Inches(margin)
    tf.vertical_anchor = anchor
    lines = str(text).split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(0)
        p.space_before = Pt(0)
        r = p.add_run()
        r.text = line
        r.font.name = font
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.italic = italic
        r.font.color.rgb = color
    return tb

def add_rect(slide, x, y, w, h, fill=None, line=None, line_w=0.75, radius=None,
             shape=MSO_SHAPE.ROUNDED_RECTANGLE):
    sh = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    sh.shadow.inherit = False
    if radius is not None and shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        try:
            sh.adjustments[0] = radius
        except Exception:
            pass
    if fill is None:
        sh.fill.background()
    else:
        sh.fill.solid()
        sh.fill.fore_color.rgb = fill
    if line is None:
        sh.line.fill.background()
    else:
        sh.line.color.rgb = line
        sh.line.width = Pt(line_w)
    return sh

def add_text_in_shape(shape, text, size=14, bold=False, color=INK,
                      font=FONT, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.MIDDLE,
                      margin=0.08, spacing=1.0):
    tf = shape.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(margin)
    tf.margin_right = Inches(margin)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = anchor
    lines = str(text).split("\n")
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        p.space_after = Pt(0)
        p.space_before = Pt(0)
        r = p.add_run()
        r.text = line
        r.font.name = font
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = color

def add_circle_num(slide, x, y, d, n, fill=BLUE, color=WHITE, size=9):
    sh = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(d), Inches(d))
    sh.shadow.inherit = False
    sh.fill.solid()
    sh.fill.fore_color.rgb = fill
    sh.line.fill.background()
    add_text_in_shape(sh, str(n), size=size, bold=True, color=color,
                      font=FONT_BOLD, align=PP_ALIGN.CENTER, margin=0.0)

def add_bullet(slide, x, y, w, text, size=13, color=INK, dot=BLUE_MID, dot_d=0.075,
               gap=0.22, bold_lead=None):
    cy = y + 0.09
    d = slide.shapes.add_shape(MSO_SHAPE.OVAL, Inches(x), Inches(cy), Inches(dot_d), Inches(dot_d))
    d.shadow.inherit = False
    d.fill.solid(); d.fill.fore_color.rgb = dot; d.line.fill.background()
    tb = add_text(slide, x + gap, y, w - gap, 0.34, text, size=size, color=color)
    return tb

def add_picture_fit(slide, path, x, y, w, h, border=True, shadow=False,
                    crop_bias_x=0.5, crop_bias_y=0.5):
    im = Image.open(path)
    iw, ih = im.size
    target = w / h
    if iw / ih > target:
        new_w = int(ih * target)
        left = int((iw - new_w) * crop_bias_x)
        box = (left, 0, left + new_w, ih)
    else:
        new_h = int(iw / target)
        top = int((ih - new_h) * crop_bias_y)
        box = (0, top, iw, top + new_h)
    cropped = im.crop(box)
    base = os.path.splitext(os.path.basename(path))[0]
    out = os.path.join(FIT, f"{base}_{int(w*100)}_{int(h*100)}.png")
    cropped.save(out, optimize=True)
    if shadow:
        add_rect(slide, x + 0.04, y + 0.05, w, h, fill=RGBColor(0xE7, 0xEE, 0xF9), line=None, radius=0.02)
    pic = slide.shapes.add_picture(out, Inches(x), Inches(y), Inches(w), Inches(h))
    if border:
        add_rect(slide, x, y, w, h, fill=None, line=BLUE_LINE, line_w=0.9, radius=0.02)
    return pic

def add_label(slide, x, y, w, text, color=MUTED2, size=8.5, align=PP_ALIGN.LEFT):
    add_text(slide, x, y, w, 0.22, text.upper(), size=size, bold=True, color=color, align=align)

def add_kicker(slide, text, demo=False):
    color = AMBER if demo else BLUE_MID
    add_text(slide, 0.95, 0.34, 10.5, 0.24, text.upper(), size=9.5, bold=True, color=color)

def add_title(slide, text, size=28):
    title = slide.shapes.title
    title.left = Inches(0.92)
    title.top = Inches(0.55)
    title.width = Inches(11.55)
    title.height = Inches(0.72)
    tf = title.text_frame
    tf.word_wrap = True
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.TOP
    tf.clear()
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.LEFT
    p.line_spacing = 0.98
    r = p.add_run()
    r.text = text
    r.font.name = FONT_SEMI
    r.font.size = Pt(size)
    r.font.bold = True
    r.font.color.rgb = BLUE
    # accent rule
    add_rect(slide, 0.94, 1.31, 1.15, 0.045, fill=BLUE, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_rect(slide, 2.14, 1.325, 10.2, 0.018, fill=RGBColor(0xDD, 0xE7, 0xF6), line=None, shape=MSO_SHAPE.RECTANGLE)

def add_footer(slide, n, total=TOTAL, label=None):
    # The CTU layout already carries the slide number in the bottom-right corner.
    return

def add_demo_strip(slide, text):
    add_rect(slide, 0.92, 6.66, 11.85, 0.30, fill=AMBER_SOFT, line=AMBER_LINE, radius=0.35)
    add_text(slide, 1.08, 6.70, 11.5, 0.22, text, size=8.8, bold=True, color=AMBER)

def new_slide(prs, title, kicker, demo=False, n=None, total=TOTAL):
    slide = prs.slides.add_slide(prs.slide_layouts[5])
    # drop the content placeholder
    for ph in list(slide.placeholders):
        if ph.placeholder_format.idx != 0:
            ph._element.getparent().remove(ph._element)
    add_kicker(slide, kicker, demo=demo)
    add_title(slide, title)
    if n is not None:
        add_footer(slide, n, total)
    return slide

def add_notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text.strip()

def _no_borders(cell):
    tcPr = cell._tc.get_or_add_tcPr()
    for tag in ("a:lnL", "a:lnR", "a:lnT", "a:lnB"):
        ln = tcPr.find(qn(tag))
        if ln is None:
            ln = etree.SubElement(tcPr, qn(tag))
        ln.set("w", "0")
        for child in list(ln):
            ln.remove(child)
        etree.SubElement(ln, qn("a:noFill"))

def add_table(slide, x, y, w, h, data, col_widths=None, header=True,
              size=8.5, header_size=8.5, row_h=None, first_col_bold=False):
    rows, cols = len(data), len(data[0])
    shape = slide.shapes.add_table(rows, cols, Inches(x), Inches(y), Inches(w), Inches(h))
    table = shape.table
    table.first_row = header
    table.horz_banding = False
    if col_widths:
        for i, cw in enumerate(col_widths):
            table.columns[i].width = Inches(cw)
    if row_h:
        for i in range(rows):
            table.rows[i].height = Inches(row_h)
    for r in range(rows):
        for c in range(cols):
            cell = table.cell(r, c)
            cell.margin_left = Inches(0.07)
            cell.margin_right = Inches(0.05)
            cell.margin_top = Inches(0.03)
            cell.margin_bottom = Inches(0.03)
            cell.vertical_anchor = MSO_ANCHOR.MIDDLE
            _no_borders(cell)
            if header and r == 0:
                cell.fill.solid(); cell.fill.fore_color.rgb = BLUE
                color = WHITE; bold = True; fsize = header_size
            else:
                cell.fill.solid()
                cell.fill.fore_color.rgb = WHITE if r % 2 == 1 else BLUE_SOFT
                color = INK; bold = (first_col_bold and c == 0); fsize = size
            tf = cell.text_frame
            tf.word_wrap = True
            p = tf.paragraphs[0]
            p.alignment = PP_ALIGN.CENTER if c > 0 else PP_ALIGN.LEFT
            p.space_after = Pt(0); p.space_before = Pt(0)
            r_ = p.add_run(); r_.text = str(data[r][c])
            r_.font.name = FONT_SEMI if (bold or (header and r == 0)) else FONT
            r_.font.size = Pt(fsize)
            r_.font.bold = bold
            r_.font.color.rgb = color
    return table

def add_card(slide, x, y, w, h, title, body, accent=BLUE, fill=WHITE,
             title_size=14, body_size=10.5, tag=None):
    add_rect(slide, x, y, w, h, fill=fill, line=BLUE_LINE, radius=0.06)
    add_rect(slide, x, y, 0.055, h, fill=accent, line=None, shape=MSO_SHAPE.RECTANGLE)
    add_text(slide, x + 0.18, y + 0.10, w - 0.3, 0.28, title, size=title_size, bold=True, color=INK)
    add_text(slide, x + 0.18, y + 0.42, w - 0.3, h - 0.50, body, size=body_size, color=MUTED, spacing=1.05)
    if tag:
        add_text(slide, x + w - 0.65, y + 0.11, 0.55, 0.20, tag, size=8, bold=True,
                 color=accent, align=PP_ALIGN.RIGHT)

