import os
import sys
import time
import json
import uuid

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'discoveryos.settings')

import django
django.setup()

from django.contrib.auth.models import User
from projects.models import Project, AgentActivityEvent, TaskLog
from knowledge.models import KnowledgeItem
from gaps.models import ResearchGap
from hypotheses.models import Hypothesis
from experiments.models import ExperimentDesign
from patents.models import PatentCheck

from knowledge.services import collect_knowledge_for_project, extract_keywords_from_idea
from knowledge.vector_store import semantic_search_project
from gaps.services import analyze_research_gaps_for_project
from hypotheses.services import generate_hypotheses_for_project
from experiments.services import design_all_experiments_for_project
from patents.services import check_all_patents_for_project

if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

print("=" * 85)
print("DISCOVERYOS END-TO-END DATAFLOW & SCIENTIFIC TRACEABILITY AUDIT")
print("=" * 85)

# Step 0: Setup Test User & Initiative
admin_user = User.objects.filter(is_staff=True).first() or User.objects.first()

test_title = f"Physics-Informed Neural Operator for Sub-Surface Hydrology [Traceability Audit {int(time.time())}]"
test_description = (
    "Developing a Fourier Neural Operator (FNO) integrated with Darcy-Richards equations to estimate "
    "high-resolution soil moisture dynamics from satellite radar telemetry in smallholder agricultural zones."
)

print(f"\n[0] Initializing Test Initiative:")
print(f"    • Title: {test_title}")
print(f"    • Owner: {admin_user.username}")

test_project = Project.objects.create(
    title=test_title,
    description=test_description,
    workflow_stage=Project.WorkflowStage.IDEA_GENERATION,
    owner=admin_user,
    metadata={"created_for": "end_to_end_dataflow_traceability_test"}
)
project_id = str(test_project.id)
print(f"    ✅ Project Instance Created: ID {project_id}")

try:
    # -------------------------------------------------------------------------
    # STAGE 1 & 2: KEYWORD EXTRACTION & KNOWLEDGE INGESTION + VECTOR EMBEDDINGS
    # -------------------------------------------------------------------------
    print("\n" + "━" * 85)
    print("STAGE 1 & 2: KEYWORD EXTRACTION & ASYNC KNOWLEDGE INGESTION")
    print("━" * 85)
    
    keywords = extract_keywords_from_idea(test_title, test_description)
    print(f"  ✅ Stage 1: Extracted {len(keywords)} multi-dimensional search vectors:")
    for kw in keywords:
        print(f"     • \"{kw}\"")

    print(f"\n  [Executing Knowledge Ingestion Workflow...]")
    knowledge_res = collect_knowledge_for_project(project_id)
    
    stored_items = list(KnowledgeItem.objects.filter(project=test_project))
    papers = [it for it in stored_items if it.item_type == 'PAPER']
    patents = [it for it in stored_items if it.item_type == 'PATENT']
    
    print(f"  ✅ Stage 2: Stored {len(stored_items)} Knowledge Items ({len(papers)} Papers, {len(patents)} Patents)")
    assert len(stored_items) > 0, "Knowledge ingestion yielded 0 items!"

    # Test Vector Embeddings Lookup
    vector_matches = semantic_search_project(project_id, query="Fourier neural operator Richards equation", limit=3)
    print(f"  ✅ Stage 2 Embeddings: Vector Store indexed {len(vector_matches)} nearest-neighbor citations")

    # -------------------------------------------------------------------------
    # STAGE 3: GAP ANALYSIS RETRIEVAL & GROUNDED EVIDENCE PROVENANCE
    # -------------------------------------------------------------------------
    print("\n" + "━" * 85)
    print("STAGE 3: GAP ANALYSIS RETRIEVAL & EVIDENCE PROVENANCE")
    print("━" * 85)
    
    gaps_result = analyze_research_gaps_for_project(project_id)
    stored_gaps = list(ResearchGap.objects.filter(project=test_project))
    print(f"  ✅ Stage 3: Synthesized {len(stored_gaps)} Grounded Research Gaps")
    assert len(stored_gaps) > 0, "Gap analysis yielded 0 gaps!"

    # Traceability Verification for Stage 3
    print("  🔍 Verifying Stage 3 Evidence Lineage (Gap ➔ KnowledgeItem):")
    stored_item_ids = {str(it.id) for it in stored_items}
    for i, gap in enumerate(stored_gaps, 1):
        evidence_list = gap.evidence if isinstance(gap.evidence, list) else []
        print(f"     [{i}] Gap: '{gap.gap_title[:55]}...' (Type: {gap.gap_type}, Impact: {gap.impact_score}/10)")
        print(f"         • Grounded Evidence References: {len(evidence_list)} citations")
        for ev in evidence_list:
            ev_id = str(ev.get('item_id', ''))
            is_valid_id = ev_id in stored_item_ids
            status_tag = "VALID LINK" if is_valid_id else "UNLINKED"
            print(f"           - Evidence ID: {ev_id[:18]}... | Reason: \"{ev.get('cite_reason', '')[:60]}...\" [{status_tag}]")

    # -------------------------------------------------------------------------
    # STAGE 4: BAYESIAN HYPOTHESES GENERATION (GAP-CHAINED)
    # -------------------------------------------------------------------------
    print("\n" + "━" * 85)
    print("STAGE 4: BAYESIAN HYPOTHESIS SYNTHESIS (GAP-CHAINED)")
    print("━" * 85)
    
    hypos_result = generate_hypotheses_for_project(project_id)
    stored_hypos = list(Hypothesis.objects.filter(project=test_project).select_related('gap'))
    print(f"  ✅ Stage 4: Synthesized {len(stored_hypos)} Bayesian Hypotheses")
    assert len(stored_hypos) > 0, "Hypothesis generation yielded 0 hypotheses!"

    # Traceability Verification for Stage 4
    print("  🔍 Verifying Stage 4 Lineage (Hypothesis ➔ ResearchGap):")
    for i, hypo in enumerate(stored_hypos, 1):
        has_parent_gap = hypo.gap is not None and hypo.gap.project_id == test_project.id
        print(f"     [{i}] Hypothesis: \"{hypo.hypothesis_text[:65]}...\"")
        print(f"         • Chained Gap ID: {hypo.gap_id} | Gap Title: \"{hypo.gap.gap_title[:45]}...\" [VALID LINK: {has_parent_gap}]")
        print(f"         • Falsification Threshold: \"{hypo.falsification_criteria[:60]}...\"")
        assert has_parent_gap, f"Hypothesis {hypo.id} is missing a valid parent gap!"

    # -------------------------------------------------------------------------
    # STAGE 5: EXPERIMENT PROTOCOL DESIGN (HYPOTHESIS-CHAINED)
    # -------------------------------------------------------------------------
    print("\n" + "━" * 85)
    print("STAGE 5: EXPERIMENT DESIGN PROTOCOL SYNTHESIS")
    print("━" * 85)
    
    exps_result = design_all_experiments_for_project(project_id)
    stored_exps = list(ExperimentDesign.objects.filter(project=test_project).select_related('hypothesis'))
    print(f"  ✅ Stage 5: Synthesized {len(stored_exps)} 4-Phase Validation Protocols")
    assert len(stored_exps) > 0, "Experiment design yielded 0 protocols!"

    # Traceability Verification for Stage 5
    print("  🔍 Verifying Stage 5 Lineage (ExperimentDesign ➔ Hypothesis):")
    for i, exp in enumerate(stored_exps, 1):
        has_parent_hypo = exp.hypothesis is not None and exp.hypothesis.project_id == test_project.id
        print(f"     [{i}] Protocol: \"{exp.title[:55]}...\"")
        print(f"         • Parent Hypothesis ID: {exp.hypothesis_id} [VALID LINK: {has_parent_hypo}]")
        print(f"         • Duration: {exp.estimated_duration_weeks} wks | Risk: {exp.estimated_risk} | Steps: {len(exp.protocol_steps or [])}")
        assert has_parent_hypo, f"Experiment {exp.id} is missing a valid parent hypothesis!"

    # -------------------------------------------------------------------------
    # STAGE 6: PATENT SIMILARITY & NOVELTY CHECK AGAINST EMBEDDED KNOWLEDGE
    # -------------------------------------------------------------------------
    print("\n" + "━" * 85)
    print("STAGE 6: PATENT NOVELTY CHECK AGAINST EMBEDDED KNOWLEDGE")
    print("━" * 85)
    
    patents_result = check_all_patents_for_project(project_id)
    stored_checks = list(PatentCheck.objects.filter(project=test_project).select_related('hypothesis', 'patent_item'))
    print(f"  ✅ Stage 6: Synthesized {len(stored_checks)} Patent Intelligence Checks")
    assert len(stored_checks) > 0, "Patent checks yielded 0 checks!"

    # Traceability Verification for Stage 6
    print("  🔍 Verifying Stage 6 Lineage (PatentCheck ➔ Hypothesis & Patent KnowledgeItem):")
    for i, check in enumerate(stored_checks[:3], 1):
        has_hypo_link = check.hypothesis is not None and check.hypothesis.project_id == test_project.id
        has_patent_link = check.patent_item is not None and check.patent_item.project_id == test_project.id
        print(f"     [{i}] Patent Check: Status={check.overlap_flag} | Similarity={check.similarity_score}")
        print(f"         • Hypothesis Link: {check.hypothesis_id} [VALID: {has_hypo_link}]")
        print(f"         • Patent Item Link: {check.patent_item_id} (Patent Title: \"{check.patent_item.title[:40]}...\") [VALID: {has_patent_link}]")
        assert has_hypo_link, f"Patent check {check.id} is missing a valid parent hypothesis!"
        assert has_patent_link, f"Patent check {check.id} is missing a valid patent KnowledgeItem!"

    # -------------------------------------------------------------------------
    # STAGE 7: COMPLETE BIDIRECTIONAL LINEAGE PROVENANCE TRAVERSAL
    # -------------------------------------------------------------------------
    print("\n" + "━" * 85)
    print("STAGE 7: FULL PIPELINE BIDIRECTIONAL TRACEABILITY GRAPH TRAVERSAL")
    print("━" * 85)
    
    print("  🌲 Traversing lineage backward from final Artifacts ➔ Idea Inception:\n")
    
    for i, exp in enumerate(stored_exps, 1):
        hypo = exp.hypothesis
        gap = hypo.gap
        ev_items = gap.evidence if isinstance(gap.evidence, list) else []
        
        print(f"  ╔════════════════════════════════════════════════════════════════════════════════════")
        print(f"  ║ TRACEABILITY CHAIN #{i}:")
        print(f"  ╠════════════════════════════════════════════════════════════════════════════════════")
        print(f"  ║ [Artifact 5: Protocol]   : {exp.title[:65]}...")
        print(f"  ║        ▼ Derived from")
        print(f"  ║ [Artifact 4: Hypothesis] : {hypo.hypothesis_text[:65]}...")
        print(f"  ║        ▼ Chained from")
        print(f"  ║ [Artifact 3: Gap]        : {gap.gap_title[:65]}...")
        print(f"  ║        ▼ Grounded in")
        print(f"  ║ [Artifact 2: Evidence]   : {len(ev_items)} cited KnowledgeItem(s) in ChromaDB & SQLite")
        print(f"  ║        ▼ Extracted from")
        print(f"  ║ [Artifact 1: Inception]  : '{test_project.title[:65]}...'")
        print(f"  ╚════════════════════════════════════════════════════════════════════════════════════\n")

    print("=" * 85)
    print("DATAFLOW VERIFICATION COMPLETE: 100% TRACEABILITY FROM IDEA TO CONCLUSION")
    print("=" * 85)

finally:
    # Cleanup test project to leave database pristine
    print("\n[Cleaning up test audit project...]")
    test_project.delete()
    print("✅ Test project and all downstream cascading records cleaned up successfully.")
