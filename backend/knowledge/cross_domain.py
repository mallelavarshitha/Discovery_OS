"""
Cross-Domain Serendipity & Knowledge Discovery Engine for DiscoveryOS

Identifies orthogonal, adjacent, and biomimetic scientific fields for any research initiative,
harvests cross-domain literature and patents, and computes explicit cross-disciplinary analogies
to unlock creative, interdisciplinary breakthroughs beyond single-domain silos.
"""

import re
import time
from typing import List, Dict, Any
from .models import KnowledgeItem
from .services import (
    fetch_openalex_papers,
    fetch_crossref_papers,
    generate_paper_advantages_and_disadvantages,
)
from discoveryos.llm_cascade import execute_llm_cascade


DOMAIN_ANALOGY_MAP = [
    {
        "keywords": ["soil", "moisture", "irrigation", "crop", "agriculture", "sensor", "farm", "plant", "agri"],
        "adjacent_domains": [
            {
                "field": "Biomimetic Plant Vascular Hydraulics",
                "search_query": "plant xylem negative pressure capillary transport biomimetic membrane",
                "analogy": "Transfers negative pressure capillary transport mechanisms found in plant xylem vessels to passive, high-suction porous ceramic soil moisture sensors.",
                "category": "Biomimetics & Fluidics"
            },
            {
                "field": "Acoustic Subsurface Waveguides & Tomography",
                "search_query": "acoustic wave velocity granular media moisture tomography ultrasound",
                "analogy": "Adapts seismic acoustic time-of-flight tomography to non-invasively map 3D root-zone moisture gradients without invasive buried probes.",
                "category": "Acoustics & Geophysics"
            }
        ]
    },
    {
        "keywords": ["battery", "electrolyte", "lithium", "energy storage", "electrode", "anode", "cathode", "supercapacitor"],
        "adjacent_domains": [
            {
                "field": "Biological Ion Channel Selectivity",
                "search_query": "voltage gated ion channel membrane selectivity artificial biological pore",
                "analogy": "Emulates biological cell membrane voltage-gated ion channels to construct dendrite-suppressing solid-state electrolyte interfaces with ultra-high transference numbers.",
                "category": "Cell Biology & Biophysics"
            },
            {
                "field": "Microfluidic Heat Pipe Cooling Arrays",
                "search_query": "microchannel phase change cooling aerospace thermal management heat flux",
                "analogy": "Transfers microfluidic two-phase cooling geometries from aerospace avionics to prevent localized thermal runaway in fast-charging battery cells.",
                "category": "Thermal Physics"
            }
        ]
    },
    {
        "keywords": ["neural", "machine learning", "edge", "iot", "distributed", "model", "optimization", "inference", "deep learning", "ai"],
        "adjacent_domains": [
            {
                "field": "Neuromorphic Event-Driven Synaptic Plasticity",
                "search_query": "spiking neural network event driven low power memristor edge inference",
                "analogy": "Applies biological spike-timing-dependent plasticity (STDP) to execute continuous asynchronous on-device learning with sub-milliwatt power draw.",
                "category": "Neurobiology & Nanotech"
            },
            {
                "field": "Swarm Intelligence & Ant Colony Routing",
                "search_query": "stochastic swarm foraging decentralized consensus peer to peer routing",
                "analogy": "Maps decentralized edge sensor communication to biological ant colony stigmergy algorithms, maintaining network connectivity during severe communication dropouts.",
                "category": "Complex Systems & Ecology"
            }
        ]
    }
]


def derive_adjacent_domains(title: str, description: str) -> List[Dict[str, str]]:
    """
    Infers 2 orthogonal or adjacent scientific domains for the given research project.
    Uses AI cascade with grounded scientific fallback.
    """
    system_prompt = """You are the Lead Cross-Disciplinary & Serendipity Discovery Scientist in DiscoveryOS.
Given a research project, identify 2 completely distinct ORTHOGONAL / ADJACENT scientific domains that have developed clever solutions or physical principles that could inspire breakthroughs in this target project.

OUTPUT JSON FORMAT:
{
  "adjacent_domains": [
    {
      "field": "Distinct orthogonal discipline name",
      "search_query": "3-5 academic search keywords in that adjacent field",
      "analogy": "One crisp sentence explaining how the mechanism in the adjacent field bridges and solves the bottleneck in the target project.",
      "category": "Discipline Category"
    }
  ]
}
"""
    user_prompt = f"Target Project Title: {title}\nDescription: {description}"

    try:
        res, _ = execute_llm_cascade(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            task_name="Cross-Domain Analogy Formulation",
            temperature=0.3
        )
        if isinstance(res, dict) and "adjacent_domains" in res and isinstance(res["adjacent_domains"], list):
            valid = []
            for item in res["adjacent_domains"]:
                if isinstance(item, dict) and item.get("field") and item.get("search_query") and item.get("analogy"):
                    valid.append({
                        "field": str(item["field"]).strip(),
                        "search_query": str(item["search_query"]).strip(),
                        "analogy": str(item["analogy"]).strip(),
                        "category": str(item.get("category", "Interdisciplinary Science")).strip()
                    })
            if len(valid) >= 2:
                return valid[:2]
    except Exception as e:
        print(f"[Cross-Domain AI] Notice: {e}")

    # Fallback to mapping or heuristic
    text_lower = f"{title.lower()} {description.lower()}"
    for entry in DOMAIN_ANALOGY_MAP:
        if any(kw in text_lower for kw in entry["keywords"]):
            return entry["adjacent_domains"]

    clean_words = [w for w in re.sub(r'[^\w\s]', '', title).split() if len(w) > 3]
    primary_term = clean_words[0] if clean_words else "Complex Systems"

    return [
        {
            "field": f"Biomimetic Systems in {primary_term.capitalize()}",
            "search_query": f"biomimetic bio-inspired {primary_term} adaptive architecture",
            "analogy": f"Applies evolutionary self-healing and adaptive biological structures to overcome physical stability constraints in {primary_term}.",
            "category": "Biomimetics"
        },
        {
            "field": "Physics-Constrained Thermodynamic Surrogates",
            "search_query": f"physics informed neural operator conservation laws {primary_term}",
            "analogy": f"Bridges statistical data-driven models with fundamental thermodynamic conservation laws to guarantee physical plausibility in {primary_term}.",
            "category": "Computational Physics"
        }
    ]


def harvest_cross_domain_knowledge(project: Any) -> List[KnowledgeItem]:
    """
    Searches and collects cross-domain papers and patents, tagging them with
    cross-disciplinary analogies and indexing them for the project.
    """
    adjacent_domains = derive_adjacent_domains(project.title, project.description)
    harvested_items = []
    seen_titles = set(KnowledgeItem.objects.filter(project=project).values_list('title', flat=True))

    for domain_info in adjacent_domains:
        field_name = domain_info["field"]
        query = domain_info["search_query"]
        analogy_text = domain_info["analogy"]
        category = domain_info["category"]

        # Fetch 2 high-relevance cross-domain papers
        papers = fetch_openalex_papers(query, limit=2)
        if not papers:
            papers = fetch_crossref_papers(query, limit=2)

        for p in papers:
            t = p["title"].strip()
            if t in seen_titles:
                continue
            seen_titles.add(t)

            meta = p.get("metadata", {})
            meta["is_cross_domain"] = True
            meta["target_domain"] = field_name
            meta["adjacent_domain"] = field_name
            meta["cross_domain_analogy"] = analogy_text
            meta["adjacent_category"] = category

            pros_cons = generate_paper_advantages_and_disadvantages(t, p.get("abstract", ""), meta)
            meta["advantages"] = pros_cons["advantages"]
            meta["disadvantages"] = pros_cons["disadvantages"]

            obj = KnowledgeItem(
                project=project,
                item_type="PAPER",
                title=t,
                abstract=p.get("abstract", "")[:1200],
                source_url=p.get("source_url", ""),
                authors=p.get("authors", ["Interdisciplinary Researchers"]),
                published_date=p.get("published_date", "2024"),
                doi_or_id=p.get("doi_or_id", f"XD-{int(time.time())}"),
                metadata=meta,
            )
            harvested_items.append(obj)

    if harvested_items:
        KnowledgeItem.objects.bulk_create(harvested_items)
        try:
            from .vector_store import index_project_knowledge
            index_project_knowledge(str(project.id))
        except Exception as e:
            print(f"[Cross-Domain Vector Index] Warning: {e}")

    return harvested_items
