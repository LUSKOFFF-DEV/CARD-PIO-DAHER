"""Gera a folha de impressão a partir dos mesmos dados do cardápio no site."""

from html import escape
from itertools import groupby
import json
from pathlib import Path
import subprocess

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, Table, TableStyle

ROOT = Path(__file__).resolve().parent.parent
PAGE_WIDTH, PAGE_HEIGHT = A4
MARGIN = 22
WIDTH = PAGE_WIDTH - 2 * MARGIN
RULE = colors.HexColor("#818181")
RED = colors.HexColor("#8d1c25")
LIGHT = colors.HexColor("#f1f1f1")
INK = colors.HexColor("#171717")
REGULAR = "DesjejumSans"
BOLD = "DesjejumSansBold"


def register_fonts():
    for name, style in ((REGULAR, "Regular"), (BOLD, "Bold")):
        path = subprocess.check_output(
            ["fc-match", "-f", "%{file}", f"Liberation Sans:style={style}"], text=True
        )
        pdfmetrics.registerFont(TTFont(name, path))


def source():
    return json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import { breakfast } from './desjejum-dados.mjs'; console.log(JSON.stringify(breakfast));"],
        cwd=ROOT, text=True,
    ))


def table(headers, rows, widths, font_size, group_diets=False):
    body = ParagraphStyle("body", fontName=REGULAR, fontSize=font_size,
                          leading=font_size * 1.10, textColor=INK)
    heading = ParagraphStyle("heading", parent=body, fontName=BOLD,
                             alignment=TA_CENTER)
    diet = ParagraphStyle("diet", parent=body, fontName=BOLD)
    cells = [[Paragraph(escape(value), heading) for value in headers]]
    cells.extend([
        Paragraph(escape(value), diet if group_diets and index == 0 else body)
        for index, value in enumerate(row)
    ] for row in rows)
    formatting = [
        ("GRID", (0, 0), (-1, -1), .30, RULE),
        ("BACKGROUND", (0, 0), (-1, 0), LIGHT),
        ("LINEBELOW", (0, 0), (-1, 0), .50, RULE),
        ("LEFTPADDING", (0, 0), (-1, -1), 3),
        ("RIGHTPADDING", (0, 0), (-1, -1), 3),
        ("TOPPADDING", (0, 0), (-1, -1), .85),
        ("BOTTOMPADDING", (0, 0), (-1, -1), .85),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
    ]
    if group_diets:
        start = 1
        for _, group in groupby(rows, key=lambda row: row[0]):
            entries = list(group)
            end = start + len(entries) - 1
            formatting.append(("BACKGROUND", (0, start), (0, end), LIGHT))
            if start < end:
                for column in (0, 2, 3, 5):
                    if len({entry[column] for entry in entries}) == 1:
                        formatting.append(("SPAN", (column, start), (column, end)))
            start = end + 1
    return Table(cells, colWidths=widths, style=TableStyle(formatting))


def build(menu):
    target = ROOT / "desjejum-impressao.pdf"
    pdf = canvas.Canvas(str(target), pagesize=A4, invariant=True)
    pdf.setTitle("Cardápio do Desjejum")
    meal_widths = [WIDTH * share for share in (.145, .24, .20, .112, .165, .138)]
    meal_top = PAGE_HEIGHT - 46
    side_gap = 7
    side_width = (WIDTH - 2 * side_gap) / 3

    panels = [table(panel["headings"], panel["rows"],
                    [side_width - 39, 39], 7.35) for panel in menu["panels"]]
    side_height = max(panel.wrapOn(pdf, side_width, PAGE_HEIGHT)[1] for panel in panels)
    for size in (8.2, 8.0, 7.8, 7.6, 7.4, 7.2):
        meal = table(menu["columns"][:6], [row[:6] for row in menu["rows"]],
                     meal_widths, size, group_diets=True)
        meal_height = meal.wrapOn(pdf, WIDTH, PAGE_HEIGHT)[1]
        meal_bottom = meal_top - meal_height
        side_top = meal_bottom - 23
        if side_top - side_height >= MARGIN + 15:
            break
    else:
        raise ValueError("O cardápio completo não cabe em uma página.")

    pdf.setStrokeColor(RED)
    pdf.setLineWidth(1.4)
    pdf.line(MARGIN, PAGE_HEIGHT - 23, MARGIN + WIDTH, PAGE_HEIGHT - 23)
    pdf.setFont(BOLD, 14)
    pdf.setFillColor(INK)
    pdf.drawString(MARGIN, PAGE_HEIGHT - 39, menu["title"])
    meal.drawOn(pdf, MARGIN, meal_bottom)

    pdf.setFont(BOLD, 8.6)
    pdf.setFillColor(RED)
    pdf.drawString(MARGIN, side_top + 6, menu["columns"][6])
    for index, panel in enumerate(panels):
        height = panel.wrapOn(pdf, side_width, PAGE_HEIGHT)[1]
        panel.drawOn(pdf, MARGIN + index * (side_width + side_gap), side_top - height)

    pdf.setFont(REGULAR, 7)
    pdf.setFillColor(INK)
    pdf.drawString(MARGIN, side_top - side_height - 12, "  ·  ".join(menu["footer"]))
    pdf.showPage()
    pdf.save()


if __name__ == "__main__":
    register_fonts()
    build(source())
