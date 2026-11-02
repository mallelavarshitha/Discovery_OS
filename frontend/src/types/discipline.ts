export type DisciplineId =
  | "COMPUTER_SCIENCE"
  | "NATURAL_SCIENCES"
  | "SOCIAL_SCIENCES"
  | "BIOMEDICAL"
  | "BUSINESS_ECONOMICS"
  | "ENGINEERING"
  | "ENVIRONMENTAL_AGRI"
  | "HUMANITIES_POLICY"
  | "GENERAL";

export interface DisciplineMetric {
  name: string;
  unit: string;
  target: string;
  baseline?: string;
  description?: string;
}

export interface DisciplineInfo {
  id: DisciplineId;
  name: string;
  tagline: string;
  icon: string;
  badge_color: string;
  validation_framework: string;
  experiment_types: string[];
  default_metrics: DisciplineMetric[];
  typical_resources: string[];
  sample_template?: {
    title: string;
    description: string;
  };
}

export const DISCIPLINE_PRESETS: Record<DisciplineId, DisciplineInfo> = {
  COMPUTER_SCIENCE: {
    id: "COMPUTER_SCIENCE",
    name: "Computer Science & AI",
    tagline: "Algorithmic benchmarking, ablation studies, runtime profiling, and ML architectures",
    icon: "Cpu",
    badge_color: "blue",
    validation_framework: "Empirical Benchmarking & Statistical Cross-Validation",
    experiment_types: [
      "Algorithmic Benchmark",
      "Ablation Study",
      "Latency & Memory Profiling",
      "Adversarial Robustness Test",
      "Generalization Evaluation"
    ],
    default_metrics: [
      { name: "Accuracy / Macro F1", unit: "% / Score", target: ">= 92.5%" },
      { name: "Inference Latency", unit: "ms / batch", target: "<= 28.0 ms" },
      { name: "Peak VRAM Consumption", unit: "MB", target: "<= 1800 MB" }
    ],
    typical_resources: [
      "PyTorch / HuggingFace Transformers",
      "NVIDIA RTX / Cloud GPU Instance",
      "Holdout Evaluation Benchmark",
      "Weights & Biases Telemetry"
    ],
    sample_template: {
      title: "Self-Reflective Contrastive Decoding for Reducing LLM Hallucinations in Technical Reasoning",
      description: "Investigate whether steering autoregressive attention logits against an anti-factual negative prior improves factual token accuracy on mathematical and algorithmic benchmarks without inflating forward-pass latency."
    }
  },

  SOCIAL_SCIENCES: {
    id: "SOCIAL_SCIENCES",
    name: "Social Sciences & Psychology",
    tagline: "Randomized controlled trials (RCT), longitudinal surveys, and behavioral interventions",
    icon: "Users",
    badge_color: "emerald",
    validation_framework: "Pre-Registered RCT & Multi-Variable Econometric Regression",
    experiment_types: [
      "Randomized Controlled Trial (RCT)",
      "Longitudinal Survey Cohort",
      "Behavioral A/B Intervention",
      "Difference-in-Differences (DiD) Study",
      "Qualitative Thematic Analysis"
    ],
    default_metrics: [
      { name: "Average Treatment Effect (ATE)", unit: "Standard Deviations", target: ">= +0.32 SD" },
      { name: "Statistical Significance", unit: "p-value", target: "p < 0.01" },
      { name: "Survey Reliability (Cronbach's α)", unit: "Alpha", target: ">= 0.82" }
    ],
    typical_resources: [
      "Stratified Participant Cohort (N=1,200)",
      "Qualtrics Research Survey Instrument",
      "R / Python statsmodels Econometric Suite",
      "Open Science Framework (OSF) Pre-Registration"
    ],
    sample_template: {
      title: "Asynchronous Work Nudges and Team Innovation Cohesion: A Pre-Registered Multi-Organization Field Trial",
      description: "Examine whether automated asynchronous status check-in prompts reduce subjective employee meeting fatigue and increase novel cross-functional collaboration ideation across 12 multinational technology firms."
    }
  },

  BUSINESS_ECONOMICS: {
    id: "BUSINESS_ECONOMICS",
    name: "Business & Economics",
    tagline: "Market pilot validation, customer willingness-to-pay, pricing elasticity, and unit economics",
    icon: "TrendingUp",
    badge_color: "amber",
    validation_framework: "Empirical Market Testing & Causal Econometric Identification",
    experiment_types: [
      "Controlled Market Pilot Launch",
      "Willingness-to-Pay (WTP) Conjoint Test",
      "Price Elasticity A/B Experiment",
      "Customer Acquisition Cost Optimization",
      "LTV/CAC Sensitivity Simulation"
    ],
    default_metrics: [
      { name: "Conversion Rate Lift", unit: "% Lift", target: ">= +24.0%" },
      { name: "LTV to CAC Ratio", unit: "Ratio", target: ">= 3.2x" },
      { name: "Price Elasticity Coefficient (ε)", unit: "Elasticity", target: "between -0.8 and -1.2" }
    ],
    typical_resources: [
      "Digital Marketing & Conversion Sandbox",
      "Stata / Python Pandas Econometric Suite",
      "Enterprise Decision Maker Panel (N=40)",
      "Stripe Telemetry & Attribution Analytics"
    ],
    sample_template: {
      title: "Dynamic Carbon-Offset Micro-Pricing at Checkout: A Causal Behavioral Market Pilot",
      description: "Test whether transparent real-time carbon footprint micro-tipping options during online retail checkout increase customer retention and purchase completion among Gen-Z and millennial cohorts without cannibalizing basket size."
    }
  },

  BIOMEDICAL: {
    id: "BIOMEDICAL",
    name: "Biomedical & Healthcare",
    tagline: "Translational assays, drug target binding affinity, biomarkers, and clinical endpoints",
    icon: "HeartPulse",
    badge_color: "rose",
    validation_framework: "In-Vitro / In-Vivo Validation & Translational Clinical Endpoints",
    experiment_types: [
      "Binding Affinity Assay (Kd / IC50)",
      "Cell Viability & Cytotoxicity Screen",
      "Observational Patient Cohort Analysis",
      "Pharmacokinetic / Pharmacodynamic Profile",
      "Biomarker qPCR / Western Blot Assay"
    ],
    default_metrics: [
      { name: "Half-Maximal Inhibitory Concentration (IC50)", unit: "nM", target: "<= 45 nM" },
      { name: "Selectivity Index", unit: "Fold Ratio", target: ">= 12x" },
      { name: "Hazard Ratio (HR)", unit: "Ratio (95% CI)", target: "<= 0.65 (p < 0.005)" }
    ],
    typical_resources: [
      "Validated Human Cell Line Repository",
      "Automated Microplate Reader / Flow Cytometer",
      "BioPython & GraphPad Prism Suite",
      "Clinical Genomic Repository (ClinVar / TCGA)"
    ],
    sample_template: {
      title: "Allosteric Inhibition of KRAS G12D via Cyclic Peptide Conjugates to Overcome Acquired Resistance",
      description: "Synthesize and test a library of constrained cyclic peptides targeting the switch-II pocket of KRAS G12D in pancreatic adenocarcinoma cell lines to assess IC50 binding affinity, off-target cytotoxicity, and suppression of downstream ERK phosphorylation."
    }
  },

  NATURAL_SCIENCES: {
    id: "NATURAL_SCIENCES",
    name: "Natural & Physical Sciences",
    tagline: "Controlled physical/chemical mechanisms, thermodynamics, and laboratory assay calibration",
    icon: "Atom",
    badge_color: "purple",
    validation_framework: "Controlled Laboratory Experimentation & First-Principles Physics",
    experiment_types: [
      "Controlled Physical Assay",
      "Spectroscopic Analysis",
      "Thermodynamic Degradation Run",
      "Sensor Precision Calibration",
      "Microscopic Particle Characterization"
    ],
    default_metrics: [
      { name: "Conversion Efficiency / Yield", unit: "%", target: ">= 34.0%" },
      { name: "Sensor Precision Drift", unit: "% Relative Error", target: "<= 2.5%" },
      { name: "Thermal Stability", unit: "Hours", target: ">= 500 hrs" }
    ],
    typical_resources: [
      "Calibrated Sensor Probes & DAQ Unit",
      "Thermal Cycling Environmental Incubator",
      "Spectrophotometer / Analytical Balance",
      "Python SciPy Signal Processing Suite"
    ],
    sample_template: {
      title: "Halide Phase Segregation Suppression in Perovskite Photovoltaics via 2D/3D Heterojunction Passivation",
      description: "Investigate whether depositing a fluorinated hydrophobic alkylammonium 2D capping layer on wide-bandgap mixed-halide perovskite films suppresses light-induced iodide segregation and maintains photoluminescence quantum yield over 1,000 continuous hours."
    }
  },

  ENGINEERING: {
    id: "ENGINEERING",
    name: "Engineering & Robotics",
    tagline: "Hardware prototypes, stress tolerance benchmarks, CAD simulation, and mechanical efficiency",
    icon: "Wrench",
    badge_color: "orange",
    validation_framework: "Physical Prototype Stress Testing & Finite Element Analysis (FEA)",
    experiment_types: [
      "Physical Prototype Load Test",
      "Electromechanical Efficiency Benchmark",
      "Finite Element Simulation (FEA)",
      "Thermal & Environmental Stress Cycle",
      "Control Loop Latency Test"
    ],
    default_metrics: [
      { name: "Failure Safety Factor", unit: "Multiplier", target: ">= 2.2x Nominal" },
      { name: "Energy Conversion Efficiency", unit: "%", target: ">= 88.5%" },
      { name: "Mean Time Between Failures (MTBF)", unit: "Hours", target: ">= 3,500 hrs" }
    ],
    typical_resources: [
      "CAD & FEA Simulation Software (SolidWorks / Ansys)",
      "Precision CNC Machining & 3D Prototyping",
      "Multi-Channel Strain Gauge & DAQ Unit",
      "Microcontroller Test Bench (STM32 / ESP32)"
    ],
    sample_template: {
      title: "Bio-Inspired Compliant Gripper for Fragile Agricultural Harvesting via Embedded Pneumatic Metamaterials",
      description: "Design, 3D-print, and benchmark a soft robotic end-effector with embedded pneumatic micro-channels to grasp irregular soft fruits (tomatoes, berries) without bruising, maintaining a minimum cycle rate of 1.2 grasps/second."
    }
  },

  ENVIRONMENTAL_AGRI: {
    id: "ENVIRONMENTAL_AGRI",
    name: "Environmental & Agriculture",
    tagline: "Geospatial satellite remote sensing, multi-plot agronomic field trials, and carbon flux",
    icon: "Sprout",
    badge_color: "teal",
    validation_framework: "Multi-Site Longitudinal Field Trials & Satellite Ground-Truthing",
    experiment_types: [
      "Randomized Complete Block Field Trial",
      "Satellite Remote Sensing Ground-Truthing",
      "Soil Organic Carbon & Nutrient Flux Monitoring",
      "Microclimate Telemetry Array Benchmark",
      "Lifecycle Carbon Footprint Assessment"
    ],
    default_metrics: [
      { name: "Crop Yield / Biomass Gain", unit: "% Increase", target: ">= +18.5%" },
      { name: "Satellite Correlation (R2)", unit: "Pearson R2", target: ">= 0.85" },
      { name: "Water Use Reduction", unit: "% Conserved", target: ">= -25.0%" }
    ],
    typical_resources: [
      "Sentinel-2 / Landsat Multispectral Remote Sensing API",
      "In-Situ Soil Moisture & Climate Telemetry Array",
      "GIS & Spatial Data Stack (QGIS, GeoPandas)",
      "Soil Core Extraction & Analytical Testing Lab"
    ],
    sample_template: {
      title: "Physics-Informed Downscaling of Satellite Soil Moisture for Hyper-Localized Precision Irrigation",
      description: "Combine 9km satellite reanalysis data with in-situ capacitive sensor networks and 1D Richards' equation PINNs to provide 100m root-zone moisture forecasts, reducing smallholder irrigation water consumption by >= 25%."
    }
  },

  HUMANITIES_POLICY: {
    id: "HUMANITIES_POLICY",
    name: "Humanities & Public Policy",
    tagline: "Qualitative comparative analysis, legislative text corpus NLP, and policy pilot impact",
    icon: "BookMarked",
    badge_color: "indigo",
    validation_framework: "Synthetic Control Method & Systematic Qualitative Comparative Analysis (QCA)",
    experiment_types: [
      "Cross-Jurisdictional Policy Comparative Analysis",
      "Synthetic Control Impact Evaluation",
      "Legislative Corpus NLP Topic Modeling",
      "Stakeholder Delphi Consensus Panel",
      "Equity & Disparate Impact Assessment"
    ],
    default_metrics: [
      { name: "Disparate Impact Ratio", unit: "Ratio", target: "between 0.90 and 1.10" },
      { name: "Inter-Coder Thematic Reliability (κ)", unit: "Kappa", target: ">= 0.86" },
      { name: "Delphi Panel Consensus Index", unit: "% Agreement", target: ">= 80.0%" }
    ],
    typical_resources: [
      "Historical Legislative & Regulatory Corpus Archive",
      "Qualitative Coding Suite (NVivo / Atlas.ti)",
      "Synthetic Control Causal Inference R Package",
      "Expert Stakeholder Advisory Panel (N=25)"
    ],
    sample_template: {
      title: "Algorithmic Transparency Mandates in Municipal Public Services: A Synthetic Control Evaluation",
      description: "Evaluate the social equity, citizen trust, and operational efficiency outcomes across 8 municipalities following the adoption of mandatory public algorithm registers using synthetic control and natural language processing of public hearing transcripts."
    }
  },

  GENERAL: {
    id: "GENERAL",
    name: "Interdisciplinary & General Innovation",
    tagline: "Holistic discovery synthesis across cross-cutting domains, startups, and interdisciplinary R&D",
    icon: "Sparkles",
    badge_color: "violet",
    validation_framework: "Hypothetico-Deductive Falsification & Baseline Control Comparison",
    experiment_types: [
      "Controlled Comparative Trial",
      "Proof-of-Concept Prototype",
      "Multi-Variable Sensitivity Benchmark",
      "User Cohort Pilot Evaluation",
      "Falsification Stress Test"
    ],
    default_metrics: [
      { name: "Primary Efficacy Metric", unit: "% Improvement", target: ">= +25.0%" },
      { name: "Operational Reliability", unit: "% Success Rate", target: ">= 95.0%" },
      { name: "Cost / Resource Efficiency", unit: "% Reduction", target: ">= -20.0%" }
    ],
    typical_resources: [
      "Domain Reference Datasets / Physical Materials",
      "Quantitative Telemetry & Data Logging Platform",
      "State-of-the-Art Baseline Controls",
      "Statistical Validation Software Suite"
    ],
    sample_template: {
      title: "Interdisciplinary Decentralized Coordination for Crisis Logistics Optimization",
      description: "Synthesize behavioral game theory, distributed consensus protocols, and geospatial clustering to design an open-source decentralized emergency logistics dispatch system for disaster response zones."
    }
  }
};
