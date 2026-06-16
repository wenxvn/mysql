from __future__ import annotations

import os
import re
import shutil
import tempfile
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

import win32com.client as win32


ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "计算机244-2400160414-韩啸-高校社团管理系统设计及实现-完善版.docx"
DST = ROOT / "计算机244-2400160414-韩啸-高校社团管理系统设计及实现-最终修正版.docx"

RECT = 1
DIAMOND = 4
ROUND_RECT = 5
OVAL = 9
CONNECTOR = 1
ARROW = 3

CENTER = 1
COLLAPSE_START = 1
LINE_AT_LEAST = 3
LINE_EXACT = 4
WRAP_INLINE = 7

BLACK = 0x000000
WHITE = 0xFFFFFF


def clean(text: str) -> str:
    return text.replace("\r", "").replace("\x07", "").strip()


def find_paragraph(doc, caption: str):
    for paragraph in doc.Paragraphs:
        if caption in paragraph.Range.Text:
            return paragraph
    raise RuntimeError(f"caption not found: {caption}")


def delete_blank_before(doc, caption: str, limit: int = 6) -> None:
    for _ in range(limit):
        index = None
        for i, paragraph in enumerate(doc.Paragraphs, start=1):
            if caption in paragraph.Range.Text:
                index = i
                break
        if not index or index <= 1:
            return
        prev = doc.Paragraphs.Item(index - 1)
        if clean(prev.Range.Text):
            return
        prev.Range.Delete()


def fmt_text(text_range, size=8.0, bold=False) -> None:
    text_range.Font.NameFarEast = "宋体"
    text_range.Font.NameAscii = "Times New Roman"
    text_range.Font.NameOther = "Times New Roman"
    text_range.Font.Size = size
    text_range.Font.Bold = -1 if bold else 0
    text_range.ParagraphFormat.Alignment = CENTER


def fmt_caption(paragraph) -> None:
    paragraph.Format.Alignment = CENTER
    paragraph.Format.FirstLineIndent = 0
    paragraph.Format.LineSpacingRule = LINE_EXACT
    paragraph.Format.LineSpacing = 18
    paragraph.Format.SpaceBefore = 0
    paragraph.Format.SpaceAfter = 0
    fmt_text(paragraph.Range, 10.5, True)


def shape_text(shape, text, size=8.0, bold=False) -> None:
    shape.TextFrame.TextRange.Text = text
    shape.TextFrame.MarginLeft = 2
    shape.TextFrame.MarginRight = 2
    shape.TextFrame.MarginTop = 2
    shape.TextFrame.MarginBottom = 2
    fmt_text(shape.TextFrame.TextRange, size, bold)
    try:
        shape.TextFrame.VerticalAnchor = 3
    except Exception:
        pass


def s(canvas, kind, x, y, w, h, text, size=8.0, bold=False):
    item = canvas.CanvasItems.AddShape(kind, x, y, w, h)
    item.Fill.Visible = -1
    item.Fill.ForeColor.RGB = WHITE
    item.Line.Visible = -1
    item.Line.ForeColor.RGB = BLACK
    item.Line.Weight = 0.9
    shape_text(item, text, size, bold)
    return item


def lab(canvas, x, y, w, h, text, size=7.0, bold=False):
    item = canvas.CanvasItems.AddShape(RECT, x, y, w, h)
    item.Fill.Visible = 0
    item.Line.Visible = 0
    shape_text(item, text, size, bold)
    return item


def ln(canvas, x1, y1, x2, y2, arrow=False):
    item = canvas.CanvasItems.AddConnector(CONNECTOR, x1, y1, x2, y2)
    item.Line.ForeColor.RGB = BLACK
    item.Line.Weight = 0.9
    if arrow:
        item.Line.EndArrowheadStyle = ARROW
    return item


def entity(canvas, x, y, text):
    return s(canvas, RECT, x, y, 64, 28, text, 8.0, True)


def relation(canvas, x, y, text):
    return s(canvas, DIAMOND, x, y, 50, 38, text, 7.5)


def attr(canvas, x, y, text, w=48):
    return s(canvas, OVAL, x, y, w, 21, text, 6.5)


def proc(canvas, x, y, text):
    return s(canvas, ROUND_RECT, x, y, 78, 36, text, 7.5)


def store(canvas, x, y, text):
    item = s(canvas, RECT, x, y, 70, 21, text, 6.5)
    ln(canvas, x + 5, y, x + 5, y + 21)
    return item


def insert_diagram(word, doc, caption, width, height, drawer):
    delete_blank_before(doc, caption)
    paragraph = find_paragraph(doc, caption)
    fmt_caption(paragraph)
    paragraph.Range.Select()
    word.Selection.Collapse(COLLAPSE_START)
    word.Selection.TypeParagraph()
    anchor = word.Selection.Range
    anchor.ParagraphFormat.Alignment = CENTER
    anchor.ParagraphFormat.FirstLineIndent = 0
    anchor.ParagraphFormat.LineSpacingRule = LINE_AT_LEAST
    anchor.ParagraphFormat.LineSpacing = height + 10
    anchor.ParagraphFormat.SpaceBefore = 0
    anchor.ParagraphFormat.SpaceAfter = 6
    canvas = doc.Shapes.AddCanvas(0, 0, width, height, anchor)
    canvas.WrapFormat.Type = WRAP_INLINE
    canvas.Fill.Visible = 0
    canvas.Line.Visible = 0
    drawer(canvas)
    inline = canvas.ConvertToInlineShape()
    inline.Width = width
    inline.Height = height
    pf = inline.Range.Paragraphs.Item(1).Format
    pf.Alignment = CENTER
    pf.FirstLineIndent = 0
    pf.LineSpacingRule = LINE_AT_LEAST
    pf.LineSpacing = height + 10
    pf.SpaceBefore = 0
    pf.SpaceAfter = 6


def draw_flow(canvas):
    lab(canvas, 125, 4, 180, 16, "外部实体 → 处理过程 → 数据存储 → 输出结果", 8, True)
    s(canvas, RECT, 18, 92, 52, 30, "管理员", 8, True)
    s(canvas, RECT, 18, 218, 52, 30, "教师", 8, True)
    for text, x, y in [
        ("P1\n登录认证", 95, 30),
        ("P2\n基础数据维护", 95, 95),
        ("P3\n审核处理", 95, 165),
        ("P4\n统计查询", 95, 235),
        ("P5\n智能助手", 205, 205),
    ]:
        proc(canvas, x, y, text)
    for i, name in enumerate(["D1 用户", "D2 学生", "D3 社团", "D4 成员", "D5 申请", "D6 活动", "D7 报名", "D8 经费", "D9 公告"]):
        store(canvas, 320, 20 + i * 28, name)
    s(canvas, RECT, 205, 272, 84, 30, "页面/报表\nCSV", 7)
    for x2, y2 in [(95, 48), (95, 113), (95, 183), (95, 253)]:
        ln(canvas, 70, 107, x2, y2, True)
    ln(canvas, 70, 233, 95, 183, True)
    ln(canvas, 70, 233, 95, 253, True)
    for x1, y1, x2, y2 in [
        (173, 48, 320, 31), (173, 113, 320, 59), (173, 113, 320, 87),
        (173, 183, 320, 143), (173, 183, 320, 199), (173, 183, 320, 227),
        (173, 253, 205, 287), (283, 220, 320, 227), (289, 287, 320, 255),
    ]:
        ln(canvas, x1, y1, x2, y2, True)


def draw_structure(canvas):
    s(canvas, RECT, 140, 8, 150, 28, "高校社团管理系统", 9, True)
    for text, x in [("管理员", 32), ("教师审核账号", 172), ("MySQL 数据库", 312)]:
        s(canvas, RECT, x, 66, 86, 26, text, 7.5, True)
        ln(canvas, 215, 36, x + 43, 66)
    modules = [
        ("学生管理", 18, 126), ("社团管理", 118, 126), ("成员管理", 218, 126), ("申请审核", 318, 126),
        ("活动管理", 18, 182), ("报名管理", 118, 182), ("经费管理", 218, 182), ("公告管理", 318, 182),
        ("统计分析", 68, 238), ("数据导出", 168, 238), ("智能助手", 268, 238),
    ]
    for text, x, y in modules:
        s(canvas, RECT, x, y, 78, 26, text, 7.2)
        ln(canvas, 215, 92, x + 39, y)
    s(canvas, RECT, 28, 296, 374, 34, "User | Student | Club | Membership | Application | Activity | Registration | FundTransaction | Announcement", 6.4)


def draw_total_er(canvas):
    # Entities
    for text, x, y in [
        ("学生", 25, 70), ("社团", 182, 70), ("活动", 340, 70),
        ("用户", 25, 235), ("经费", 182, 235), ("公告", 340, 235),
    ]:
        entity(canvas, x, y, text)
    # Relationships
    for text, x, y in [
        ("入社申请", 103, 32), ("成员关系", 103, 108), ("发布", 263, 65),
        ("报名", 263, 145), ("产生", 263, 235), ("发布", 263, 312), ("登录", 103, 235),
    ]:
        relation(canvas, x, y, text)
    # Lines/cardinality
    pairs = [
        (57, 70, 115, 51, "M", 76, 48), (153, 51, 182, 70, "N", 160, 48),
        (57, 98, 115, 127, "M", 76, 122), (153, 127, 182, 98, "N", 160, 122),
        (246, 84, 263, 84, "1", 246, 63), (313, 84, 340, 84, "N", 318, 63),
        (57, 98, 276, 164, "M", 122, 136), (313, 164, 372, 98, "N", 346, 122),
        (214, 249, 263, 249, "N", 232, 228), (313, 249, 372, 98, "1", 348, 128),
        (372, 249, 313, 331, "N", 354, 270), (263, 331, 214, 249, "1", 232, 270),
        (57, 249, 103, 249, "1", 72, 228), (153, 249, 182, 84, "N", 158, 190),
    ]
    for x1, y1, x2, y2, c, lx, ly in pairs:
        ln(canvas, x1, y1, x2, y2)
        lab(canvas, lx, ly, 14, 12, c, 6.5)
    # Attributes, ellipses
    for text, x, y, w in [
        ("id(PK)", 16, 25, 46), ("学号", 70, 25, 40), ("姓名", 16, 126, 40), ("专业", 70, 126, 40),
        ("id(PK)", 172, 25, 46), ("名称", 226, 25, 40), ("类别", 172, 126, 40), ("状态", 226, 126, 40),
        ("id(PK)", 330, 25, 46), ("标题", 384, 25, 40), ("时间", 330, 126, 40), ("容量", 384, 126, 40),
        ("id(PK)", 16, 195, 46), ("用户名", 70, 195, 48), ("角色", 43, 286, 40),
        ("id(PK)", 172, 195, 46), ("金额", 226, 195, 40), ("类型", 172, 286, 40), ("审核状态", 222, 286, 55),
        ("id(PK)", 330, 195, 46), ("标题", 384, 195, 40), ("置顶", 330, 286, 40), ("发布时间", 378, 286, 58),
        ("状态", 126, 80, 40), ("角色", 126, 150, 40), ("报名状态", 292, 196, 55),
    ]:
        attr(canvas, x, y, text, w)


def draw_membership(canvas):
    entity(canvas, 45, 68, "学生")
    relation(canvas, 183, 62, "加入")
    entity(canvas, 325, 68, "社团")
    ln(canvas, 109, 82, 183, 82)
    ln(canvas, 233, 82, 325, 82)
    lab(canvas, 118, 61, 16, 12, "M")
    lab(canvas, 300, 61, 16, 12, "N")
    for text, x, y, w in [
        ("id(PK)", 35, 18, 46), ("学号", 90, 18, 40), ("姓名", 35, 120, 40), ("专业", 90, 120, 40),
        ("角色", 160, 18, 40), ("状态", 218, 18, 40), ("加入时间", 176, 120, 58),
        ("id(PK)", 315, 18, 46), ("名称", 370, 18, 40), ("类别", 315, 120, 40), ("状态", 370, 120, 40),
    ]:
        attr(canvas, x, y, text, w)


def draw_application(canvas):
    entity(canvas, 45, 68, "学生")
    relation(canvas, 183, 62, "提交申请")
    entity(canvas, 325, 68, "社团")
    ln(canvas, 109, 82, 183, 82)
    ln(canvas, 233, 82, 325, 82)
    lab(canvas, 118, 61, 16, 12, "M")
    lab(canvas, 300, 61, 16, 12, "N")
    for text, x, y, w in [
        ("id(PK)", 35, 18, 46), ("学号", 90, 18, 40), ("姓名", 35, 120, 40),
        ("申请理由", 145, 18, 58), ("审核状态", 220, 18, 58), ("审核人", 148, 120, 50), ("审核时间", 220, 120, 58),
        ("id(PK)", 315, 18, 46), ("名称", 370, 18, 40), ("类别", 315, 120, 40),
    ]:
        attr(canvas, x, y, text, w)


def draw_activity(canvas):
    entity(canvas, 35, 28, "社团")
    relation(canvas, 184, 23, "发布")
    entity(canvas, 330, 28, "活动")
    ln(canvas, 99, 42, 184, 42)
    ln(canvas, 234, 42, 330, 42)
    lab(canvas, 112, 21, 16, 12, "1")
    lab(canvas, 304, 21, 16, 12, "N")
    entity(canvas, 35, 145, "学生")
    relation(canvas, 184, 140, "报名")
    ln(canvas, 99, 159, 184, 159)
    ln(canvas, 234, 159, 362, 56)
    lab(canvas, 112, 138, 16, 12, "M")
    lab(canvas, 303, 100, 16, 12, "N")
    for text, x, y, w in [
        ("id(PK)", 25, 75, 46), ("名称", 80, 75, 40), ("id(PK)", 320, 75, 46), ("标题", 375, 75, 40),
        ("时间", 320, 120, 40), ("容量", 375, 120, 40), ("id(PK)", 25, 192, 46), ("学号", 80, 192, 40),
        ("报名状态", 150, 192, 55), ("报名时间", 220, 192, 55), ("备注", 290, 192, 40),
    ]:
        attr(canvas, x, y, text, w)


def draw_fund_notice(canvas):
    entity(canvas, 185, 65, "社团")
    entity(canvas, 35, 65, "经费")
    entity(canvas, 335, 65, "公告")
    relation(canvas, 116, 59, "产生")
    relation(canvas, 266, 59, "发布")
    ln(canvas, 99, 79, 116, 79)
    ln(canvas, 166, 79, 185, 79)
    ln(canvas, 249, 79, 266, 79)
    ln(canvas, 316, 79, 335, 79)
    lab(canvas, 100, 58, 16, 12, "N")
    lab(canvas, 166, 58, 16, 12, "1")
    lab(canvas, 249, 58, 16, 12, "1")
    lab(canvas, 316, 58, 16, 12, "N")
    for text, x, y, w in [
        ("id(PK)", 25, 18, 46), ("金额", 80, 18, 40), ("类型", 25, 116, 40), ("审核状态", 75, 116, 55),
        ("id(PK)", 175, 18, 46), ("名称", 230, 18, 40), ("id(PK)", 325, 18, 46), ("标题", 380, 18, 40),
        ("置顶", 325, 116, 40), ("发布时间", 372, 116, 58),
    ]:
        attr(canvas, x, y, text, w)


def patch_styles(path: Path):
    ns = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
    ET.register_namespace("w", ns["w"])
    def qn(tag):
        p, n = tag.split(":")
        return f"{{{ns[p]}}}{n}"
    def ensure(parent, tag):
        el = parent.find(tag, ns)
        if el is None:
            el = ET.Element(qn(tag))
            parent.append(el)
        return el
    def set_style(root, sid, east, size, bold, first="0", before="0", after="0"):
        st = root.find(f".//w:style[@w:styleId='{sid}']", ns)
        if st is None:
            return
        ppr = ensure(st, "w:pPr")
        rpr = ensure(st, "w:rPr")
        spacing = ensure(ppr, "w:spacing")
        spacing.set(qn("w:line"), "360")
        spacing.set(qn("w:lineRule"), "exact")
        spacing.set(qn("w:before"), before)
        spacing.set(qn("w:after"), after)
        ind = ensure(ppr, "w:ind")
        ind.set(qn("w:firstLine"), first)
        fonts = ensure(rpr, "w:rFonts")
        fonts.set(qn("w:eastAsia"), east)
        fonts.set(qn("w:ascii"), "Times New Roman")
        fonts.set(qn("w:hAnsi"), "Times New Roman")
        sz = ensure(rpr, "w:sz")
        sz.set(qn("w:val"), size)
        ensure(rpr, "w:szCs").set(qn("w:val"), size)
        b = rpr.find("w:b", ns)
        if bold:
            if b is None:
                b = ET.Element(qn("w:b"))
                rpr.append(b)
            b.set(qn("w:val"), "1")
        elif b is not None:
            rpr.remove(b)
    with zipfile.ZipFile(path, "r") as zin:
        entries = {info.filename: zin.read(info.filename) for info in zin.infolist()}
    root = ET.fromstring(entries["word/styles.xml"])
    set_style(root, "a1", "宋体", "24", False, first="480")
    set_style(root, "1", "黑体", "28", True, before="120", after="120")
    set_style(root, "21", "宋体", "28", True, before="120", after="120")
    set_style(root, "31", "宋体", "24", True, before="60", after="60")
    set_style(root, "TOC1", "宋体", "24", True)
    set_style(root, "TOC2", "宋体", "24", False)
    set_style(root, "TOC3", "宋体", "24", False)
    xml = ET.tostring(root, encoding="utf-8", xml_declaration=True).decode("utf-8")
    xml = re.sub(r'\s+xmlns:ns1="http://schemas\.openxmlformats\.org/markup-compatibility/2006"', "", xml)
    xml = re.sub(r'\s+ns1:Ignorable="[^"]*"', "", xml)
    entries["word/styles.xml"] = xml.encode("utf-8")
    fd, tmp = tempfile.mkstemp(suffix=".docx", dir=str(path.parent))
    os.close(fd)
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for name, data in entries.items():
            zout.writestr(name, data)
    shutil.move(tmp, path)


def main():
    if DST.exists():
        DST.unlink()
    shutil.copy2(SRC, DST)
    word = win32.Dispatch("Word.Application")
    word.Visible = False
    doc = word.Documents.Open(str(DST))
    try:
        # Remove old floating canvases.
        while doc.Shapes.Count > 0:
            doc.Shapes.Item(1).Delete()
        # Remove prompt-word residue just in case.
        for old in ["（可编辑文本表格）", "可编辑文本表格", "可编辑", "可修改", "可更改", "editable"]:
            find = doc.Content.Find
            find.ClearFormatting()
            find.Replacement.ClearFormatting()
            find.Execute(FindText=old, ReplaceWith="", Replace=2)
        for caption, width, height, drawer in [
            ("图1 系统数据流图", 415, 315, draw_flow),
            ("图2 系统整体架构图", 415, 338, draw_structure),
            ("图3 总E-R图", 415, 345, draw_total_er),
            ("图4 学生与社团成员分E-R图", 415, 152, draw_membership),
            ("图5 入社申请分E-R图", 415, 152, draw_application),
            ("图6 活动报名分E-R图", 415, 220, draw_activity),
            ("图7 经费与公告分E-R图", 415, 152, draw_fund_notice),
        ]:
            insert_diagram(word, doc, caption, width, height, drawer)
        for i in range(1, doc.InlineShapes.Count + 1):
            ish = doc.InlineShapes.Item(i)
            pf = ish.Range.Paragraphs.Item(1).Format
            pf.Alignment = CENTER
            pf.FirstLineIndent = 0
            pf.LineSpacingRule = LINE_AT_LEAST
            pf.LineSpacing = ish.Height + 10
            pf.SpaceBefore = 0
            pf.SpaceAfter = 6
        for p in doc.Paragraphs:
            txt = clean(p.Range.Text)
            if re.match(r"^[图表]\d+", txt):
                fmt_caption(p)
        for toc in doc.TablesOfContents:
            toc.Update()
        doc.Fields.Update()
        doc.Save()
    finally:
        doc.Close(False)
        word.Quit()
    patch_styles(DST)
    print(DST)


if __name__ == "__main__":
    main()
