"""
Multi-Discipline Reasoning Modes for DiscoveryOS

Empowers DiscoveryOS to operate across any academic or industrial discipline:
- Computer Science & AI
- Natural & Physical Sciences
- Social Sciences & Psychology
- Biomedical & Healthcare
- Business & Economics
- Engineering & Robotics
- Environmental & Agriculture
- Humanities & Public Policy
- Interdisciplinary / General Innovation

Each discipline tailors:
1. LLM System Prompts (gap discovery, hypothesis formulation, experiment design)
2. Evaluation Metrics (e.g. accuracy vs p-value vs ROI vs strain load)
3. Methodology Frameworks (e.g. ablation studies vs RCTs vs in-vitro assays vs stress test benches)
4. Falsification Criteria standards
"""

from django.db import models


class Discipline(models.TextChoices):
    COMPUTER_SCIENCE = 'COMPUTER_SCIENCE', 'Computer Science & AI'
    NATURAL_SCIENCES = 'NATURAL_SCIENCES', 'Natural & Physical Sciences'
    SOCIAL_SCIENCES = 'SOCIAL_SCIENCES', 'Social Sciences & Psychology'
    BIOMEDICAL = 'BIOMEDICAL', 'Biomedical & Healthcare'
    BUSINESS_ECONOMICS = 'BUSINESS_ECONOMICS', 'Business & Economics'
    ENGINEERING = 'ENGINEERING', 'Engineering & Robotics'
    ENVIRONMENTAL_AGRI = 'ENVIRONMENTAL_AGRI', 'Environmental & Agriculture'
    HUMANITIES_POLICY = 'HUMANITIES_POLICY', 'Humanities & Public Policy'
    GENERAL = 'GENERAL', 'Interdisciplinary & General Innovation'


DISCIPLINE_CATALOGUE = {
    Discipline.COMPUTER_SCIENCE: {
        "id": Discipline.COMPUTER_SCIENCE,
        "name": "Computer Science & AI",
        "tagline": "Algorithmic benchmarking, ablation studies, runtime profiling, and machine learning architectures",
        "icon": "Cpu",
        "badge_color": "blue",
        "validation_framework": "Empirical Benchmarking & Statistical Cross-Validation",
        "experiment_types": [
            "Algorithmic Benchmark",
            "Ablation Study",
            "Latency & Memory Profiling",
            "Adversarial Robustness Test",
            "Zero/Few-Shot Generalization Test"
        ],
        "default_metrics": [
            {"name": "Accuracy / Macro F1", "unit": "% / Score", "target": ">= 92.5%"},
            {"name": "Inference Latency", "unit": "ms / batch", "target": "<= 25 ms"},
            {"name": "Peak Memory / VRAM Footprint", "unit": "MB", "target": "<= 1800 MB"},
            {"name": "Parameter Efficiency", "unit": "M Parameters", "target": "<= 45M"}
        ],
        "typical_resources": [
            "PyTorch / HuggingFace Transformers",
            "NVIDIA RTX / A100 GPU Instance",
            "Standard Evaluation Benchmark (GLUE / MMLU / Custom Test Split)",
            "Weights & Biases / MLflow Telemetry Tracker"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: COMPUTER SCIENCE & AI
- Structure experiments around quantitative algorithmic benchmarks, train/validation/test holdout splits, baseline model comparisons (e.g. XGBoost, Transformer SOTA), and ablation analyses.
- Formulate falsification criteria based on statistical non-inferiority, runtime/VRAM regressions, or failure to beat baseline accuracy by >= 5%.
- Reference datasets, model architectures, hyperparameter grids, and computational loss functions."""
    },

    Discipline.NATURAL_SCIENCES: {
        "id": Discipline.NATURAL_SCIENCES,
        "name": "Natural & Physical Sciences",
        "tagline": "Controlled physical/chemical mechanisms, sensor telemetry, thermodynamics, and laboratory assay calibration",
        "icon": "Atom",
        "badge_color": "purple",
        "validation_framework": "Controlled Laboratory Experimentation & First-Principles Physics",
        "experiment_types": [
            "Controlled Physical Assay",
            "Spectroscopic Analysis",
            "Thermodynamic Degradation Run",
            "Sensor Precision Calibration",
            "Microscopic Particle Characterization"
        ],
        "default_metrics": [
            {"name": "Conversion Efficiency / Yield", "unit": "%", "target": ">= 34.0%"},
            {"name": "Sensor Precision Drift", "unit": "% Relative Error", "target": "<= 2.5%"},
            {"name": "Signal-to-Noise Ratio (SNR)", "unit": "dB", "target": ">= 28 dB"},
            {"name": "Thermal / Environmental Stability", "unit": "Hours", "target": ">= 500 hrs"}
        ],
        "typical_resources": [
            "Calibrated Analytical Sensor Probes & Data Acquisition (DAQ) Unit",
            "Environmental Chamber / Thermal Cycling Incubator",
            "Spectrophotometer / High-Precision Analytical Balance",
            "MATLAB / Python SciPy Signal Processing Suite"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: NATURAL & PHYSICAL SCIENCES
- Emphasize physical apparatus, sensor calibration, atmospheric/thermal conditions, reagent purity, and analytical precision.
- Formulate falsification criteria based on physical conservation law violations, measurement drift exceeding tolerance, or signal-to-noise ratio drops."""
    },

    Discipline.SOCIAL_SCIENCES: {
        "id": Discipline.SOCIAL_SCIENCES,
        "name": "Social Sciences & Psychology",
        "tagline": "Randomized controlled trials (RCT), longitudinal surveys, behavioral interventions, and econometric regression",
        "icon": "Users",
        "badge_color": "emerald",
        "validation_framework": "Pre-Registered RCT & Multi-Variable Econometric Regression",
        "experiment_types": [
            "Randomized Controlled Trial (RCT)",
            "Longitudinal Survey Cohort",
            "Behavioral A/B Intervention",
            "Difference-in-Differences (DiD) Study",
            "Qualitative Thematic Coding"
        ],
        "default_metrics": [
            {"name": "Average Treatment Effect (ATE)", "unit": "Standard Deviations", "target": ">= +0.32 SD"},
            {"name": "Statistical Significance", "unit": "p-value", "target": "p < 0.01"},
            {"name": "Effect Size (Cohen's d)", "unit": "d", "target": ">= 0.40"},
            {"name": "Survey Instrument Reliability (Cronbach's α)", "unit": "Alpha", "target": ">= 0.82"}
        ],
        "typical_resources": [
            "Participant Cohort (Prolific / MTurk / University Subject Pool N=1,200)",
            "Qualtrics / Form Research Instrument",
            "R / Python statsmodels Econometric & Psychometric Suite",
            "Open Science Framework (OSF) Pre-Registration Protocol"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: SOCIAL SCIENCES & PSYCHOLOGY
- Require clear Institutional Review Board (IRB) ethical considerations, demographic stratification, randomized control vs treatment groups, and statistical power calculations (N >= 800 for beta=0.80).
- Formulate falsification criteria based on null treatment effect (p >= 0.05), high attrition bias (> 15%), or failure of internal psychometric consistency."""
    },

    Discipline.BIOMEDICAL: {
        "id": Discipline.BIOMEDICAL,
        "name": "Biomedical & Healthcare",
        "tagline": "Translational assays, drug target binding affinity, clinical biomarkers, and observational cohort studies",
        "icon": "HeartPulse",
        "badge_color": "rose",
        "validation_framework": "In-Vitro / In-Vivo Validation & Translational Clinical Endpoints",
        "experiment_types": [
            "Binding Affinity Assay (Kd / IC50)",
            "Cell Viability & Cytotoxicity Screen",
            "Observational Patient Cohort Analysis",
            "Pharmacokinetic / Pharmacodynamic (PK/PD) Profile",
            "Biomarker Expression Quantification (qPCR / ELISA)"
        ],
        "default_metrics": [
            {"name": "Half-Maximal Inhibitory Concentration (IC50)", "unit": "nM", "target": "<= 45 nM"},
            {"name": "Selectivity Index", "unit": "Fold Ratio", "target": ">= 12x"},
            {"name": "Hazard Ratio (HR)", "unit": "Ratio (95% CI)", "target": "<= 0.65 (p < 0.005)"},
            {"name": "Biomarker Modulation Delta", "unit": "% Expression", "target": ">= -65%"}
        ],
        "typical_resources": [
            "Validated Human Primary / Immortalized Cell Line Repository",
            "Microplate Reader / Flow Cytometer / qPCR Thermocycler",
            "BioPython & GraphPad Prism Statistical Bioassay Suite",
            "Clinical Trial / Genomic Database (ClinVar / TCGA / UK Biobank)"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: BIOMEDICAL & HEALTHCARE
- Focus on biological mechanisms, control vehicle comparisons, dose-response curves, specificity vs off-target toxicity, and clinical translational hurdles.
- Formulate falsification criteria based on IC50 > 100 nM, off-target cytotoxicity > 20%, or lack of in-vivo biomarker response."""
    },

    Discipline.BUSINESS_ECONOMICS: {
        "id": Discipline.BUSINESS_ECONOMICS,
        "name": "Business & Economics",
        "tagline": "Market pilot validation, customer willingness-to-pay, pricing elasticity, and cost-benefit econometric modeling",
        "icon": "TrendingUp",
        "badge_color": "amber",
        "validation_framework": "Empirical Market Testing & Causal Econometric Identification",
        "experiment_types": [
            "Controlled Market Pilot Launch",
            "Willingness-to-Pay (WTP) Conjoint Test",
            "Price Elasticity A/B Experiment",
            "Customer Acquisition Unit Economic Pilot",
            "Cost-Benefit Net Present Value (NPV) Model"
        ],
        "default_metrics": [
            {"name": "Conversion Rate Lift", "unit": "% Lift", "target": ">= +24.0%"},
            {"name": "Customer Acquisition Cost (CAC) Ratio", "unit": "LTV / CAC", "target": ">= 3.2x"},
            {"name": "Price Elasticity Coefficient (ε)", "unit": "Elasticity", "target": "between -0.8 and -1.2"},
            {"name": "Net Retention Rate (NRR)", "unit": "%", "target": ">= 115%"}
        ],
        "typical_resources": [
            "Live Digital Pilot Campaign (Stripe / PostHog / Google Ads)",
            "Stata / Python Pandas Econometric Modeling Suite",
            "Segmented Customer Interview Panel (N=50 Key Decision Makers)",
            "Financial Projection & Cash Flow Simulation Sandbox"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: BUSINESS & ECONOMICS
- Emphasize real-world market testing, customer behavioral signals over surveys, unit economics, regulatory barriers, and causal econometric identification.
- Formulate falsification criteria based on willingness-to-pay below marginal delivery cost, CAC > 1.5x target threshold, or negative net present value under sensitivity bounds."""
    },

    Discipline.ENGINEERING: {
        "id": Discipline.ENGINEERING,
        "name": "Engineering & Robotics",
        "tagline": "Hardware prototypes, stress tolerance benchmarks, CAD simulation, and electromechanical efficiency",
        "icon": "Wrench",
        "badge_color": "orange",
        "validation_framework": "Physical Prototype Stress Testing & Finite Element Analysis (FEA)",
        "experiment_types": [
            "Physical Prototype Load Test",
            "Electromechanical Efficiency Benchmark",
            "Finite Element Simulation (FEA)",
            "Thermal & Environmental Stress Cycle",
            "Sensor & Actuator Closed-Loop Latency Test"
        ],
        "default_metrics": [
            {"name": "Load Failure Safety Factor", "unit": "Multiplier", "target": ">= 2.2x Nominal"},
            {"name": "Energy Conversion Efficiency", "unit": "%", "target": ">= 88.5%"},
            {"name": "Mean Time Between Failures (MTBF)", "unit": "Hours", "target": ">= 3,500 hrs"},
            {"name": "Control Loop Latency", "unit": "ms", "target": "<= 8.0 ms"}
        ],
        "typical_resources": [
            "CAD Modeling & FEA Simulation Software (SolidWorks / Ansys / FreeCAD)",
            "CNC Machining / Rapid 3D Prototyping Hardware",
            "Multi-Channel Oscilloscope & Strain Gauge Telemetry Unit",
            "Microcontroller / DSP Test Bench (STM32 / ESP32 / Arduino)"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: ENGINEERING & ROBOTICS
- Focus on material specifications, safety factors, tolerances, electromechanical actuation, power loss, and hardware failure modes.
- Formulate falsification criteria based on mechanical yield deformation below safety margin, thermal runaway, or control instability."""
    },

    Discipline.ENVIRONMENTAL_AGRI: {
        "id": Discipline.ENVIRONMENTAL_AGRI,
        "name": "Environmental & Agriculture",
        "tagline": "Geospatial satellite remote sensing, multi-plot agronomic field trials, carbon flux, and sustainability models",
        "icon": "Sprout",
        "badge_color": "teal",
        "validation_framework": "Multi-Site Longitudinal Field Trials & Satellite Ground-Truthing",
        "experiment_types": [
            "Randomized Complete Block Field Trial",
            "Satellite Remote Sensing Ground-Truthing",
            "Soil Organic Carbon & Nutrient Flux Monitoring",
            "Microclimate Telemetry Array Benchmark",
            "Lifecycle Carbon Footprint Assessment"
        ],
        "default_metrics": [
            {"name": "Crop Yield / Biomass Gain", "unit": "% Increase", "target": ">= +18.5%"},
            {"name": "Satellite Downscaling Correlation (R2)", "unit": "Pearson R2", "target": ">= 0.85"},
            {"name": "Irrigation Water Use Reduction", "unit": "% Conserved", "target": ">= -25.0%"},
            {"name": "Soil Organic Carbon Accretion", "unit": "g C / kg soil", "target": ">= +1.4 g/kg"}
        ],
        "typical_resources": [
            "Sentinel-2 / Landsat Multispectral Remote Sensing API",
            "In-Situ Capacitive & Meteorological Sensor Nodes",
            "GIS & Spatial Data Stack (QGIS, GeoPandas, Rasterio)",
            "Calibrated Laboratory Soil Core & Drying Apparatus"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: ENVIRONMENTAL & AGRICULTURE
- Focus on seasonal variation, microclimate heterogeneity, satellite ground-truth validation, soil textures, and long-term ecological balance.
- Formulate falsification criteria based on satellite correlation R2 < 0.70, water savings < 10%, or yield penalties under weather anomalies."""
    },

    Discipline.HUMANITIES_POLICY: {
        "id": Discipline.HUMANITIES_POLICY,
        "name": "Humanities & Public Policy",
        "tagline": "Qualitative comparative analysis, legislative text corpus analysis, ethics assessment, and policy pilot impact",
        "icon": "BookMarked",
        "badge_color": "indigo",
        "validation_framework": "Synthetic Control Method & Systematic Qualitative Comparative Analysis (QCA)",
        "experiment_types": [
            "Cross-Jurisdictional Policy Comparative Analysis",
            "Synthetic Control Impact Evaluation",
            "Legislative Corpus NLP Topic Modeling",
            "Stakeholder Delphi Consensus Panel",
            "Equity & Disparate Impact Assessment"
        ],
        "default_metrics": [
            {"name": "Disparate Impact Ratio", "unit": "Ratio", "target": "between 0.90 and 1.10"},
            {"name": "Inter-Coder Thematic Reliability (Cohen's κ)", "unit": "Kappa", "target": ">= 0.86"},
            {"name": "Delphi Panel Consensus Index", "unit": "% Agreement", "target": ">= 80.0%"},
            {"name": "Synthetic Control Pre-Post Gap", "unit": "% Change", "target": ">= 15.0% (p < 0.05)"}
        ],
        "typical_resources": [
            "Historical Legislative & Regulatory Corpus Archive",
            "Qualitative Analysis Software (NVivo / Atlas.ti / Python NLTK)",
            "Synthetic Control & Causal Inference R Package",
            "Expert Stakeholder Advisory Panel (N=25 Legal/Policy Authorities)"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: HUMANITIES & PUBLIC POLICY
- Emphasize multi-jurisdiction comparative frameworks, causal identification using synthetic controls, ethical and disparate impact audits, and qualitative rigor.
- Formulate falsification criteria based on disparate negative impact across protected groups, lack of cross-jurisdiction robustness, or inter-coder disagreement."""
    },

    Discipline.GENERAL: {
        "id": Discipline.GENERAL,
        "name": "Interdisciplinary & General Innovation",
        "tagline": "Holistic discovery synthesis across cross-cutting domains, startup concepts, and interdisciplinary R&D",
        "icon": "Sparkles",
        "badge_color": "violet",
        "validation_framework": "Hypothetico-Deductive Falsification & Baseline Control Comparison",
        "experiment_types": [
            "Controlled Comparative Trial",
            "Proof-of-Concept Prototype",
            "Multi-Variable Sensitivity Benchmark",
            "User Cohort Pilot Evaluation",
            "Falsification Stress Test"
        ],
        "default_metrics": [
            {"name": "Primary Efficacy Metric", "unit": "% Improvement", "target": ">= +25.0%"},
            {"name": "Operational Reliability", "unit": "% Success Rate", "target": ">= 95.0%"},
            {"name": "Cost / Resource Efficiency", "unit": "% Reduction", "target": ">= -20.0%"},
            {"name": "Validation Confidence Score", "unit": "Score (1-10)", "target": ">= 8.5/10"}
        ],
        "typical_resources": [
            "Domain-Specific Reference Datasets / Materials",
            "Quantitative Telemetry & Data Logging Platform",
            "Comparative State-of-the-Art Baseline Controls",
            "Analytical & Statistical Validation Software Suite"
        ],
        "prompt_guidance": """DISCIPLINE GUIDANCE: GENERAL INTERDISCIPLINARY INNOVATION
- Maintain rigorous scientific falsifiability, quantitative target thresholds, baseline control comparisons, and concrete reproducible phase milestones."""
    }
}


def get_discipline_metadata(discipline_id: str) -> dict:
    """Returns the configuration dict for a discipline, defaulting to GENERAL."""
    return DISCIPLINE_CATALOGUE.get(discipline_id, DISCIPLINE_CATALOGUE[Discipline.GENERAL])


def get_discipline_prompt_addon(discipline_id: str) -> str:
    """Returns prompt guidance text to inject into LLM system prompts."""
    return get_discipline_metadata(discipline_id).get("prompt_guidance", "")
