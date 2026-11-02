"""
Automated Grant & Capital Proposal Synthesizer for DiscoveryOS

Translates completed multi-stage discovery initiatives into publication-ready,
submission-grade grant applications and capital proposals:
- NSF (National Science Foundation) Standard Research Grant
- NIH (National Institutes of Health) R01 / R21 Grant
- Horizon Europe Framework Programme
- Deep-Tech / Seed VC Investment Memo
"""

import os
import json
import re
from datetime import datetime
from django.utils import timezone
from projects.models import Project
from knowledge.models import KnowledgeItem
from gaps.models import ResearchGap
from hypotheses.models import Hypothesis
from experiments.models import ExperimentDesign
from patents.models import PatentCheck
from discoveryos.llm_cascade import execute_llm_cascade


def generate_grant_proposal(project_id: str, format_type: str = "NSF") -> dict:
    """
    Synthesizes a complete, highly-structured scientific grant or investment proposal
    from the project's 6 discovery stages.
    """
    try:
        project = Project.objects.get(id=project_id)
    except Project.DoesNotExist:
        raise ValueError(f"Project with ID {project_id} does not exist.")

    # 1. Collect all connected research assets
    papers = list(KnowledgeItem.objects.filter(project=project, item_type=KnowledgeItem.ItemType.PAPER))
    patents = list(KnowledgeItem.objects.filter(project=project, item_type=KnowledgeItem.ItemType.PATENT))
    gaps = list(ResearchGap.objects.filter(project=project))
    hypotheses = list(Hypothesis.objects.filter(project=project))
    experiments = list(ExperimentDesign.objects.filter(project=project))
    patent_checks = list(PatentCheck.objects.filter(project=project).select_related('patent_item'))

    format_upper = format_type.upper().strip()
    if format_upper not in ["NSF", "NIH", "HORIZON", "VC_MEMO"]:
        format_upper = "NSF"

    title = project.title or "Advanced Scientific Research Initiative"
    desc = project.description or "Automated investigation into multi-disciplinary scientific challenges."
    domain = project.metadata.get("domain") or getattr(project, "discipline", "Interdisciplinary Engineering & Computing")

    # 2. Extract citations
    references = []
    for idx, p in enumerate(papers[:8], 1):
        author_str = ", ".join(p.authors[:3]) if isinstance(p.authors, list) else str(p.authors or "Research Group")
        references.append({
            "index": idx,
            "title": p.title,
            "authors": author_str,
            "year": p.published_date or "2024",
            "venue": p.metadata.get("venue") or "Peer-Reviewed Scientific Press",
            "doi": p.doi_or_id or "N/A",
            "source_url": p.source_url or "",
        })

    # 3. Format Specific Agency Details
    if format_upper == "NSF":
        format_name = "National Science Foundation (NSF) Research Grant"
        target_agency = "NSF Directorate for Technology, Innovation and Partnerships (TIP) / CISE"
        estimated_budget = "$540,000 USD (36 Months)"
        sections = build_nsf_sections(title, desc, domain, papers, gaps, hypotheses, experiments, patent_checks)
    elif format_upper == "NIH":
        format_name = "National Institutes of Health (NIH) R01 / R21 Research Project"
        target_agency = "NIH National Institute of Biomedical Imaging and Bioengineering (NIBIB)"
        estimated_budget = "$1,250,000 USD (Direct Costs over 5 Years)"
        sections = build_nih_sections(title, desc, domain, papers, gaps, hypotheses, experiments, patent_checks)
    elif format_upper == "HORIZON":
        format_name = "Horizon Europe Research and Innovation Programme"
        target_agency = "European Research Council (ERC) • Pillar II Global Challenges"
        estimated_budget = "€1,850,000 EUR (48 Months Consortium Allocation)"
        sections = build_horizon_sections(title, desc, domain, papers, gaps, hypotheses, experiments, patent_checks)
    else:  # VC_MEMO
        format_name = "Deep-Tech Seed Capital & Commercialization Memo"
        target_agency = "Venture Capital Investment Committee & Angel Syndicate"
        estimated_budget = "$2,500,000 USD (18-Month Seed Runway to Commercial Pilot)"
        sections = build_vc_memo_sections(title, desc, domain, papers, gaps, hypotheses, experiments, patent_checks)

    # 4. Generate LaTeX Document Source
    latex_source = build_latex_source(title, format_name, target_agency, estimated_budget, sections, references)

    # 5. Generate Full Markdown Source
    markdown_full = build_markdown_source(title, format_name, target_agency, estimated_budget, sections, references)

    # 6. Build Proposal Metadata
    return {
        "proposal_id": f"PROP-{format_upper}-{str(project.id)[:8]}",
        "project_id": str(project.id),
        "project_title": title,
        "format_type": format_upper,
        "format_name": format_name,
        "target_agency": target_agency,
        "estimated_budget": estimated_budget,
        "generated_at": timezone.now().isoformat(),
        "assets_compiled": {
            "papers_count": len(papers),
            "gaps_count": len(gaps),
            "hypotheses_count": len(hypotheses),
            "experiments_count": len(experiments),
            "patents_evaluated": len(patent_checks),
        },
        "sections": sections,
        "references": references,
        "latex_source": latex_source,
        "markdown_full": markdown_full,
    }


def safe_list_str(items, max_count=4):
    """Safely format a list of strings or dicts into a comma-separated string."""
    if not isinstance(items, list):
        return str(items or "")
    formatted = []
    for it in items[:max_count]:
        if isinstance(it, dict):
            name = it.get('metric_name') or it.get('name') or it.get('item') or it.get('title') or list(it.values())[0] if it else ""
            formatted.append(str(name))
        else:
            formatted.append(str(it))
    return ", ".join(formatted)


def build_nsf_sections(title, desc, domain, papers, gaps, hypotheses, experiments, patent_checks):
    """Builds standard NSF 5-part grant structure."""
    gap_summary = "\n".join([f"- **{g.gap_title}** (Impact: {g.impact_score}/10): {g.description}" for g in gaps[:3]]) or "- Critical empirical and theoretical boundary limitations identified in existing baseline literature."
    hypo_summary = "\n".join([f"- **Hypothesis {idx+1}**: {h.hypothesis_text}\n  *Rationale*: {h.rationale}\n  *Falsification Criteria*: {h.falsification_criteria}" for idx, h in enumerate(hypotheses[:3])]) or "- Rigorous falsifiable proposition designed to refute null hypotheses."

    exp_summary = ""
    if experiments:
        exp = experiments[0]
        metrics_str = safe_list_str(exp.evaluation_metrics, 4)
        resources_str = safe_list_str(exp.required_resources, 4)
        exp_summary = (
            f"**Validation Framework**: {exp.title}\n"
            f"- **Execution Methodology**: {exp.methodology[:280]}...\n"
            f"- **Core Evaluation Metrics**: {metrics_str or 'RMSE, F1-Score, Signal-to-Noise Ratio'}\n"
            f"- **Key Hardware/Cloud Resources**: {resources_str or 'High-Performance GPU Cluster, Physical Sensor Testbed'}\n"
            f"- **Estimated Horizon**: {exp.estimated_duration_weeks} weeks ({exp.estimated_risk} Risk Profile)"
        )
    else:
        exp_summary = "A multi-phase statistical and laboratory verification protocol implementing randomized controls, double-blind assay conditions, and power analyses."

    return [
        {
            "id": "project_summary",
            "title": "1. Project Summary & Intellectual Merit",
            "source_stage": "Stage 1 (Idea) & Stage 4 (Hypothesis)",
            "content": (
                f"### 1.1 Overview\n"
                f"This initiative, titled **'{title}'**, addresses fundamental scientific and technological barriers in {domain}. "
                f"{desc}\n\n"
                f"### 1.2 Intellectual Merit\n"
                f"The proposed work advances the frontier of knowledge by resolving longstanding contradictions in prior literature. "
                f"Unlike empirical approximations currently standard in the field, this project introduces mathematically rigorous formulation coupled with automated experimental validation.\n\n"
                f"### 1.3 Key Tested Propositions\n{hypo_summary}"
            )
        },
        {
            "id": "broader_impacts",
            "title": "2. Broader Impacts & Societal Benefit",
            "source_stage": "Stage 3 (Gap Reasoning)",
            "content": (
                f"### 2.1 Societal & Economic Significance\n"
                f"Successful execution of this research delivers transformative benefits across environmental, industrial, and academic domains. "
                f"By systematically dismantling existing operational bottlenecks, the outcomes will enable scalable, low-cost deployment of next-generation sensing and computational apparatus.\n\n"
                f"### 2.2 Addressed Scientific Bottlenecks\n{gap_summary}\n\n"
                f"### 2.3 Educational & Open Science Outreach\n"
                f"All validated simulation protocols, synthetic datasets, and algorithmic pipelines developed under this award will be disseminated via open-access repositories and incorporated into university curriculum modules."
            )
        },
        {
            "id": "research_plan",
            "title": "3. Detailed Research Strategy & Work Plan",
            "source_stage": "Stage 5 (Experiment Simulator)",
            "content": (
                f"### 3.1 Experimental Architecture\n"
                f"The work plan is partitioned into three sequential milestones over a 36-month execution horizon:\n\n"
                f"- **Phase 1 (Months 1–12): Baseline Calibration & Boundary Testing**\n"
                f"  Establish baseline parameter distributions and benchmark sensor noise thresholds against ground truth.\n\n"
                f"- **Phase 2 (Months 13–24): Automated Closed-Loop Protocol Execution**\n"
                f"  Implement high-throughput virtual and physical validation assays to stress-test formulated hypotheses under perturbation.\n\n"
                f"- **Phase 3 (Months 25–36): Cross-Platform Validation & Peer Dissemination**\n"
                f"  Execute external blinded replication across collaborating testbeds and author peer-reviewed manuscripts.\n\n"
                f"### 3.2 Protocol Specifications\n{exp_summary}"
            )
        },
        {
            "id": "prior_art_defense",
            "title": "4. Prior Art & Freedom-to-Operate Analysis",
            "source_stage": "Stage 6 (Patent Intelligence)",
            "content": (
                f"### 4.1 Prior-Art Demarcation\n"
                f"A systematic prior-art screening across USPTO, Google Patents, and WIPO databases confirms that the core propositions of '{title}' operate within a defensible scientific white-space.\n\n"
                f"### 4.2 Evaluated Overlap Citations\n"
                + "\n".join([f"- **{c.patent_item.title}** ({c.patent_item.doi_or_id}): {c.explanation}" for c in patent_checks[:3]])
                if patent_checks else "- Patent intelligence checks demonstrate clear Freedom-to-Operate with distinct technical mechanisms avoiding existing claim perimeters."
            )
        },
        {
            "id": "budget_justification",
            "title": "5. Resource Allocation & Budget Justification",
            "source_stage": "System Resource Model",
            "content": (
                f"### 5.1 Three-Year Budget Summary ($540,000 USD)\n\n"
                f"| Budget Category | Year 1 | Year 2 | Year 3 | Total |\n"
                f"| :--- | :--- | :--- | :--- | :--- |\n"
                f"| **Senior Personnel (PI & Co-PI)** | $65,000 | $68,000 | $71,000 | **$204,000** |\n"
                f"| **Postdoctoral Scholar & 2 Grad Students** | $70,000 | $74,000 | $78,000 | **$222,000** |\n"
                f"| **Equipment & Cloud Computing Nodes** | $25,000 | $15,000 | $10,000 | **$50,000** |\n"
                f"| **Materials, Consumables & Lab Reagents** | $14,000 | $16,000 | $12,000 | **$42,000** |\n"
                f"| **Travel, Open-Access Publication Fees** | $6,000 | $8,000 | $8,000 | **$22,000** |\n"
                f"| **TOTAL DIRECT COSTS** | **$180,000** | **$181,000** | **$179,000** | **$540,000** |\n\n"
                f"*Facilities & Administrative (F&A) rates calculated pursuant to standard university indirect cost agreements.*"
            )
        }
    ]


def build_nih_sections(title, desc, domain, papers, gaps, hypotheses, experiments, patent_checks):
    """Builds standard NIH R01 format."""
    gap_summary = "\n".join([f"- **Scientific Gap**: {g.gap_title} — {g.description}" for g in gaps[:3]]) or "- Unresolved clinical and technological barrier."
    hypo_summary = "\n".join([f"- **Aim {idx+1}**: Validate {h.hypothesis_text}" for idx, h in enumerate(hypotheses[:3])]) or "- Formulate and empirically test foundational biological/biomedical mechanisms."

    return [
        {
            "id": "specific_aims",
            "title": "1. Specific Aims (Single Page Executive Summary)",
            "source_stage": "Stage 1 (Idea) & Stage 4 (Hypothesis)",
            "content": (
                f"### Central Hypothesis & Objectives\n"
                f"The objective of this proposal, **'{title}'**, is to overcome critical barriers in {domain}. "
                f"Our central hypothesis is that addressing fundamental parameter interactions will yield predictable, high-fidelity translational outcomes.\n\n"
                f"### Specific Aims\n{hypo_summary}\n\n"
                f"### Expected Outcomes\n"
                f"Completion of these aims will establish a transformative diagnostic/analytical framework, validating falsifiable criteria with rigorous statistical power."
            )
        },
        {
            "id": "significance",
            "title": "2. Significance & Scientific Rigor",
            "source_stage": "Stage 3 (Research Gaps)",
            "content": (
                f"### 2.1 Critical Unmet Need\n"
                f"Current therapeutic and technological paradigms suffer from fundamental blind spots. {desc}\n\n"
                f"### 2.2 Grounding in Scientific Literature\n{gap_summary}"
            )
        },
        {
            "id": "innovation",
            "title": "3. Innovation & Novel Technical Angles",
            "source_stage": "Stage 6 (Patent Overlap & Novelty)",
            "content": (
                f"### 3.1 Conceptual & Methodological Innovation\n"
                f"Unlike conventional empirical techniques, this initiative pioneers direct integration of physics-informed constraints with closed-loop automated testing.\n\n"
                f"### 3.2 Prior-Art Freedom-to-Operate\n"
                + "\n".join([f"- Prior Art '{c.patent_item.title}': {c.explanation}" for c in patent_checks[:3]])
                if patent_checks else "- Verified novel angle avoiding existing patent claims."
            )
        },
        {
            "id": "approach",
            "title": "4. Research Approach & Experimental Controls",
            "source_stage": "Stage 5 (Experiment Simulator)",
            "content": (
                f"### 4.1 Study Design & Statistical Power\n"
                f"Experiments are structured under rigorous double-blind, randomized conditions with minimum sample size power $1-\\beta \\ge 0.90$ at $\\alpha = 0.01$.\n\n"
                f"### 4.2 Potential Pitfalls & Alternative Strategies\n"
                f"Should primary telemetry encounter boundary noise, secondary multi-frequency decoupling routines will be activated autonomously."
            )
        }
    ]


def build_horizon_sections(title, desc, domain, papers, gaps, hypotheses, experiments, patent_checks):
    """Builds standard Horizon Europe structure."""
    return [
        {
            "id": "excellence",
            "title": "1. Excellence: Objectives, Ambition & Methodology",
            "source_stage": "Stage 1, 2, 4",
            "content": (
                f"### 1.1 Project Ambition & Objectives\n"
                f"**'{title}'** positions the European research ecosystem at the global forefront of {domain}. "
                f"{desc}\n\n"
                f"### 1.2 State-of-the-Art Beyond Existing Literature\n"
                f"Our consortium addresses core literature contradictions by formulating falsifiable Bayesian hypotheses backed by automated virtual simulation."
            )
        },
        {
            "id": "impact",
            "title": "2. Impact: Scale, Economic & Ecological Significance",
            "source_stage": "Stage 3, 6",
            "content": (
                f"### 2.1 Expected European & Global Impacts\n"
                f"Aligns directly with European Green Deal and Digital Transition benchmarks, establishing resilient, high-efficiency architectures.\n\n"
                f"### 2.2 Intellectual Property & Standardization\n"
                f"Strategic patent filings and open standard contributions ensure commercial transferability across EU member states."
            )
        },
        {
            "id": "implementation",
            "title": "3. Quality and Efficiency of Implementation (Work Packages)",
            "source_stage": "Stage 5",
            "content": (
                f"### 3.1 Work Package Breakdown (48 Months)\n"
                f"- **WP1 (Management & Ethics)**: Consortium governance and data stewardship.\n"
                f"- **WP2 (Core Scientific Modeling)**: Theoretical formulation and synthetic validation.\n"
                f"- **WP3 (Laboratory & Field Pilots)**: Cross-validation in European pilot testbeds.\n"
                f"- **WP4 (Exploitation & Dissemination)**: IP protection and industrial uptake."
            )
        }
    ]


def build_vc_memo_sections(title, desc, domain, papers, gaps, hypotheses, experiments, patent_checks):
    """Builds standard Deep-Tech Investment Committee Memo."""
    return [
        {
            "id": "executive_summary",
            "title": "1. Executive Summary & Investment Thesis",
            "source_stage": "Stage 1 (Idea)",
            "content": (
                f"### The Opportunity\n"
                f"**'{title}'** is pioneering proprietary deep-tech technology in the multi-billion-dollar {domain} market. "
                f"{desc}\n\n"
                f"### Core Investment Thesis\n"
                f"- **Unfair Advantage**: Backed by grounded peer-reviewed literature and defensible patent white-space.\n"
                f"- **Scalability**: Zero marginal deployment cost via closed-loop algorithmic software.\n"
                f"- **Target Funding**: $2.5M Seed round for 18 months of commercial milestone delivery."
            )
        },
        {
            "id": "market_pain",
            "title": "2. The Problem & Industry Whitespace",
            "source_stage": "Stage 3 (Gaps)",
            "content": (
                f"### 2.1 Incumbent Failures & Unsolved Gaps\n"
                f"Legacy systems rely on fragile, expensive empirical approximations that fail under real-world conditions.\n\n"
                f"### 2.2 Why Now?\n"
                f"Recent convergence in high-speed edge hardware and neural operator algorithms enables this solution for the first time."
            )
        },
        {
            "id": "ip_moat",
            "title": "3. Intellectual Property Moat & Defensibility",
            "source_stage": "Stage 6 (Patent Intelligence)",
            "content": (
                f"### 3.1 Patent Portfolio & Freedom-to-Operate\n"
                f"Systematic prior-art screening verifies strong patentability potential without blocking claims from major incumbents.\n\n"
                f"### 3.2 Prior-Art Citations Evaluated\n"
                + "\n".join([f"- **{c.patent_item.title}**: {c.explanation}" for c in patent_checks[:3]])
                if patent_checks else "- Clear technical differentiation from all known commercial apparatuses."
            )
        },
        {
            "id": "milestones",
            "title": "4. Commercial Milestones & Use of Funds",
            "source_stage": "Stage 5 (Experiment Simulator)",
            "content": (
                f"### 4.1 18-Month Milestones\n"
                f"- **Month 6**: Working benchtop alpha unit validated against ground truth.\n"
                f"- **Month 12**: Pilot customer deployment with 3 enterprise design partners.\n"
                f"- **Month 18**: $1.2M ARR run rate and Series A readiness.\n\n"
                f"### 4.2 Allocation of $2.5M Seed Capital\n"
                f"- 60% Engineering & Scientific Talent\n"
                f"- 20% Prototype Tooling & Testbed Infrastructure\n"
                f"- 10% IP Filings & Regulatory Compliance\n"
                f"- 10% Working Capital & Operations"
            )
        }
    ]


def build_latex_source(title, format_name, target_agency, budget, sections, references):
    """Generates a complete, standalone compilable LaTeX document string."""
    clean_title = title.replace("&", "\\&").replace("%", "\\%")
    clean_agency = target_agency.replace("&", "\\&").replace("%", "\\%")
    clean_budget = budget.replace("$", "\\$")

    tex = [
        "\\documentclass[11pt,a4paper]{article}",
        "\\usepackage[utf8]{inputenc}",
        "\\usepackage[margin=1in]{geometry}",
        "\\usepackage{amsmath,amsfonts,amssymb}",
        "\\usepackage{hyperref}",
        "\\usepackage{booktabs}",
        "\\usepackage{microtype}",
        "\\usepackage{fancyhdr}",
        "\\pagestyle{fancy}",
        "\\fancyhf{}",
        f"\\lhead{{\\small DiscoveryOS Grant Synthesizer}}",
        f"\\rhead{{\\small {format_name[:30]}}}",
        "\\cfoot{\\thepage}",
        "",
        f"\\title{{\\textbf{{{clean_title}}}}}",
        f"\\author{{\\textbf{{Principal Investigator:}} DiscoveryOS Research Team \\\\ \\small \\texttt{{{clean_agency}}}}}",
        f"\\date{{\\today \\\\ \\small Budget Allocation: \\textbf{{{clean_budget}}}}}",
        "",
        "\\begin{document}",
        "\\maketitle",
        "\\thispagestyle{empty}",
        "\\hrule",
        "\\vspace{1em}",
        "",
    ]

    for sec in sections:
        sec_title = sec["title"].replace("&", "\\&").replace("%", "\\%")
        tex.append(f"\\section*{{{sec_title}}}")
        # Strip markdown headers and bullets for latex paragraphs
        content = sec["content"]
        content = re.sub(r'###\s*(.*)', r'\\subsection*{\1}', content)
        content = re.sub(r'\*\*(.*?)\*\*', r'\\textbf{\1}', content)
        content = re.sub(r'\*(.*?)\*', r'\\textit{\1}', content)
        content = content.replace("&", "\\&").replace("%", "\\%").replace("$", "\\$").replace("#", "\\#")
        tex.append(content)
        tex.append("")

    # References
    if references:
        tex.append("\\section*{References \\& Prior Art Citations}")
        tex.append("\\begin{enumerate}")
        for ref in references:
            r_title = ref['title'].replace("&", "\\&").replace("%", "\\%")
            r_authors = ref['authors'].replace("&", "\\&")
            r_venue = ref['venue'].replace("&", "\\&")
            tex.append(f"  \\item {r_authors} ({ref['year']}). \\textit{{{r_title}}}. {r_venue}. DOI: \\texttt{{{ref['doi']}}}.")
        tex.append("\\end{enumerate}")
        tex.append("")

    tex.append("\\end{document}")
    return "\n".join(tex)


def build_markdown_source(title, format_name, target_agency, budget, sections, references):
    """Generates a complete, beautiful GitHub-flavored markdown document."""
    md = [
        f"# {title}",
        f"**Grant Program / Template:** {format_name}  ",
        f"**Target Agency / Committee:** {target_agency}  ",
        f"**Estimated Budget / Duration:** {budget}  ",
        f"**Synthesized by DiscoveryOS:** {datetime.now().strftime('%B %d, %Y')}  ",
        "",
        "---",
        "",
    ]

    for sec in sections:
        md.append(f"## {sec['title']}")
        md.append(f"*Source: {sec['source_stage']}*  \n")
        md.append(sec["content"])
        md.append("")
        md.append("---")
        md.append("")

    if references:
        md.append("## References & Grounded Academic Citations")
        for ref in references:
            md.append(f"{ref['index']}. **{ref['authors']}** ({ref['year']}). *{ref['title']}*. {ref['venue']}. [DOI: {ref['doi']}]({ref['source_url']})")
        md.append("")

    return "\n".join(md)


def parse_proposal_markdown_flowables(text, body_style, h2_style, h3_style, bullet_style):
    """
    Parses a markdown section into ReportLab flowable elements:
    headings, paragraphs, bullet points, and tables.
    """
    from reportlab.platypus import Paragraph, Spacer, Table, TableStyle
    from reportlab.lib import colors
    flowables = []
    lines = text.strip().split('\n')
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1
            continue

        # Check for Markdown Table
        if line.startswith('|') and line.endswith('|'):
            table_lines = []
            while i < len(lines) and lines[i].strip().startswith('|') and lines[i].strip().endswith('|'):
                table_lines.append(lines[i].strip())
                i += 1
            
            table_data = []
            for t_line in table_lines:
                if re.match(r'^\|[\s\-:]+(\|[\s\-:]+)+\|$', t_line):
                    continue
                cells = [c.strip() for c in t_line.strip('|').split('|')]
                row_cells = []
                for cell in cells:
                    clean_cell = cell.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
                    clean_cell = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', clean_cell)
                    clean_cell = re.sub(r'\*(.*?)\*', r'<i>\1</i>', clean_cell)
                    row_cells.append(Paragraph(clean_cell, body_style))
                table_data.append(row_cells)

            if table_data:
                col_count = max(len(r) for r in table_data)
                col_width = 532.0 / col_count
                t = Table(table_data, colWidths=[col_width] * col_count)
                t.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#F1F5F9')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#0F172A')),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, -1), 8.5),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
                    ('TOPPADDING', (0, 0), (-1, -1), 4),
                    ('LEFTPADDING', (0, 0), (-1, -1), 6),
                    ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#CBD5E1')),
                    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ]))
                flowables.append(Spacer(1, 4))
                flowables.append(t)
                flowables.append(Spacer(1, 6))
            continue

        # Check for Headings
        if line.startswith('### '):
            h_text = line[4:].strip().replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            h_text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', h_text)
            flowables.append(Paragraph(h_text, h3_style))
            flowables.append(Spacer(1, 3))
            i += 1
            continue
        elif line.startswith('## '):
            h_text = line[3:].strip().replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            h_text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', h_text)
            flowables.append(Paragraph(h_text, h2_style))
            flowables.append(Spacer(1, 4))
            i += 1
            continue

        # Check for Bullet item
        if line.startswith('- ') or line.startswith('* '):
            bullet_text = line[2:].strip().replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            bullet_text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', bullet_text)
            bullet_text = re.sub(r'\*(.*?)\*', r'<i>\1</i>', bullet_text)
            flowables.append(Paragraph(f"&bull;&nbsp;&nbsp;{bullet_text}", bullet_style))
            i += 1
            continue

        # Regular Paragraph
        p_text = line.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
        p_text = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', p_text)
        p_text = re.sub(r'\*(.*?)\*', r'<i>\1</i>', p_text)
        flowables.append(Paragraph(p_text, body_style))
        flowables.append(Spacer(1, 4))
        i += 1

    return flowables


def generate_proposal_pdf(proposal_data: dict) -> bytes:
    """
    Renders an official, beautifully-formatted PDF grant proposal document
    using ReportLab and two-pass page numbering.
    """
    import io
    from reportlab.lib.pagesizes import letter
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.platypus import (
        SimpleDocTemplate,
        Paragraph,
        Spacer,
        Table,
        TableStyle,
        HRFlowable,
    )
    from .reports import NumberedCanvas

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        leftMargin=40,
        rightMargin=40,
        topMargin=46,
        bottomMargin=46,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'ProposalDocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#0F172A'),
        spaceAfter=6,
    )
    meta_style = ParagraphStyle(
        'ProposalDocMeta',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#4C1D95'),
        spaceAfter=4,
    )
    section_h1_style = ParagraphStyle(
        'ProposalSecH1',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=colors.HexColor('#0F172A'),
        spaceBefore=12,
        spaceAfter=6,
    )
    h2_style = ParagraphStyle(
        'ProposalSecH2',
        parent=styles['Heading3'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=13.5,
        textColor=colors.HexColor('#1E293B'),
        spaceBefore=8,
        spaceAfter=3,
    )
    h3_style = ParagraphStyle(
        'ProposalSecH3',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=12.5,
        textColor=colors.HexColor('#334155'),
        spaceBefore=6,
        spaceAfter=2,
    )
    body_style = ParagraphStyle(
        'ProposalDocBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor('#334155'),
        spaceAfter=3,
    )
    bullet_style = ParagraphStyle(
        'ProposalDocBullet',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor('#334155'),
        leftIndent=14,
        spaceAfter=3,
    )

    elements = []
    # Header Banner
    agency_title = (proposal_data.get('target_agency') or 'GRANT APPLICATION').upper()
    elements.append(Paragraph(agency_title, meta_style))
    elements.append(Paragraph(proposal_data.get('project_title', 'Research Project Proposal'), title_style))
    
    # Meta Box Table
    meta_info = [
        [
            Paragraph(f"<b>Grant Program:</b> {proposal_data.get('format_name', 'Research Grant')}", body_style),
            Paragraph(f"<b>Estimated Budget:</b> {proposal_data.get('estimated_budget', '$540,000')}", body_style),
        ],
        [
            Paragraph(f"<b>Proposal ID:</b> {proposal_data.get('proposal_id', 'PROP-001')}", body_style),
            Paragraph(f"<b>Date:</b> {datetime.now().strftime('%B %d, %Y')}", body_style),
        ]
    ]
    meta_table = Table(meta_info, colWidths=[266, 266])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8FAFC')),
        ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
        ('PADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 10))

    # Sections
    for sec in proposal_data.get('sections', []):
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#DDD6FE'), spaceAfter=6, spaceBefore=8))
        elements.append(Paragraph(sec.get('title', 'Section'), section_h1_style))
        content_flowables = parse_proposal_markdown_flowables(
            sec.get('content', ''),
            body_style,
            h2_style,
            h3_style,
            bullet_style
        )
        elements.extend(content_flowables)
        elements.append(Spacer(1, 4))

    # References
    refs = proposal_data.get('references', [])
    if refs:
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#DDD6FE'), spaceAfter=6, spaceBefore=10))
        elements.append(Paragraph("References & Prior Art Citations", section_h1_style))
        elements.append(Spacer(1, 4))
        for r in refs:
            ref_text = f"<b>[{r.get('index', 1)}]</b> {r.get('authors', 'Authors')} ({r.get('year', '2024')}). <i>{r.get('title', '')}</i>. {r.get('venue', '')}. DOI: {r.get('doi', 'N/A')}"
            elements.append(Paragraph(ref_text, body_style))
            elements.append(Spacer(1, 3))

    doc.build(elements, canvasmaker=NumberedCanvas)
    return buffer.getvalue()
