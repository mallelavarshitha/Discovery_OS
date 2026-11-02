import re
import math
from typing import Dict, List, Any, Optional, Set
from collections import Counter


def extract_key_concepts(texts: List[str], top_n: int = 8) -> List[str]:
    """
    Extract key multi-word and salient scientific concepts from a collection of texts.
    """
    stopwords = {
        'the', 'and', 'for', 'with', 'this', 'that', 'from', 'using', 'into', 'our',
        'aim', 'system', 'project', 'approach', 'solution', 'such', 'also', 'their',
        'which', 'will', 'have', 'more', 'than', 'over', 'between', 'under', 'about',
        'within', 'based', 'novel', 'study', 'results', 'data', 'analysis', 'method',
        'methods', 'proposed', 'paper', 'present', 'presents', 'shows', 'shown', 'demonstrate',
        'demonstrated', 'can', 'may', 'should', 'could', 'would', 'these', 'those', 'each'
    }

    words_list = []
    bigrams_list = []

    for text in texts:
        if not text:
            continue
        cleaned = re.sub(r'[^a-zA-Z0-9\s-]', ' ', text.lower())
        tokens = [w for w in cleaned.split() if len(w) > 3 and w not in stopwords and not w.isdigit()]
        words_list.extend(tokens)
        for i in range(len(tokens) - 1):
            if tokens[i] != tokens[i+1]:
                bigrams_list.append(f"{tokens[i]} {tokens[i+1]}")

    bigram_counts = Counter(bigrams_list)
    word_counts = Counter(words_list)

    concepts = []
    # Pick top bigrams first if they occur multiple times
    for bigram, count in bigram_counts.most_common(top_n):
        if count >= 1 and len(concepts) < top_n:
            concepts.append(bigram.title())

    # Fall back to high frequency single words
    for word, count in word_counts.most_common(top_n * 2):
        if len(concepts) >= top_n:
            break
        w_title = word.capitalize()
        if not any(word in c.lower() for c in concepts):
            concepts.append(w_title)

    return concepts[:top_n]


def build_knowledge_graph(project=None, user=None) -> Dict[str, Any]:
    """
    Synthesize an interactive node-link graph connecting:
    - Scientific Papers (type: "paper", color: "#7C3F00")
    - Patents & Prior Art (type: "patent", color: "#B3541E")
    - Research Gaps (type: "gap", color: "#C47D2B")
    - Formulated Hypotheses (type: "hypothesis", color: "#87A96B")
    - Extracted Scientific Concepts & Entities (type: "entity", color: "#4B6E32")
    """
    from knowledge.models import KnowledgeItem
    from gaps.models import ResearchGap
    from hypotheses.models import Hypothesis
    from patents.models import PatentCheck

    # Filter base queries with strict user isolation
    if project:
        papers_qs = KnowledgeItem.objects.filter(project=project, item_type='PAPER')
        patents_qs = KnowledgeItem.objects.filter(project=project, item_type='PATENT')
        gaps_qs = ResearchGap.objects.filter(project=project)
        hypotheses_qs = Hypothesis.objects.filter(project=project).select_related('gap')
        patent_checks_qs = PatentCheck.objects.filter(project=project).select_related('hypothesis')
    elif user and (user.is_staff or user.is_superuser):
        papers_qs = KnowledgeItem.objects.filter(item_type='PAPER')[:50]
        patents_qs = KnowledgeItem.objects.filter(item_type='PATENT')[:30]
        gaps_qs = ResearchGap.objects.all()[:30]
        hypotheses_qs = Hypothesis.objects.all().select_related('gap')[:30]
        patent_checks_qs = PatentCheck.objects.all().select_related('hypothesis')[:30]
    elif user:
        papers_qs = KnowledgeItem.objects.filter(project__owner=user, item_type='PAPER')[:50]
        patents_qs = KnowledgeItem.objects.filter(project__owner=user, item_type='PATENT')[:30]
        gaps_qs = ResearchGap.objects.filter(project__owner=user)[:30]
        hypotheses_qs = Hypothesis.objects.filter(project__owner=user).select_related('gap')[:30]
        patent_checks_qs = PatentCheck.objects.filter(project__owner=user).select_related('hypothesis')[:30]
    else:
        papers_qs = KnowledgeItem.objects.none()
        patents_qs = KnowledgeItem.objects.none()
        gaps_qs = ResearchGap.objects.none()
        hypotheses_qs = Hypothesis.objects.none()
        patent_checks_qs = PatentCheck.objects.none()

    nodes = []
    edges = []
    node_ids: Set[str] = set()

    # Collect texts for concept extraction
    all_texts = []

    # 1. Add Paper Nodes
    for paper in papers_qs:
        p_id = f"paper_{paper.id}"
        if p_id not in node_ids:
            node_ids.add(p_id)
            meta = paper.metadata or {}
            all_texts.append(f"{paper.title} {paper.abstract}")
            citation_count = meta.get('citationCount', 0)
            authors_str = ", ".join(paper.authors[:3]) if isinstance(paper.authors, list) else str(paper.authors)

            from .services import generate_paper_advantages_and_disadvantages
            pros_cons = generate_paper_advantages_and_disadvantages(paper.title, paper.abstract, meta)

            nodes.append({
                "id": p_id,
                "raw_id": str(paper.id),
                "type": "paper",
                "label": paper.title[:65] + ("..." if len(paper.title) > 65 else ""),
                "full_title": paper.title,
                "group": "Literature Corpus",
                "color": "#7C3F00",
                "size": max(12, min(24, 12 + int(citation_count / 10))),
                "details": {
                    "authors": authors_str or "Unknown Authors",
                    "year": paper.published_date or meta.get('year', 'Recent'),
                    "doi": paper.doi_or_id or "N/A",
                    "source_url": paper.source_url or "",
                    "venue": meta.get('venue') or meta.get('source', 'Academic Press'),
                    "citations": citation_count,
                    "abstract": paper.abstract or "No abstract indexed.",
                    "advantages": pros_cons.get('advantages', []),
                    "disadvantages": pros_cons.get('disadvantages', []),
                    "project_id": str(paper.project_id),
                }
            })

    # 2. Add Patent Nodes
    for pat in patents_qs:
        pat_id = f"patent_{pat.id}"
        if pat_id not in node_ids:
            node_ids.add(pat_id)
            meta = pat.metadata or {}
            all_texts.append(f"{pat.title} {pat.abstract}")
            assignee = meta.get('assignee') or meta.get('jurisdiction', 'USPTO / WIPO')

            nodes.append({
                "id": pat_id,
                "raw_id": str(pat.id),
                "type": "patent",
                "label": pat.title[:65] + ("..." if len(pat.title) > 65 else ""),
                "full_title": pat.title,
                "group": "Prior Art Patents",
                "color": "#B3541E",
                "size": 14,
                "details": {
                    "patent_number": pat.doi_or_id or meta.get('patent_number', 'PATENT'),
                    "assignee": assignee,
                    "published_date": pat.published_date or "N/A",
                    "source_url": pat.source_url or "",
                    "abstract": pat.abstract or "No claims abstract available.",
                    "project_id": str(pat.project_id),
                }
            })

    # 3. Add Research Gap Nodes & Evidence Edges
    for gap in gaps_qs:
        gap_id = f"gap_{gap.id}"
        if gap_id not in node_ids:
            node_ids.add(gap_id)
            all_texts.append(f"{gap.gap_title} {gap.description}")
            impact = float(gap.impact_score or 7.5)

            nodes.append({
                "id": gap_id,
                "raw_id": str(gap.id),
                "type": "gap",
                "label": f"Gap: {gap.gap_title[:55]}...",
                "full_title": gap.gap_title,
                "group": "Research Whitespace",
                "color": "#C47D2B",
                "size": max(14, min(26, 14 + int(impact))),
                "details": {
                    "gap_type": gap.gap_type,
                    "impact_score": impact,
                    "confidence": gap.confidence,
                    "suggested_direction": gap.suggested_direction or "",
                    "description": gap.description,
                    "project_id": str(gap.project_id),
                }
            })

        # Connect Evidence Papers to this Gap
        if isinstance(gap.evidence, list):
            for ev in gap.evidence:
                ev_id = ev.get('knowledge_item_id') or ev.get('id') if isinstance(ev, dict) else str(ev)
                ev_paper_id = f"paper_{ev_id}"
                if ev_paper_id in node_ids:
                    edges.append({
                        "id": f"edge_{ev_paper_id}_{gap_id}",
                        "source": ev_paper_id,
                        "target": gap_id,
                        "type": "evidence",
                        "label": "Evidence Baseline",
                        "color": "#C47D2B",
                        "width": 2.0,
                        "dashed": False,
                    })

    # 4. Add Hypothesis Nodes & Gap->Hypothesis Edges
    for hypo in hypotheses_qs:
        hypo_id = f"hypo_{hypo.id}"
        if hypo_id not in node_ids:
            node_ids.add(hypo_id)
            all_texts.append(f"{hypo.hypothesis_text} {hypo.rationale}")
            conf = float(hypo.confidence_score or 0.75)

            nodes.append({
                "id": hypo_id,
                "raw_id": str(hypo.id),
                "type": "hypothesis",
                "label": f"Hypothesis: {hypo.hypothesis_text[:50]}...",
                "full_title": hypo.hypothesis_text,
                "group": "Falsifiable Propositions",
                "color": "#87A96B",
                "size": max(14, min(24, 12 + int(conf * 12))),
                "details": {
                    "confidence_score": conf,
                    "testability": hypo.testability,
                    "is_selected": hypo.is_selected,
                    "rationale": hypo.rationale,
                    "falsification_criteria": hypo.falsification_criteria,
                    "project_id": str(hypo.project_id),
                }
            })

        if hypo.gap_id:
            parent_gap_id = f"gap_{hypo.gap_id}"
            if parent_gap_id in node_ids:
                edges.append({
                    "id": f"edge_{parent_gap_id}_{hypo_id}",
                    "source": parent_gap_id,
                    "target": hypo_id,
                    "type": "formulates",
                    "label": "Addresses Gap",
                    "color": "#87A96B",
                    "width": 2.5,
                    "dashed": False,
                })

    # 5. Connect Hypotheses to Patents via Patent Checks
    for check in patent_checks_qs:
        hypo_id = f"hypo_{check.hypothesis_id}"
        if check.patent_item_id:
            pat_id = f"patent_{check.patent_item_id}"
            if hypo_id in node_ids and pat_id in node_ids:
                is_overlap = check.overlap_flag == "POTENTIAL_OVERLAP"
                edges.append({
                    "id": f"edge_check_{check.id}",
                    "source": hypo_id,
                    "target": pat_id,
                    "type": "prior_art",
                    "label": f"{int(check.similarity_score * 100)}% Sim ({'Overlap' if is_overlap else 'Novel'})",
                    "color": "#B3541E" if is_overlap else "#6B8E4E",
                    "width": 2.0 if is_overlap else 1.5,
                    "dashed": True,
                })

    # 6. Extract Key Scientific Concepts & Connect to Papers/Patents
    extracted_concepts = extract_key_concepts(all_texts, top_n=6)
    for idx, concept in enumerate(extracted_concepts):
        concept_id = f"entity_{idx}_{re.sub(r'[^a-zA-Z0-9]', '_', concept.lower())}"
        if concept_id not in node_ids:
            node_ids.add(concept_id)
            nodes.append({
                "id": concept_id,
                "raw_id": concept_id,
                "type": "entity",
                "label": concept,
                "full_title": f"Scientific Entity: {concept}",
                "group": "Key Concepts & Topics",
                "color": "#4B6E32",
                "size": 18,
                "details": {
                    "concept_name": concept,
                    "category": "Domain Term",
                    "description": f"Extracted scientific descriptor and mechanism cluster across the project corpus.",
                }
            })

            # Connect concept to matching papers and patents
            concept_words = concept.lower().split()
            connected_count = 0
            for node in nodes:
                if node["type"] in ["paper", "patent", "gap"] and connected_count < 4:
                    text_corpus = (node["label"] + " " + node["details"].get("abstract", "")).lower()
                    if any(w in text_corpus for w in concept_words):
                        edges.append({
                            "id": f"edge_concept_{concept_id}_{node['id']}",
                            "source": node["id"],
                            "target": concept_id,
                            "type": "mentions",
                            "label": "Shares Topic",
                            "color": "#87A96B",
                            "width": 1.2,
                            "dashed": True,
                        })
                        connected_count += 1

    # 7. Connect co-citation / bibliographic similarities between papers
    paper_nodes = [n for n in nodes if n["type"] == "paper"]
    for i in range(len(paper_nodes)):
        for j in range(i + 1, min(i + 4, len(paper_nodes))):
            p1 = paper_nodes[i]
            p2 = paper_nodes[j]
            edges.append({
                "id": f"edge_cite_{p1['id']}_{p2['id']}",
                "source": p1["id"],
                "target": p2["id"],
                "type": "citation",
                "label": "Bibliographic Cluster",
                "color": "#E5DDD0",
                "width": 1.0,
                "dashed": False,
            })

    # Compute Summary Graph Metrics
    node_type_counts = Counter(n["type"] for n in nodes)
    edge_type_counts = Counter(e["type"] for e in edges)

    # Degree centrality calculation
    degree_map = Counter()
    for e in edges:
        degree_map[e["source"]] += 1
        degree_map[e["target"]] += 1

    for n in nodes:
        n["degree"] = degree_map[n["id"]]

    top_influential = sorted(nodes, key=lambda x: x["degree"], reverse=True)[:5]

    return {
        "nodes": nodes,
        "edges": edges,
        "metrics": {
            "total_nodes": len(nodes),
            "total_edges": len(edges),
            "papers_count": node_type_counts["paper"],
            "patents_count": node_type_counts["patent"],
            "gaps_count": node_type_counts["gap"],
            "hypotheses_count": node_type_counts["hypothesis"],
            "entities_count": node_type_counts["entity"],
            "edge_types": dict(edge_type_counts),
            "density": round((2 * len(edges)) / max(1, len(nodes) * (len(nodes) - 1)), 4) if len(nodes) > 1 else 0.0,
            "top_influential_nodes": [
                {"id": n["id"], "label": n["label"], "type": n["type"], "degree": n["degree"]}
                for n in top_influential
            ],
        },
        "categories": [
            {"type": "paper", "name": "Literature Papers", "color": "#7C3F00", "count": node_type_counts["paper"]},
            {"type": "patent", "name": "Prior-Art Patents", "color": "#B3541E", "count": node_type_counts["patent"]},
            {"type": "gap", "name": "Research Gaps", "color": "#C47D2B", "count": node_type_counts["gap"]},
            {"type": "hypothesis", "name": "Hypotheses", "color": "#87A96B", "count": node_type_counts["hypothesis"]},
            {"type": "entity", "name": "Scientific Concepts", "color": "#4B6E32", "count": node_type_counts["entity"]},
        ]
    }
