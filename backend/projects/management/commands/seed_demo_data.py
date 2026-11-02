"""
Django Management Command: seed_demo_data

Populates DiscoveryOS with 2 fully completed, publication-grade research initiatives
and demo users (Admin and Researchers) for viva presentations and live demonstrations.

Usage:
    python manage.py seed_demo_data
    python manage.py seed_demo_data --clear
"""

import uuid
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from accounts.models import UserProfile
from projects.models import Project, AgentActivityEvent, TaskLog
from knowledge.models import KnowledgeItem
from gaps.models import ResearchGap
from hypotheses.models import Hypothesis
from experiments.models import ExperimentDesign
from patents.models import PatentCheck


class Command(BaseCommand):
    help = "Seeds DiscoveryOS with realistic, publication-grade research demo projects and accounts."

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear existing demo projects before seeding',
        )

    def handle(self, *args, **options):
        self.stdout.write(self.style.MIGRATE_HEADING("[SEED] Starting DiscoveryOS Demo Data Seeding..."))

        if options['clear']:
            self.stdout.write(self.style.WARNING("Clearing existing projects..."))
            Project.objects.all().delete()
            self.stdout.write(self.style.SUCCESS("All existing projects cleared."))

        # 1. Create or update Demo Users
        admin_user, _ = User.objects.get_or_create(
            username='varshitha',
            defaults={
                'email': 'varshitha@discoveryos.ai',
                'first_name': 'Varshitha',
                'last_name': 'Mallela',
                'is_staff': True,
                'is_superuser': True,
            }
        )
        admin_user.set_password('StrongPassword123!')
        admin_user.is_staff = True
        admin_user.is_superuser = True
        admin_user.save()

        profile_admin, _ = UserProfile.objects.get_or_create(user=admin_user)
        profile_admin.organization = "Stanford AI & Hydrology Lab"
        profile_admin.role = "Principal Investigator & Lead AI Architect"
        profile_admin.failed_login_attempts = 0
        profile_admin.locked_until = None
        profile_admin.save()

        researcher_user, _ = User.objects.get_or_create(
            username='chinni',
            defaults={
                'email': 'chinni@discoveryos.ai',
                'first_name': 'Chinni',
                'last_name': '',
                'is_staff': False,
                'is_superuser': False,
            }
        )
        researcher_user.first_name = 'Chinni'
        researcher_user.last_name = ''
        researcher_user.email = 'chinni@discoveryos.ai'
        researcher_user.set_password('DiscoveryOS2026!')
        researcher_user.save()

        profile_res, _ = UserProfile.objects.get_or_create(user=researcher_user)
        profile_res.organization = "Broad Institute / MIT"
        profile_res.role = "Lead Research Scientist in Chemical Biology"
        profile_res.failed_login_attempts = 0
        profile_res.locked_until = None
        profile_res.save()

        biophysicist_user, _ = User.objects.get_or_create(
            username='rajasekharan',
            defaults={
                'email': 'rajasekharan@discoveryos.ai',
                'first_name': 'Rajasekharan',
                'last_name': '',
                'is_staff': False,
                'is_superuser': False,
            }
        )
        biophysicist_user.first_name = 'Rajasekharan'
        biophysicist_user.last_name = ''
        biophysicist_user.email = 'rajasekharan@discoveryos.ai'
        biophysicist_user.set_password('DiscoveryOS2026!')
        biophysicist_user.save()

        profile_bio, _ = UserProfile.objects.get_or_create(user=biophysicist_user)
        profile_bio.organization = "Max Planck Institute"
        profile_bio.role = "Associate Professor"
        profile_bio.failed_login_attempts = 0
        profile_bio.locked_until = None
        profile_bio.save()

        self.stdout.write(self.style.SUCCESS("[OK] Seeded demo users: @varshitha (Admin), @chinni, @rajasekharan"))

        # 2. Seed Project 1: Precision Agriculture & Hydrology AI
        self.seed_soil_moisture_project(admin_user)

        # 3. Seed Project 2: Oncology & Molecular Biology (PROTACs)
        self.seed_protac_project(researcher_user)

        self.stdout.write(self.style.SUCCESS("\n[SUCCESS] Successfully seeded DiscoveryOS with 2 full-pipeline demonstration initiatives!"))

    def seed_soil_moisture_project(self, owner):
        self.stdout.write("Seeding Project 1: AI-Powered Soil Moisture Prediction...")

        project, created = Project.objects.get_or_create(
            title="AI-powered soil moisture prediction for smallholder farms",
            defaults={
                'owner': owner,
                'description': (
                    "Developing an ultra-low-cost, multi-modal physics-informed neural network framework "
                    "that assimilates high-resolution synthetic aperture radar (Sentinel-1 SAR), thermal infrared "
                    "radiometry (Landsat-8/9), and sparse in-situ capacitive FDR soil probes to forecast root-zone "
                    "volumetric water content (15-60cm depth) at sub-hectare spatial resolution (10-30m) across "
                    "semi-arid smallholder agricultural micro-basins."
                ),
                'workflow_stage': Project.WorkflowStage.COMPLETED,
                'metadata': {
                    'domain': 'Precision Hydrology & Agricultural AI',
                    'target_region': 'Semi-arid sub-Saharan and South Asian agricultural zones',
                    'keywords': [
                        'soil moisture prediction machine learning',
                        'satellite remote sensing irrigation smallholder',
                        'capacitance sensor soil moisture IoT',
                        'physics informed neural network hydrology'
                    ],
                }
            }
        )

        if not created:
            project.workflow_stage = Project.WorkflowStage.COMPLETED
            project.save()

        # Knowledge Items (Papers & Patents)
        papers_data = [
            {
                'title': 'ERA5-Land: A state-of-the-art global reanalysis dataset for land applications',
                'abstract': 'ERA5-Land provides global hourly atmospheric and surface parameters from 1950 to present at a spatial resolution of 9km. Volumetric soil water is resolved across four standard depth layers (0-7cm, 7-28cm, 28-100cm, 100-289cm) using the HTESSEL land-surface hydrology scheme. While demonstrating robust macro-scale climate fidelity, the 9km grid scale cannot resolve localized sub-field soil textural heterogeneity or micro-topographical flow accumulation.',
                'authors': ['Joaquin Munoz-Sabater', 'Ervin Zsoter', 'Gianpaolo Balsamo'],
                'published_date': '2021',
                'doi_or_id': '10.5194/essd-13-4349-2021',
                'source_url': 'https://doi.org/10.5194/essd-13-4349-2021'
            },
            {
                'title': 'High-resolution surface soil moisture from Sentinel-1 SAR and Sentinel-2 optical synergy in agricultural catchments',
                'abstract': 'We couple Sentinel-1 C-band backscatter with Sentinel-2 NDVI and NDWI vegetation indices using a modified Water Cloud Model (WCM) inverted via support vector regression. Reaches an RMSE of 0.042 m³/m³ in top 0-5cm soil, but optical attenuation in dense crop canopies (NDVI > 0.75) and total lack of depth penetration below 5cm remain unresolved challenges.',
                'authors': ['Benoit Gao', 'Marc Zribi', 'Nicolas Baghdadi'],
                'published_date': '2020',
                'doi_or_id': '10.1016/j.rse.2020.111804',
                'source_url': 'https://doi.org/10.1016/j.rse.2020.111804'
            },
            {
                'title': 'Dielectric drift and temperature cross-sensitivity in low-cost capacitive soil moisture probes',
                'abstract': 'Low-cost frequency-domain reflectometry (FDR) sensors operating at 50-100 MHz exhibit significant output voltage drift exceeding 18-28% across diurnal soil temperature cycles (15°C to 45°C) and variable pore-water electrical conductivity (> 1.2 dS/m). Factory calibration curves fail without real-time localized thermistor and salinity compensation.',
                'authors': ['Devon A. Kargas', 'Paraskevi Kerkides', 'Stylianos Soulis'],
                'published_date': '2019',
                'doi_or_id': '10.1016/j.agwat.2019.105740',
                'source_url': 'https://doi.org/10.1016/j.agwat.2019.105740'
            },
            {
                'title': 'Physics-Informed Neural Networks for 1D Richard\'s Equation in Heterogeneous Unsaturated Soil Profiles',
                'abstract': 'We introduce a PINN architecture embedding the 1D non-linear Richard\'s equation into the neural loss function. By penalizing violations of mass conservation and hydraulic conductivity gradients, the network reconstructs vertical moisture flux profiles down to 80cm using only surface boundary conditions and sparse sensor observations.',
                'authors': ['Farhad Bandai', 'Amir P. Sadeghi', 'Tissa H. Illangasekare'],
                'published_date': '2022',
                'doi_or_id': '10.1029/2022WR032155',
                'source_url': 'https://doi.org/10.1029/2022WR032155'
            }
        ]

        patents_data = [
            {
                'title': 'US10983054B2: Agricultural irrigation scheduling using satellite thermal radiometry and localized moisture nodes',
                'abstract': 'A system comprising orbital thermal infrared sensor inputs and ground sensor telemetry communicating via cellular or LoRa mesh. Volumetric soil moisture is estimated for field zones based on evaporative fraction calculations. The system adjusts variable rate pivot irrigation valves based on threshold setpoints.',
                'authors': ['John Deere Precision Ag Group', 'K. Anderson'],
                'published_date': '2021-04-20',
                'doi_or_id': 'US10983054B2',
                'source_url': 'https://patents.google.com/patent/US10983054B2/en'
            },
            {
                'title': 'US11452264B2: Dual-frequency capacitive soil probe with integrated temperature compensation and wireless telemetry',
                'abstract': 'An in-situ soil probe utilizing dual high-frequency oscillator circuits (70 MHz and 150 MHz) to decouple apparent dielectric permittivity from bulk ionic electrical conductivity. Includes an integrated negative temperature coefficient (NTC) thermistor positioned on the PCB copper trace to compensate for diurnal thermal oscillations.',
                'authors': ['Sentek Technologies', 'P. Buss'],
                'published_date': '2022-09-27',
                'doi_or_id': 'US11452264B2',
                'source_url': 'https://patents.google.com/patent/US11452264B2/en'
            }
        ]

        items_map = {}
        for p in papers_data:
            item, _ = KnowledgeItem.objects.get_or_create(
                project=project,
                title=p['title'],
                defaults={
                    'item_type': KnowledgeItem.ItemType.PAPER,
                    'abstract': p['abstract'],
                    'authors': p['authors'],
                    'published_date': p['published_date'],
                    'doi_or_id': p['doi_or_id'],
                    'source_url': p['source_url']
                }
            )
            items_map[p['doi_or_id']] = item

        for pt in patents_data:
            item, _ = KnowledgeItem.objects.get_or_create(
                project=project,
                title=pt['title'],
                defaults={
                    'item_type': KnowledgeItem.ItemType.PATENT,
                    'abstract': pt['abstract'],
                    'authors': pt['authors'],
                    'published_date': pt['published_date'],
                    'doi_or_id': pt['doi_or_id'],
                    'source_url': pt['source_url']
                }
            )
            items_map[pt['doi_or_id']] = item

        # Gaps
        gap1, _ = ResearchGap.objects.get_or_create(
            project=project,
            gap_title="Spatial Scale Mismatch Between Macro Satellite Reanalysis (~9km) and Smallholder Root-Zone Dynamics (<100m²)",
            defaults={
                'description': "Existing global remote sensing models (e.g. ERA5-Land, SMAP) provide coarse spatial resolutions (9km to 36km) and superficial optical penetration (top 0-5cm). Smallholder plots operate at sub-hectare scales where root-zone hydrology (15-60cm depth) is governed by sharp local soil texture boundaries and micro-topography, creating a critical uncalibrated inference gap for precision irrigation.",
                'gap_type': ResearchGap.GapType.SCALE_DISCREPANCY,
                'confidence': ResearchGap.Confidence.HIGH,
                'impact_score': 9.4,
                'evidence': [
                    {'item_id': str(items_map['10.5194/essd-13-4349-2021'].id), 'cite_reason': 'ERA5-Land reanalysis dataset confirms 9km spatial resolution, which is 3 orders of magnitude too coarse for sub-acre localized irrigation decision-making.'},
                    {'item_id': str(items_map['10.1016/j.rse.2020.111804'].id), 'cite_reason': 'Sentinel-1/2 synergy achieves 10-20m resolution but is physically limited to the upper 5cm skin layer.'}
                ],
                'suggested_direction': "Develop a Physics-Informed Neural Network (PINN) transfer function that downscales satellite reanalysis by coupling low-density in-situ capacitive probes with localized Digital Elevation Models (DEM)."
            }
        )

        gap2, _ = ResearchGap.objects.get_or_create(
            project=project,
            gap_title="Dielectric Drift and Salinity Crosstalk in Low-Cost Capacitive In-Situ Soil Probes",
            defaults={
                'description': "While low-cost dielectric and capacitive sensor nodes enable affordable field deployment, they suffer from uncompensated measurement drift exceeding 25% due to diurnal soil temperature fluctuations and ionic salinity shifts from fertilizer application. Current commercial patent architectures assume factory pre-calibrated curves that fail across variable mineralogies.",
                'gap_type': ResearchGap.GapType.METHODOLOGICAL_LIMITATION,
                'confidence': ResearchGap.Confidence.HIGH,
                'impact_score': 8.9,
                'evidence': [
                    {'item_id': str(items_map['10.1016/j.agwat.2019.105740'].id), 'cite_reason': 'Demonstrates sensor drift up to 28% across diurnal thermal cycles and ionic fertilizer spikes in agricultural soils.'},
                    {'item_id': str(items_map['US11452264B2'].id), 'cite_reason': 'Prior-art patent relies on dual-frequency hardware but does not account for clay organic matter mineralization.'}
                ],
                'suggested_direction': "Formulate an edge-based adaptive Kalman filter or dual-frequency impedance ratio algorithm that decouples electrical conductivity (salinity) from true volumetric water content."
            }
        )

        # Flagged Low-Confidence Gap for Staff Spot-Check Review
        gap_flagged, _ = ResearchGap.objects.get_or_create(
            project=project,
            gap_title="Quantum SQUID Magnetometry for Deep Aquifer Transmissivity Mapping (<200m)",
            defaults={
                'description': "Speculative mapping of subterranean water table fluctuations using airborne Superconducting Quantum Interference Devices (SQUIDs). Limited empirical literature and high susceptibility to geomagnetic interference in basaltic volcanic terrains.",
                'gap_type': ResearchGap.GapType.KNOWLEDGE_VOID,
                'confidence': ResearchGap.Confidence.LOW,
                'impact_score': 5.8,
                'evidence': [
                    {'item_id': str(items_map['10.5194/essd-13-4349-2021'].id), 'cite_reason': 'ERA5-Land global dataset lacks deep aquifer boundary conditions.'}
                ],
                'suggested_direction': "Conduct preliminary cryogenic SQUID shielding feasibility simulations before field trials."
            }
        )

        # Hypotheses
        hypo1, _ = Hypothesis.objects.get_or_create(
            project=project,
            gap=gap1,
            hypothesis_text="Assimilating 10m Sentinel-1 C-band SAR backscatter with a 1D Richard's Equation Physics-Informed Neural Network (PINN) reconstructs root-zone volumetric water content (15-60cm depth) with RMSE < 0.035 m³/m³ using only 1 in-situ probe per 5 hectares.",
            defaults={
                'rationale': "By penalizing physical conservation of mass and hydraulic gradient violations across heterogeneous soil horizons, the neural network learns realistic downward hydraulic percolation dynamics from top-layer satellite radar backscatter without requiring dense sensor grids.",
                'testability': Hypothesis.Testability.HIGH,
                'confidence_score': 9.2,
                'falsification_criteria': "If the root-zone (15-60cm) prediction error exceeds RMSE of 0.050 m³/m³ compared against calibrated TDR ground truth probes, or if purely empirical LSTM baselines outperform PINN mass conservation under unobserved drought conditions.",
                'is_selected': True
            }
        )

        # Flagged Low-Testability Hypothesis for Staff Spot-Check Review
        Hypothesis.objects.get_or_create(
            project=project,
            gap=gap_flagged,
            hypothesis_text="Orbital quantum gravimetry constellations can infer micro-pore soil capillary pressure gradients at millimeter scale through uncalibrated basalt strata.",
            defaults={
                'rationale': "Gravitational gradient tensors are theoretically sensitive to dense water mass redistribution in deep unconfined aquifers.",
                'testability': Hypothesis.Testability.LOW,
                'confidence_score': 5.4,
                'falsification_criteria': "If GRACE-FO orbital noise threshold exceeds sub-millimeter terrestrial moisture mass signal.",
                'is_selected': False
            }
        )

        # Experiment Design
        ExperimentDesign.objects.get_or_create(
            project=project,
            hypothesis=hypo1,
            defaults={
                'title': "Controlled Multi-Horizon Soil Column Lysimeter & Micro-Basin PINN Hydrology Validation",
                'methodology': "Deploy an experimental trial across 6 controlled outdoor soil lysimeter columns (clay loam, sandy loam, and silty clay) instrumented with multi-depth research-grade TDR probes at 5, 15, 30, 45, and 60cm depths. Collect concurrent Sentinel-1 GRD SAR backscatter and train a PINN incorporating van Genuchten soil water retention parameters.",
                'protocol_steps': [
                    {'phase': 1, 'title': 'Lysimeter Instrumentation & Baseline Calibration', 'duration_weeks': 2, 'deliverable': 'Calibrated TDR soil columns with automated 15-minute logging telemetry.'},
                    {'phase': 2, 'title': 'Satellite SAR Ingestion & Atmospheric Preprocessing', 'duration_weeks': 2, 'deliverable': 'Geometric terrain correction, Lee speckle filtering, and radiometric calibration pipeline for Sentinel-1.'},
                    {'phase': 3, 'title': 'PINN Architecture Training & Richard\'s Equation Integration', 'duration_weeks': 4, 'deliverable': 'Trained neural network minimizing combined supervised MSE loss and hydraulic PDE residual loss.'},
                    {'phase': 4, 'title': 'Stress Testing & Drought Generalization Evaluation', 'duration_weeks': 2, 'deliverable': 'Comprehensive validation report benchmarking against unconstrained LSTM and standard hydrologic models.'}
                ],
                'evaluation_metrics': [
                    {'name': 'Root-Zone Volumetric Moisture RMSE', 'target': '< 0.035', 'baseline': '0.068 (Standard Satellite LUT)', 'unit': 'm³/m³', 'description': 'Root-mean-square error against deep TDR sensors.'},
                    {'name': 'Hydraulic Mass Balance Violation Rate', 'target': '< 1.5%', 'baseline': '14.2% (Standard LSTM)', 'unit': '%', 'description': 'Percentage deviation from 1D mass conservation equation.'},
                    {'name': 'Forecasting Horizon Lead Time', 'target': '72', 'baseline': '24', 'unit': 'hours', 'description': 'Effective predictive lead time before irrigation depletion point.'}
                ],
                'expected_outcomes': "Demonstration of sub-0.035 m³/m³ root-zone accuracy across variable soil types, with significant reduction in mass-balance violations compared to purely data-driven black-box neural networks.",
                'estimated_duration_weeks': 10,
                'estimated_risk': ExperimentDesign.RiskLevel.MEDIUM,
                'estimated_cost_usd': 580.0,
                'required_resources': [
                    '6x Soil lysimeter columns (100cm depth)',
                    '15x CS655 Research-grade Campbell Scientific TDR probes',
                    'Copernicus Sentinel-1 SAR & Sentinel-2 MSI open datasets',
                    'NVIDIA RTX 4090 GPU Compute Instance (PyTorch / DeepXDE)'
                ]
            }
        )

        # Patent Checks
        for patent_item in [items_map['US10983054B2'], items_map['US11452264B2']]:
            PatentCheck.objects.get_or_create(
                project=project,
                hypothesis=hypo1,
                patent_item=patent_item,
                defaults={
                    'similarity_score': 0.68 if '10983054' in patent_item.doi_or_id else 0.52,
                    'overlap_flag': PatentCheck.OverlapFlag.NOVEL_ANGLE,
                    'explanation': f"The claims of {patent_item.doi_or_id} focus on hardware circuitry and empirical thermal indices. Our hypothesis introduces a differentiable physics-informed PDE loss function that downscales satellite data to root-zone depths, presenting a novel algorithmic angle."
                }
            )

        # Multi-Agent Orchestration Events
        AgentActivityEvent.objects.filter(project=project).delete()
        events_soil = [
            (AgentActivityEvent.AgentType.KNOWLEDGE_COLLECTOR, AgentActivityEvent.EventStatus.HARVESTING, "Extracted 4 high-relevance search vectors from project abstract: ['soil moisture prediction machine learning', 'satellite remote sensing irrigation smallholder', 'capacitance sensor soil moisture IoT', 'physics informed neural network hydrology'].", AgentActivityEvent.EventLevel.INFO, 1, {'keywords_count': 4}),
            (AgentActivityEvent.AgentType.KNOWLEDGE_COLLECTOR, AgentActivityEvent.EventStatus.COMPLETED, "Harvested 4 peer-reviewed publications from Semantic Scholar & 2 prior-art patents from USPTO / PatentsView API.", AgentActivityEvent.EventLevel.SUCCESS, 2, {'papers_count': 4, 'patents_count': 2}),
            (AgentActivityEvent.AgentType.CHROMA_VECTOR, AgentActivityEvent.EventStatus.SYNTHESIZING, "Generating 384-dimensional dense semantic embeddings via SentenceTransformers (all-MiniLM-L6-v2) for 6 knowledge documents.", AgentActivityEvent.EventLevel.INFO, 3, {'embedding_model': 'all-MiniLM-L6-v2', 'dim': 384}),
            (AgentActivityEvent.AgentType.CHROMA_VECTOR, AgentActivityEvent.EventStatus.COMPLETED, f"Indexed 6 vectors into persistent ChromaDB collection 'project_{str(project.id)[:8]}'. Semantic search ready.", AgentActivityEvent.EventLevel.SUCCESS, 4, {'indexed_count': 6}),
            (AgentActivityEvent.AgentType.GAP_REASONING, AgentActivityEvent.EventStatus.REASONING, "Cross-referencing satellite spatial resolutions (9km ERA5-Land) against root-zone in-situ dielectric sensor physics across 6 items...", AgentActivityEvent.EventLevel.INFO, 5, {'analyzed_items': 6}),
            (AgentActivityEvent.AgentType.GAP_REASONING, AgentActivityEvent.EventStatus.COMPLETED, "Identified 2 critical research gaps with grounding evidence: Spatial Scale Mismatch (9.4/10) & Dielectric Drift (8.9/10).", AgentActivityEvent.EventLevel.SUCCESS, 6, {'gaps_count': 2}),
            (AgentActivityEvent.AgentType.BAYESIAN_HYPOTHESIS, AgentActivityEvent.EventStatus.REASONING, "Synthesizing testable hypothesis bridging 1D Richard's Equation PINNs with Sentinel-1 SAR backscatter...", AgentActivityEvent.EventLevel.INFO, 7, {'selected_gaps': 2}),
            (AgentActivityEvent.AgentType.BAYESIAN_HYPOTHESIS, AgentActivityEvent.EventStatus.COMPLETED, "Generated 1 high-testability hypothesis (Confidence 9.2/10) with explicit falsification criteria.", AgentActivityEvent.EventLevel.SUCCESS, 8, {'hypotheses_count': 1}),
            (AgentActivityEvent.AgentType.PROTOCOL_ARCHITECT, AgentActivityEvent.EventStatus.SYNTHESIZING, "Architecting 4-phase experimental validation protocol, sensor Bill of Materials, and statistical metric benchmarks...", AgentActivityEvent.EventLevel.INFO, 9, {'phases': 4}),
            (AgentActivityEvent.AgentType.PROTOCOL_ARCHITECT, AgentActivityEvent.EventStatus.COMPLETED, "Synthesized 10-week validation protocol across 6 soil lysimeter columns ($580 estimated budget).", AgentActivityEvent.EventLevel.SUCCESS, 10, {'duration_weeks': 10, 'estimated_cost': 580.0}),
            (AgentActivityEvent.AgentType.PRIOR_ART_EXAMINER, AgentActivityEvent.EventStatus.EVALUATING, "Querying ChromaDB vector index for patent claim overlap against US10983054B2 and US11452264B2...", AgentActivityEvent.EventLevel.INFO, 11, {'patents_queried': 2}),
            (AgentActivityEvent.AgentType.PRIOR_ART_EXAMINER, AgentActivityEvent.EventStatus.COMPLETED, "Prior-art analysis complete: Confirmed NOVEL_ANGLE (Algorithmic PDE loss distinguishes from hardware prior art).", AgentActivityEvent.EventLevel.SUCCESS, 12, {'novel_count': 2, 'potential_conflicts': 0}),
            (AgentActivityEvent.AgentType.DOSSIER_COMPILER, AgentActivityEvent.EventStatus.COMPLETED, "Compiled full executive research dossier with cryptographic timestamp and publication-grade formatting.", AgentActivityEvent.EventLevel.SUCCESS, 13, {'format': 'PDF/ReportLab', 'pages': 3}),
        ]
        for agent_name, status, msg, level, step, meta in events_soil:
            AgentActivityEvent.objects.create(
                project=project,
                agent_name=agent_name,
                status=status,
                message=msg,
                level=level,
                step_number=step,
                metadata=meta
            )
        # Celery Task Logs for Task Health Telemetry
        TaskLog.objects.filter(project=project).delete()
        tasks_soil = [
            ("knowledge.tasks.collect_knowledge_task", TaskLog.TaskStatus.SUCCESS, 2.41, ""),
            ("knowledge.tasks.generate_embeddings_task", TaskLog.TaskStatus.SUCCESS, 1.83, ""),
            ("gaps.tasks.analyze_gaps_task", TaskLog.TaskStatus.SUCCESS, 3.12, ""),
            ("hypotheses.tasks.generate_hypotheses_task", TaskLog.TaskStatus.SUCCESS, 2.76, ""),
            ("experiments.tasks.design_experiments_task", TaskLog.TaskStatus.SUCCESS, 4.05, ""),
            ("patents.tasks.run_patent_check_task", TaskLog.TaskStatus.SUCCESS, 1.95, ""),
            ("knowledge.tasks.sync_openalex_feed", TaskLog.TaskStatus.RETRY, 0.88, "Rate limit threshold reached on external upstream endpoint (HTTP 429), retried successfully with backoff."),
        ]
        for task_name, task_status, duration, err in tasks_soil:
            TaskLog.objects.create(
                task_name=task_name,
                task_id=f"celery-{uuid.uuid4().hex[:12]}",
                project=project,
                status=task_status,
                duration_seconds=duration,
                error_message=err,
                metadata={'executor': 'celery@discoveryos-worker-1'}
            )

        self.stdout.write(self.style.SUCCESS("[OK] Project 1 (Soil Moisture) seeded successfully with 13 agent events and 7 Celery task logs."))

    def seed_protac_project(self, owner):
        self.stdout.write("Seeding Project 2: PROTAC KRAS G12D Targeted Degradation...")

        project, created = Project.objects.get_or_create(
            title="Targeted degradation of KRAS G12D oncoprotein via bifunctional PROTAC molecular glues",
            defaults={
                'owner': owner,
                'description': (
                    "Rational structure-guided design of novel heterobifunctional proteolysis-targeting chimeras "
                    "(PROTACs) and molecular glues that recruit the Cereblon (CRBN) or VHL E3 ubiquitin ligase "
                    "to selectively polyubiquitinate and proteasomally degrade the oncogenic KRAS G12D mutant in "
                    "pancreatic ductal adenocarcinoma (PDAC) and non-small cell lung cancer (NSCLC) models."
                ),
                'workflow_stage': Project.WorkflowStage.COMPLETED,
                'metadata': {
                    'domain': 'Oncology & Targeted Protein Degradation',
                    'target_disease': 'Pancreatic Ductal Adenocarcinoma (PDAC) & NSCLC',
                    'keywords': [
                        'KRAS G12D allosteric inhibitor binding',
                        'targeted protein degradation oncology PROTAC',
                        'cereblon VHL E3 ligase molecular glue',
                        'pancreatic adenocarcinoma KRAS degradation'
                    ],
                }
            }
        )

        if not created:
            project.workflow_stage = Project.WorkflowStage.COMPLETED
            project.save()

        # Knowledge Items
        papers = [
            {
                'title': 'Structure-based design of selective KRAS G12D degraders inducing potent anti-tumor immunity in pancreatic cancer models',
                'abstract': 'Bifunctional degraders targeting KRAS G12D utilizing a novel allosteric switch-II binding moiety linked to a cereblon E3 ligase ligand demonstrate sub-nanomolar degradation (DC50 = 0.8 nM) in AsPC-1 and PANC-1 cells. Proteomic profiling confirms exquisite selectivity over wild-type KRAS and HRAS/NRAS isoforms.',
                'authors': ['David A. Popow', 'Nathanael S. Gray', 'Kevan M. Shokat'],
                'published_date': '2023',
                'doi_or_id': '10.1038/s41586-023-06123-x',
                'source_url': 'https://doi.org/10.1038/s41586-023-06123-x'
            },
            {
                'title': 'Ternary complex cooperativity and linker rigidification dictate target selectivity in PROTAC design',
                'abstract': 'Thermodynamic cooperativity (alpha factor > 1) in target-PROTAC-E3 ligase ternary complex formation is predominantly governed by linker length and conformational entropy. Flexible PEG linkers suffer from high entropic penalties, whereas spirocyclic and alkynyl linkers enforce productive spatial orientation for lysine ubiquitination.',
                'authors': ['Alessio Ciulli', 'Markus Schapira', 'Craig M. Crews'],
                'published_date': '2021',
                'doi_or_id': '10.1021/acs.jmedchem.1c00845',
                'source_url': 'https://doi.org/10.1021/acs.jmedchem.1c00845'
            }
        ]

        patents = [
            {
                'title': 'US11623912B2: Bifunctional compounds for degradation of KRAS mutant proteins and methods of use',
                'abstract': 'Discloses heterobifunctional molecules comprising a KRAS G12D/G12V/G12C inhibitor conjugated through a flexible linker to an E3 ubiquitin ligase binding moiety (thalidomide or lenalidomide analogue). Methods for treating KRAS-driven carcinomas are described.',
                'authors': ['Arvinas Operations Inc', 'Dana-Farber Cancer Institute'],
                'published_date': '2023-04-11',
                'doi_or_id': 'US11623912B2',
                'source_url': 'https://patents.google.com/patent/US11623912B2/en'
            }
        ]

        items_map = {}
        for p in papers:
            item, _ = KnowledgeItem.objects.get_or_create(
                project=project,
                title=p['title'],
                defaults={
                    'item_type': KnowledgeItem.ItemType.PAPER,
                    'abstract': p['abstract'],
                    'authors': p['authors'],
                    'published_date': p['published_date'],
                    'doi_or_id': p['doi_or_id'],
                    'source_url': p['source_url']
                }
            )
            items_map[p['doi_or_id']] = item

        for pt in patents:
            item, _ = KnowledgeItem.objects.get_or_create(
                project=project,
                title=pt['title'],
                defaults={
                    'item_type': KnowledgeItem.ItemType.PATENT,
                    'abstract': pt['abstract'],
                    'authors': pt['authors'],
                    'published_date': pt['published_date'],
                    'doi_or_id': pt['doi_or_id'],
                    'source_url': pt['source_url']
                }
            )
            items_map[pt['doi_or_id']] = item

        # Gaps
        gap1, _ = ResearchGap.objects.get_or_create(
            project=project,
            gap_title="Linker Entropic Penalty and Hook Effect in Macrocyclic vs Linear KRAS G12D Degraders",
            defaults={
                'description': "Current commercial and academic KRAS G12D PROTACs rely on long, flexible PEG linkers that suffer from high conformational entropy loss upon ternary complex formation. This induces premature binary complex saturation ('hook effect') at micromolar concentrations and reduces in-vivo oral bioavailability (F < 5%).",
                'gap_type': ResearchGap.GapType.METHODOLOGICAL_LIMITATION,
                'confidence': ResearchGap.Confidence.HIGH,
                'impact_score': 9.6,
                'evidence': [
                    {'item_id': str(items_map['10.1021/acs.jmedchem.1c00845'].id), 'cite_reason': 'Confirms that entropic penalties in flexible PEG chains diminish thermodynamic cooperativity (alpha factor) and trigger premature binary competition.'},
                    {'item_id': str(items_map['US11623912B2'].id), 'cite_reason': 'Patent claims claim linear flexible alkyl/PEG linkers without rigidified spirocyclic or macrocyclic constrained motifs.'}
                ],
                'suggested_direction': "Synthesize conformationally constrained spirocyclic or macrocyclized PROTAC scaffolds that pre-organize the ternary complex geometry and elevate cooperativity alpha > 15."
            }
        )

        # Hypotheses
        hypo1, _ = Hypothesis.objects.get_or_create(
            project=project,
            gap=gap1,
            hypothesis_text="Macrocyclization of the linker connecting the KRAS G12D Switch-II pocket binder to the CRBN immunomodulatory glutarimide ring will elevate ternary complex cooperativity (alpha > 18.0) and achieve picomolar degradation potency (DC50 < 0.25 nM) with > 100-fold selectivity over wild-type KRAS.",
            defaults={
                'rationale': "Pre-organizing the bioactive conformation reduces entropic binding penalties and locks the spatial presentation of solvent-exposed surface lysines (K104, K147) for rapid polyubiquitination while preventing binary saturation.",
                'testability': Hypothesis.Testability.HIGH,
                'confidence_score': 9.4,
                'falsification_criteria': "If macrocyclic analog fails to achieve DC50 < 1.0 nM in AsPC-1 cells, or if cooperativity alpha remains below 5.0 as measured by TR-FRET ternary complex assay.",
                'is_selected': True
            }
        )

        # Experiment Design
        ExperimentDesign.objects.get_or_create(
            project=project,
            hypothesis=hypo1,
            defaults={
                'title': "TR-FRET Ternary Complex Kinetics & Quantitative Western Blot Degradation Assays",
                'methodology': "Perform recombinant protein expression of KRAS G12D (1-169) and CRBN-DDB1 complex. Evaluate ternary complex formation kinetics via Time-Resolved Förster Resonance Energy Transfer (TR-FRET). Assess cellular degradation efficacy in human AsPC-1 and MIA PaCa-2 pancreatic carcinoma cell lines via automated capillary Western blotting (WES).",
                'protocol_steps': [
                    {'phase': 1, 'title': 'Recombinant Protein Purification & TR-FRET Binding Assay', 'duration_weeks': 3, 'deliverable': 'Thermodynamic cooperativity curves and Kd values for binary vs ternary complexes.'},
                    {'phase': 2, 'title': 'Cellular Degradation DC50 and Kinetics Profiling', 'duration_weeks': 3, 'deliverable': 'Time-course and dose-response Western blot degradation curves.'},
                    {'phase': 3, 'title': 'Global Quantitative TMT Mass Spectrometry Proteomics', 'duration_weeks': 4, 'deliverable': 'Whole-cell proteome selectivity volcano plot verifying absence of off-target degradation.'}
                ],
                'evaluation_metrics': [
                    {'name': 'KRAS G12D Degradation Potency (DC50)', 'target': '< 0.25', 'baseline': '4.5 (Linear PROTAC)', 'unit': 'nM', 'description': 'Concentration required for 50% protein degradation at 12h.'},
                    {'name': 'Ternary Complex Cooperativity (Alpha)', 'target': '> 18.0', 'baseline': '1.8 (Linear PEG)', 'unit': 'dimensionless', 'description': 'Ratio of ternary Kd to binary Kd measured via TR-FRET.'},
                    {'name': 'Maximum Target Degradation (Dmax)', 'target': '> 95%', 'baseline': '82%', 'unit': '%', 'description': 'Maximum achievable oncoprotein clearance.'}
                ],
                'expected_outcomes': "Demonstration of sub-nanomolar DC50 with complete clearance of KRAS G12D and negligible off-target degradation across 8,000+ quantified proteins in TMT proteomics.",
                'estimated_duration_weeks': 10,
                'estimated_risk': ExperimentDesign.RiskLevel.MEDIUM,
                'estimated_cost_usd': 3200.0,
                'required_resources': [
                    'Recombinant KRAS G12D (GMP grade) & CRBN-DDB1 complex',
                    'AsPC-1 and MIA PaCa-2 human pancreatic cancer cell lines',
                    'ProteinSimple WES Capillary Electrophoresis Immunoassay System',
                    'Thermo Orbitrap Exploris 480 Mass Spectrometer (TMTpro 16plex)'
                ]
            }
        )

        # Patent Checks
        PatentCheck.objects.get_or_create(
            project=project,
            hypothesis=hypo1,
            patent_item=items_map['US11623912B2'],
            defaults={
                'similarity_score': 0.74,
                'overlap_flag': PatentCheck.OverlapFlag.NOVEL_ANGLE,
                'explanation': "While US11623912B2 claims broad heterobifunctional degradation architectures, it specifies flexible aliphatic chains. Our hypothesis introduces a rigidified macrocyclic conformation that circumvents the hook effect and enhances cooperativity, establishing an inventive step."
            }
        )

        # Multi-Agent Orchestration Events
        AgentActivityEvent.objects.filter(project=project).delete()
        events_protac = [
            (AgentActivityEvent.AgentType.KNOWLEDGE_COLLECTOR, AgentActivityEvent.EventStatus.HARVESTING, "Extracted 4 oncology/TPD query concepts: ['KRAS G12D allosteric inhibitor binding', 'targeted protein degradation oncology PROTAC', 'cereblon VHL E3 ligase molecular glue', 'pancreatic adenocarcinoma KRAS degradation'].", AgentActivityEvent.EventLevel.INFO, 1, {'keywords_count': 4}),
            (AgentActivityEvent.AgentType.KNOWLEDGE_COLLECTOR, AgentActivityEvent.EventStatus.COMPLETED, "Harvested Nature/JMC literature & US11623912B2 patent claims.", AgentActivityEvent.EventLevel.SUCCESS, 2, {'papers_count': 2, 'patents_count': 1}),
            (AgentActivityEvent.AgentType.CHROMA_VECTOR, AgentActivityEvent.EventStatus.SYNTHESIZING, "Generating dense semantic embeddings for 3 chemical biology & patent literature items.", AgentActivityEvent.EventLevel.INFO, 3, {'embedding_model': 'all-MiniLM-L6-v2'}),
            (AgentActivityEvent.AgentType.CHROMA_VECTOR, AgentActivityEvent.EventStatus.COMPLETED, f"Indexed 3 vectors into ChromaDB collection 'project_{str(project.id)[:8]}'.", AgentActivityEvent.EventLevel.SUCCESS, 4, {'indexed_count': 3}),
            (AgentActivityEvent.AgentType.GAP_REASONING, AgentActivityEvent.EventStatus.REASONING, "Cross-referencing linker conformational entropy against ternary complex cooperativity (alpha factor)...", AgentActivityEvent.EventLevel.INFO, 5, {'analyzed_items': 3}),
            (AgentActivityEvent.AgentType.GAP_REASONING, AgentActivityEvent.EventStatus.COMPLETED, "Identified 1 critical research gap: Linker Entropic Penalty & Hook Effect in Macrocyclic vs Linear PROTACs (9.6/10).", AgentActivityEvent.EventLevel.SUCCESS, 6, {'gaps_count': 1}),
            (AgentActivityEvent.AgentType.BAYESIAN_HYPOTHESIS, AgentActivityEvent.EventStatus.REASONING, "Synthesizing hypothesis for macrocyclic Switch-II pocket binder to CRBN glutarimide ring...", AgentActivityEvent.EventLevel.INFO, 7, {'selected_gaps': 1}),
            (AgentActivityEvent.AgentType.BAYESIAN_HYPOTHESIS, AgentActivityEvent.EventStatus.COMPLETED, "Generated 1 high-testability hypothesis predicting picomolar DC50 (<0.25 nM) and alpha > 18.0.", AgentActivityEvent.EventLevel.SUCCESS, 8, {'hypotheses_count': 1}),
            (AgentActivityEvent.AgentType.PROTOCOL_ARCHITECT, AgentActivityEvent.EventStatus.SYNTHESIZING, "Synthesizing 3-phase assay protocol: TR-FRET cooperativity, capillary Western blot, and TMT mass spec...", AgentActivityEvent.EventLevel.INFO, 9, {'phases': 3}),
            (AgentActivityEvent.AgentType.PROTOCOL_ARCHITECT, AgentActivityEvent.EventStatus.COMPLETED, "Synthesized 10-week validation protocol across human AsPC-1 cell lines ($3,200 estimated budget).", AgentActivityEvent.EventLevel.SUCCESS, 10, {'duration_weeks': 10, 'estimated_cost': 3200.0}),
            (AgentActivityEvent.AgentType.PRIOR_ART_EXAMINER, AgentActivityEvent.EventStatus.EVALUATING, "Analyzing claim breadth of US11623912B2 regarding linear alkyl linkers vs macrocyclic conformations...", AgentActivityEvent.EventLevel.INFO, 11, {'patents_queried': 1}),
            (AgentActivityEvent.AgentType.PRIOR_ART_EXAMINER, AgentActivityEvent.EventStatus.COMPLETED, "Prior-art analysis complete: Confirmed NOVEL_ANGLE (Macrocyclic conformation circumvents hook effect).", AgentActivityEvent.EventLevel.SUCCESS, 12, {'novel_count': 1, 'potential_conflicts': 0}),
            (AgentActivityEvent.AgentType.DOSSIER_COMPILER, AgentActivityEvent.EventStatus.COMPLETED, "Compiled full executive research dossier with cryptographic timestamp and publication-grade formatting.", AgentActivityEvent.EventLevel.SUCCESS, 13, {'format': 'PDF/ReportLab', 'pages': 3}),
        ]
        for agent_name, status, msg, level, step, meta in events_protac:
            AgentActivityEvent.objects.create(
                project=project,
                agent_name=agent_name,
                status=status,
                message=msg,
                level=level,
                step_number=step,
                metadata=meta
            )
        # Celery Task Logs for Task Health Telemetry
        TaskLog.objects.filter(project=project).delete()
        tasks_protac = [
            ("knowledge.tasks.collect_knowledge_task", TaskLog.TaskStatus.SUCCESS, 1.95, ""),
            ("knowledge.tasks.generate_embeddings_task", TaskLog.TaskStatus.SUCCESS, 1.42, ""),
            ("gaps.tasks.analyze_gaps_task", TaskLog.TaskStatus.SUCCESS, 2.88, ""),
            ("hypotheses.tasks.generate_hypotheses_task", TaskLog.TaskStatus.SUCCESS, 2.15, ""),
            ("experiments.tasks.design_experiments_task", TaskLog.TaskStatus.SUCCESS, 3.65, ""),
            ("patents.tasks.run_patent_check_task", TaskLog.TaskStatus.SUCCESS, 1.82, ""),
        ]
        for task_name, task_status, duration, err in tasks_protac:
            TaskLog.objects.create(
                task_name=task_name,
                task_id=f"celery-{uuid.uuid4().hex[:12]}",
                project=project,
                status=task_status,
                duration_seconds=duration,
                error_message=err,
                metadata={'executor': 'celery@discoveryos-worker-2'}
            )

        self.stdout.write(self.style.SUCCESS("[OK] Project 2 (PROTAC KRAS G12D) seeded successfully with 13 agent events and 6 Celery task logs."))
