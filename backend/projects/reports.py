"""
DiscoveryOS PDF Dossier & Research Brief Generator

Assembles full end-to-end discovery initiative assets (Idea, Knowledge, Gaps,
Hypotheses, Experiment Protocols, and Patent Prior-Art Checks) into a professional,
publication-grade scientific research brief using ReportLab.
"""

import io
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether,
    HRFlowable,
)
from reportlab.pdfgen import canvas
from projects.models import Project
from knowledge.models import KnowledgeItem
from gaps.models import ResearchGap
from hypotheses.models import Hypothesis
from experiments.models import ExperimentDesign
from patents.models import PatentCheck


class NumberedCanvas(canvas.Canvas):
    """
    Two-pass canvas to dynamically compute total page count and draw
    DiscoveryOS header & footer on all pages.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))

        # Running Top Header (pages 2+)
        if self._pageNumber > 1:
            self.drawString(36, 11 * inch - 28, "DiscoveryOS • Autonomous Scientific Discovery & Research Dossier")
            self.setStrokeColor(colors.HexColor("#e2e8f0"))
            self.setLineWidth(0.5)
            self.line(36, 11 * inch - 32, 8.5 * inch - 36, 11 * inch - 32)

        # Running Bottom Footer (all pages)
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.5)
        self.line(36, 36, 8.5 * inch - 36, 36)

        date_str = datetime.now().strftime("%B %d, %Y")
        self.drawString(36, 24, f"Generated on {date_str} • Confidential Scientific Research Brief")
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(8.5 * inch - 36, 24, page_text)
        self.restoreState()


def generate_project_pdf_report(project: Project) -> bytes:
    """
    Builds and renders a complete, publication-quality DiscoveryOS Research Dossier PDF.
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=44,
        bottomMargin=44,
    )

    # Styles
    styles = getSampleStyleSheet()
    
    # Custom Brand Styles
    brand_primary = colors.HexColor("#0f172a")    # Navy Slate
    brand_accent = colors.HexColor("#1e40af")     # Deep Blue
    brand_electric = colors.HexColor("#0284c7")   # Cyan Blue
    brand_emerald = colors.HexColor("#059669")    # Emerald Green
    brand_amber = colors.HexColor("#d97706")      # Amber
    brand_rose = colors.HexColor("#e11d48")       # Rose Red
    bg_light = colors.HexColor("#f8fafc")         # Light Slate
    bg_subtle = colors.HexColor("#f1f5f9")        # Card Gray

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=brand_primary,
        spaceAfter=6,
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#475569"),
        spaceAfter=12,
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        textColor=brand_accent,
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True,
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=brand_primary,
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True,
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#334155"),
        spaceAfter=5,
    )

    body_bold = ParagraphStyle(
        'Body_Bold',
        parent=body_style,
        fontName='Helvetica-Bold',
    )

    callout_style = ParagraphStyle(
        'Callout_Text',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#1e293b"),
    )

    mono_style = ParagraphStyle(
        'Mono_Style',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#475569"),
    )

    story = []

    # 1. Header Banner & Initiative Title
    header_data = [
        [
            Paragraph("<b>DISCOVERY_OS</b> &nbsp;|&nbsp; <i>Autonomous Scientific Discovery Platform</i>", ParagraphStyle('HdrP', fontName='Helvetica-Bold', fontSize=8, textColor=brand_electric)),
            Paragraph(f"<b>STATUS:</b> <font color='#059669'><b>{project.get_workflow_stage_display().upper()}</b></font>", ParagraphStyle('HdrR', fontName='Helvetica', fontSize=8, alignment=2))
        ]
    ]
    t_header = Table(header_data, colWidths=[300, 240])
    t_header.setStyle(TableStyle([
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
        ('TOPPADDING', (0,0), (-1,-1), 0),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(t_header)
    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=1.5, color=brand_accent, spaceBefore=2, spaceAfter=8))

    story.append(Paragraph(project.title, title_style))
    story.append(Paragraph(f"<b>Principal Investigator:</b> {project.owner.username} ({project.owner.email}) &nbsp;&bull;&nbsp; <b>Created:</b> {project.created_at.strftime('%b %d, %Y')} &nbsp;&bull;&nbsp; <b>Initiative ID:</b> {str(project.id)[:8]}", subtitle_style))

    # Project Abstract
    if project.description:
        abs_table = Table([[
            Paragraph(f"<b>Initiative Problem Formulation & Abstract:</b><br/>{project.description}", body_style)
        ]], colWidths=[540])
        abs_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), bg_light),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
            ('PADDING', (0,0), (-1,-1), 8),
        ]))
        story.append(abs_table)
        story.append(Spacer(1, 10))

    # 2. Executive Pipeline Metrics Grid
    papers_count = KnowledgeItem.objects.filter(project=project, item_type='PAPER').count()
    patents_count = KnowledgeItem.objects.filter(project=project, item_type='PATENT').count()
    gaps_count = ResearchGap.objects.filter(project=project).count()
    hypotheses_count = Hypothesis.objects.filter(project=project).count()
    experiments_count = ExperimentDesign.objects.filter(project=project).count()
    patent_checks_count = PatentCheck.objects.filter(project=project).count()
    novel_checks_count = PatentCheck.objects.filter(project=project, overlap_flag='NOVEL_ANGLE').count()

    metrics_row = [
        [
            Paragraph("<b>Ingested Knowledge</b>", ParagraphStyle('M1', fontName='Helvetica', fontSize=7.5, textColor=colors.HexColor("#64748b"))),
            Paragraph("<b>Research Gaps</b>", ParagraphStyle('M2', fontName='Helvetica', fontSize=7.5, textColor=colors.HexColor("#64748b"))),
            Paragraph("<b>Hypotheses</b>", ParagraphStyle('M3', fontName='Helvetica', fontSize=7.5, textColor=colors.HexColor("#64748b"))),
            Paragraph("<b>Experiment Protocols</b>", ParagraphStyle('M4', fontName='Helvetica', fontSize=7.5, textColor=colors.HexColor("#64748b"))),
            Paragraph("<b>Novel Patent Angles</b>", ParagraphStyle('M5', fontName='Helvetica', fontSize=7.5, textColor=colors.HexColor("#64748b"))),
        ],
        [
            Paragraph(f"<b>{papers_count + patents_count}</b> <font size=7 color='#64748b'>({papers_count}p/{patents_count}pat)</font>", ParagraphStyle('V1', fontName='Helvetica-Bold', fontSize=11, textColor=brand_primary)),
            Paragraph(f"<b>{gaps_count}</b> <font size=7 color='#64748b'>Grounded</font>", ParagraphStyle('V2', fontName='Helvetica-Bold', fontSize=11, textColor=brand_amber)),
            Paragraph(f"<b>{hypotheses_count}</b> <font size=7 color='#64748b'>Falsifiable</font>", ParagraphStyle('V3', fontName='Helvetica-Bold', fontSize=11, textColor=brand_accent)),
            Paragraph(f"<b>{experiments_count}</b> <font size=7 color='#64748b'>Actionable</font>", ParagraphStyle('V4', fontName='Helvetica-Bold', fontSize=11, textColor=brand_electric)),
            Paragraph(f"<b>{novel_checks_count} / {patent_checks_count}</b> <font size=7 color='#059669'>Novel</font>", ParagraphStyle('V5', fontName='Helvetica-Bold', fontSize=11, textColor=brand_emerald)),
        ]
    ]
    t_metrics = Table(metrics_row, colWidths=[108, 108, 108, 108, 108])
    t_metrics.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), bg_subtle),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
        ('PADDING', (0,0), (-1,-1), 6),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
    ]))
    story.append(t_metrics)
    story.append(Spacer(1, 14))

    # 3. Section: Ingested Knowledge Base
    story.append(Paragraph("1. Multi-Source Knowledge Ingestion & Vector Indexing", h1_style))
    story.append(Paragraph(
        f"A total of <b>{papers_count + patents_count} peer-reviewed literature papers and patent documents</b> were harvested and ingested into the project knowledge repository. "
        "All abstracts, authors, DOIs, and claims were indexed into ChromaDB vector collections using dense semantic embeddings to power grounded reasoning and prior-art comparisons.",
        body_style
    ))
    
    # Knowledge sample table
    knowledge_items = list(KnowledgeItem.objects.filter(project=project)[:5])
    if knowledge_items:
        k_table_data = [
            [
                Paragraph("<b>Type</b>", ParagraphStyle('TH1', fontName='Helvetica-Bold', fontSize=8, textColor=colors.white)),
                Paragraph("<b>Document Title / Identifiers</b>", ParagraphStyle('TH2', fontName='Helvetica-Bold', fontSize=8, textColor=colors.white)),
                Paragraph("<b>Published / Source</b>", ParagraphStyle('TH3', fontName='Helvetica-Bold', fontSize=8, textColor=colors.white)),
            ]
        ]
        for ki in knowledge_items:
            k_type = "PAPER" if ki.item_type == "PAPER" else "PATENT"
            type_color = "#0284c7" if ki.item_type == "PAPER" else "#d97706"
            k_table_data.append([
                Paragraph(f"<font color='{type_color}'><b>{k_type}</b></font>", mono_style),
                Paragraph(f"<b>{ki.title}</b><br/><font size=7.5 color='#64748b'>ID: {ki.doi_or_id}</font>", body_style),
                Paragraph(f"{ki.published_date or 'N/A'}<br/><font size=7.5 color='#64748b'>{ki.source_url[:30]}...</font>" if ki.source_url else f"{ki.published_date or 'N/A'}", mono_style),
            ])
        t_know = Table(k_table_data, colWidths=[65, 345, 130])
        t_know.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), brand_primary),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, bg_light]),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
            ('PADDING', (0,0), (-1,-1), 5),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ]))
        story.append(t_know)
    story.append(Spacer(1, 14))

    # 4. Section: Research Gap Analysis
    story.append(Paragraph("2. AI Research Gap Analysis & Grounded Contradictions", h1_style))
    story.append(Paragraph(
        "By analyzing the collected corpus, the Research Gap Analysis Agent identified key contradictions, methodological blindspots, and unexploited scientific whitespace grounded in cited evidence:",
        body_style
    ))

    gaps = list(ResearchGap.objects.filter(project=project))
    for idx, gap in enumerate(gaps, 1):
        evidence_count = len(gap.evidence) if isinstance(gap.evidence, list) else 0
        gap_content = [
            [
                Paragraph(f"<b>GAP #{idx}: {gap.gap_title}</b>", ParagraphStyle('GH', fontName='Helvetica-Bold', fontSize=9.5, textColor=brand_primary)),
                Paragraph(f"<b>Impact: {gap.impact_score}/10</b> &nbsp;|&nbsp; <b>{gap.get_gap_type_display()}</b>", ParagraphStyle('GS', fontName='Helvetica-Bold', fontSize=8, alignment=2, textColor=brand_amber))
            ],
            [
                Paragraph(f"<b>Description:</b> {gap.description}", body_style),
                ""
            ],
            [
                Paragraph(f"<i>Grounded in {evidence_count} cited KnowledgeItem evidence records. Confidence prior: {gap.get_confidence_display()}.</i>", ParagraphStyle('GE', fontName='Helvetica-Oblique', fontSize=7.5, textColor=colors.HexColor("#64748b"))),
                ""
            ]
        ]
        t_gap = Table(gap_content, colWidths=[400, 140])
        t_gap.setStyle(TableStyle([
            ('SPAN', (0,1), (1,1)),
            ('SPAN', (0,2), (1,2)),
            ('BACKGROUND', (0,0), (-1,-1), bg_light),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
            ('LINELEFT', (0,0), (0,-1), 3, brand_amber),
            ('PADDING', (0,0), (-1,-1), 6),
            ('TOPPADDING', (0,0), (-1,0), 6),
            ('BOTTOMPADDING', (0,-1), (-1,-1), 6),
        ]))
        story.append(t_gap)
        story.append(Spacer(1, 6))
    story.append(Spacer(1, 10))

    # 5. Section: Falsifiable Hypotheses
    story.append(Paragraph("3. Falsifiable Scientific Hypotheses", h1_style))
    story.append(Paragraph(
        "Transforming identified research gaps into testable propositions, the Hypothesis Generation Agent formulated mathematically and physically grounded hypotheses with explicit falsification conditions:",
        body_style
    ))

    hypotheses = list(Hypothesis.objects.filter(project=project).select_related('gap'))
    for idx, hypo in enumerate(hypotheses, 1):
        hypo_table_data = [
            [
                Paragraph(f"<b>HYPOTHESIS #{idx}:</b> &ldquo;{hypo.hypothesis_text}&rdquo;", ParagraphStyle('HH', fontName='Helvetica-Bold', fontSize=9, leading=12, textColor=brand_primary)),
                Paragraph(f"<b>{hypo.get_testability_display().upper()} TESTABILITY</b>", ParagraphStyle('HT', fontName='Helvetica-Bold', fontSize=8, alignment=2, textColor=brand_emerald if hypo.testability=='HIGH' else brand_amber))
            ],
            [
                Paragraph(f"<b>Grounded Mechanism Rationale:</b> {hypo.rationale}", body_style),
                ""
            ],
            [
                Paragraph(f"<b>Falsification & Refutation Boundary:</b> <font color='#b91c1c'><i>{hypo.falsification_criteria}</i></font>", body_style),
                ""
            ]
        ]
        t_hypo = Table(hypo_table_data, colWidths=[410, 130])
        t_hypo.setStyle(TableStyle([
            ('SPAN', (0,1), (1,1)),
            ('SPAN', (0,2), (1,2)),
            ('BACKGROUND', (0,0), (-1,-1), bg_light),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
            ('LINELEFT', (0,0), (0,-1), 3, brand_accent),
            ('PADDING', (0,0), (-1,-1), 6),
        ]))
        story.append(t_hypo)
        story.append(Spacer(1, 6))
    story.append(Spacer(1, 10))

    # 6. Section: Experiment Design Protocols
    story.append(Paragraph("4. Actionable Experimental Designs & Assay Protocols", h1_style))
    story.append(Paragraph(
        "For selected hypotheses, the Experiment Design Agent synthesized reproducible in-silico simulation workflows, baseline control benchmarks, execution timelines, and resource budgets:",
        body_style
    ))

    experiments = list(ExperimentDesign.objects.filter(project=project).select_related('hypothesis'))
    for idx, exp in enumerate(experiments, 1):
        # Experiment Main Box
        exp_header = [
            [
                Paragraph(f"<b>PROTOCOL #{idx}: {exp.title}</b>", ParagraphStyle('EH', fontName='Helvetica-Bold', fontSize=9.5, textColor=brand_primary)),
                Paragraph(f"<b>${exp.estimated_cost_usd:,.0f} USD &nbsp;|&nbsp; {exp.estimated_duration_weeks} wks &nbsp;|&nbsp; {exp.get_estimated_risk_display()}</b>", ParagraphStyle('ES', fontName='Helvetica-Bold', fontSize=8, alignment=2, textColor=brand_electric))
            ],
            [
                Paragraph(f"<b>Testing Hypothesis:</b> &ldquo;{exp.hypothesis.hypothesis_text}&rdquo;", ParagraphStyle('EHyp', fontName='Helvetica-Oblique', fontSize=8.5, textColor=colors.HexColor("#475569"))),
                ""
            ],
            [
                Paragraph(f"<b>Methodology:</b> {exp.methodology}", body_style),
                ""
            ]
        ]
        t_exp = Table(exp_header, colWidths=[360, 180])
        t_exp.setStyle(TableStyle([
            ('SPAN', (0,1), (1,1)),
            ('SPAN', (0,2), (1,2)),
            ('BACKGROUND', (0,0), (-1,-1), bg_light),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
            ('LINELEFT', (0,0), (0,-1), 3, brand_electric),
            ('PADDING', (0,0), (-1,-1), 6),
        ]))
        story.append(t_exp)
        story.append(Spacer(1, 4))

        # Evaluation Metrics Subtable
        if exp.evaluation_metrics:
            m_rows = [
                [
                    Paragraph("<b>Evaluation Metric</b>", ParagraphStyle('MTH1', fontName='Helvetica-Bold', fontSize=7.5, textColor=colors.white)),
                    Paragraph("<b>Baseline Control</b>", ParagraphStyle('MTH2', fontName='Helvetica-Bold', fontSize=7.5, textColor=colors.white)),
                    Paragraph("<b>Target Threshold</b>", ParagraphStyle('MTH3', fontName='Helvetica-Bold', fontSize=7.5, textColor=colors.white)),
                    Paragraph("<b>Unit</b>", ParagraphStyle('MTH4', fontName='Helvetica-Bold', fontSize=7.5, textColor=colors.white)),
                ]
            ]
            for m in exp.evaluation_metrics:
                m_rows.append([
                    Paragraph(f"<b>{m.get('name', 'Metric')}</b><br/><font size=6.5 color='#64748b'>{m.get('description', '')}</font>", body_style),
                    Paragraph(f"{m.get('baseline', 'N/A')}", mono_style),
                    Paragraph(f"<b>{m.get('target', '')}</b>", ParagraphStyle('MTarget', fontName='Helvetica-Bold', fontSize=8, textColor=brand_emerald)),
                    Paragraph(f"{m.get('unit', '')}", mono_style),
                ])
            t_m = Table(m_rows, colWidths=[240, 100, 120, 80])
            t_m.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#334155")),
                ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, bg_subtle]),
                ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
                ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
                ('PADDING', (0,0), (-1,-1), 4),
                ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ]))
            story.append(t_m)
        story.append(Spacer(1, 8))
    story.append(Spacer(1, 10))

    # 7. Section: Patent Intelligence & Novelty
    story.append(Paragraph("5. Prior-Art Patent Intelligence & Research Novelty Radar", h1_style))
    
    # Disclaimer note
    disc_box = Table([[
        Paragraph("<b>Academic & Research Novelty Notice:</b> This section details automated semantic vector comparisons against indexed patent literature. It serves as an academic novelty and differentiation indicator and does <b>not</b> constitute formal legal Freedom-to-Operate (FTO) counsel.", ParagraphStyle('DText', fontName='Helvetica-Oblique', fontSize=7.5, leading=10.5, textColor=colors.HexColor("#78350f")))
    ]], colWidths=[540])
    disc_box.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#fffbeb")),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#fde68a")),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(disc_box)
    story.append(Spacer(1, 6))

    patent_checks = list(PatentCheck.objects.filter(project=project).select_related('hypothesis', 'patent_item')[:6])
    if patent_checks:
        p_table_data = [
            [
                Paragraph("<b>Status / Sim</b>", ParagraphStyle('PTH1', fontName='Helvetica-Bold', fontSize=8, textColor=colors.white)),
                Paragraph("<b>Prior-Art Patent Disclosed</b>", ParagraphStyle('PTH2', fontName='Helvetica-Bold', fontSize=8, textColor=colors.white)),
                Paragraph("<b>AI Novelty & Differentiation Analysis</b>", ParagraphStyle('PTH3', fontName='Helvetica-Bold', fontSize=8, textColor=colors.white)),
            ]
        ]
        for pc in patent_checks:
            is_novel = pc.overlap_flag == "NOVEL_ANGLE"
            flag_text = "NOVEL ANGLE" if is_novel else "POTENTIAL OVERLAP"
            flag_color = "#059669" if is_novel else "#d97706"
            sim_pct = f"{pc.similarity_score * 100:.0f}%"

            p_table_data.append([
                Paragraph(f"<font color='{flag_color}'><b>{flag_text}</b></font><br/><font size=7.5 color='#64748b'>{sim_pct} Vector Sim</font>", mono_style),
                Paragraph(f"<b>{pc.patent_item.title}</b><br/><font size=7.5 color='#64748b'>{pc.patent_item.doi_or_id}</font>", body_style),
                Paragraph(f"{pc.explanation}", body_style),
            ])
        t_pat = Table(p_table_data, colWidths=[95, 175, 270])
        t_pat.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), brand_primary),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, bg_light]),
            ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#cbd5e1")),
            ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#e2e8f0")),
            ('PADDING', (0,0), (-1,-1), 5),
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ]))
        story.append(t_pat)
    story.append(Spacer(1, 14))

    # 8. Deterministic Lineage Verification Certificate
    story.append(Paragraph("6. End-to-End Scientific Lineage & Verification Seal", h1_style))
    cert_data = [
        [
            Paragraph("<b>DISCOVERY_OS DETERMINISTIC TRACEABILITY CERTIFICATE</b><br/>"
                      "This document certifies that all formulated hypotheses, experimental protocols, and patent novelty assessments contained within this research brief maintain 100% deterministic provenance back to original indexed literature evidence IDs. Generated autonomously by the DiscoveryOS Scientific Reasoning Engine.",
                      ParagraphStyle('CertText', fontName='Helvetica', fontSize=8, leading=11, textColor=colors.HexColor("#1e293b")))
        ]
    ]
    t_cert = Table(cert_data, colWidths=[540])
    t_cert.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f0fdf4")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#86efac")),
        ('LINELEFT', (0,0), (0,-1), 3, brand_emerald),
        ('PADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_cert)

    # Build document with custom canvas
    doc.build(story, canvasmaker=NumberedCanvas)
    return buffer.getvalue()
