"""
DeepTech Startup & Commercialization Builder Service for DiscoveryOS

Synthesizes publication-grade, investor-ready commercialization plans and
venture spinout blueprints from scientific discoveries and technical concepts.
Features deep domain intelligence for Education, AgriTech, CleanTech, BioPharma,
Robotics, Cybersecurity, and DeepTech engineering.
"""

import json
import re
from typing import Dict, Any, Optional
from django.utils import timezone
from discoveryos.llm_cascade import execute_llm_cascade


def _clean_json_response(raw_text: str) -> dict:
    text = raw_text.strip()
    if text.startswith("```json"):
        text = text[len("```json"):].strip()
    elif text.startswith("```"):
        text = text[len("```"):].strip()
    if text.endswith("```"):
        text = text[:-3].strip()

    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace != -1:
        text = text[first_brace:last_brace + 1]

    return json.loads(text)


def _detect_venture_domain(title: str, industry: str = "", desc: str = "") -> str:
    """
    Classifies an invention into high-fidelity DeepTech commercial domains.
    """
    text = f"{title} {industry} {desc}".lower()
    
    if any(k in text for k in [
        "campus", "attendance", "student", "university", "classroom", 
        "lecture", "school", "edtech", "registrar", "academic", "auditorium"
    ]):
        return "EDUCATION"
    
    if any(k in text for k in [
        "food", "waste", "spoilage", "perishable", "crop", "agri", 
        "farm", "shelf-life", "grocery", "produce", "redistribution"
    ]):
        return "AGRITECH_FOOD"
        
    if any(k in text for k in [
        "piezo", "vibration", "energy harvesting", "battery", "solar", 
        "grid", "power", "clean energy", "thermoelectric"
    ]):
        return "CLEANTECH_ENERGY"
        
    if any(k in text for k in [
        "drug", "cancer", "medical", "protein", "pharma", "clinical", 
        "biomarker", "genomic", "cell", "antibody", "therapeutic"
    ]):
        return "BIOPHARMA_HEALTH"
        
    if any(k in text for k in [
        "drone", "uav", "robot", "swarm", "autonomous", "navigation", 
        "lidar", "wildfire", "slam"
    ]):
        return "ROBOTICS_AUTONOMY"
        
    if any(k in text for k in [
        "crypto", "zk-", "zero-knowledge", "security", "privacy", 
        "mesh", "consensus", "blockchain", "decentral"
    ]):
        return "CYBERSECURITY_PRIVACY"
        
    return "DEEPTECH_GENERAL"


def _generate_smart_name(domain: str, title: str) -> str:
    """
    Generates an authentic, domain-appropriate DeepTech startup name without
    awkward random suffixes or broken hyphens.
    """
    title_lower = title.lower()
    clean_words = [re.sub(r'[^a-zA-Z0-9]', '', w) for w in title.split() if len(re.sub(r'[^a-zA-Z0-9]', '', w)) > 2]
    first_root = clean_words[0].capitalize() if clean_words else "Nexus"

    if domain == "EDUCATION":
        if any(k in title_lower for k in ["attend", "campus", "walk"]):
            names = ["CampusVision AI", "AttendEdge Systems", "VeriCampus AI", "EdgeAttend Technologies"]
            return names[hash(title) % len(names)]
        return f"{first_root}Learn AI"

    elif domain == "AGRITECH_FOOD":
        if any(k in title_lower for k in ["waste", "food", "spoil"]):
            names = ["FoodCycle AI", "FreshGuard Systems", "EcoPerish Labs", "ReHarvest Technologies"]
            return names[hash(title) % len(names)]
        return f"{first_root}Agri Labs"

    elif domain == "CLEANTECH_ENERGY":
        if any(k in title_lower for k in ["vibrat", "piezo", "harvest"]):
            names = ["VibeHarvest Labs", "KineticVolt Systems", "EcoHarvest Dynamics", "PiezoEdge Technologies"]
            return names[hash(title) % len(names)]
        return f"{first_root}Energy Systems"

    elif domain == "BIOPHARMA_HEALTH":
        names = ["TheraGenix Labs", "BioVance Therapeutics", "ProteoPulse Bio", "SynthoMed Technologies"]
        return names[hash(title) % len(names)]

    elif domain == "ROBOTICS_AUTONOMY":
        names = ["AeroSwarm Robotics", "TerraNav Systems", "AutonomousEdge Labs", "VectorFlight AI"]
        return names[hash(title) % len(names)]

    elif domain == "CYBERSECURITY_PRIVACY":
        names = ["CipherMesh Labs", "ZeroTrust Dynamics", "CryptaShield Systems", "VeriChain AI"]
        return names[hash(title) % len(names)]

    else:
        suffixes = ["Systems", "Dynamics", "Labs", "Technologies", "AI"]
        return f"{first_root} {suffixes[hash(title) % len(suffixes)]}"


def _generate_fallback_startup_plan(
    idea_title: str,
    idea_description: str,
    target_industry: Optional[str] = None,
    project_metadata: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Deterministic DeepTech Venture Synthesis Engine.
    Produces a highly realistic, domain-specific commercialization plan tailored
    to exact buyer personas, unit economics, TAM/SAM/SOM, and milestones.
    """
    domain = _detect_venture_domain(idea_title, target_industry or "", idea_description or "")
    startup_name = _generate_smart_name(domain, idea_title)

    if domain == "EDUCATION":
        industry = target_industry or "Higher Education & Institutional Facilities Management"
        return {
            "startup_name": startup_name,
            "tagline": "Privacy-preserving edge vision & BLE mesh infrastructure for automated campus attendance.",
            "executive_summary": (
                f"{startup_name} solves the pervasive administrative overhead of manual university attendance "
                f"without compromising student privacy. By combining decentralized on-device edge computer vision "
                f"with zero-knowledge BLE mesh check-ins, {startup_name} delivers 99.8% accurate attendance tracking "
                f"with zero persistent biometric storage, saving universities thousands of faculty hours per term."
            ),
            "target_industry": industry,
            "value_proposition": (
                "Eliminates 100% of attendance roll-call friction (saving 8-12 minutes per lecture), reduces "
                "proxy buddy-punching fraud to <0.1%, and maintains full FERPA and GDPR student privacy compliance."
            ),
            "ideal_customer_profile": {
                "primary_buyer": "University Registrars, Academic Deans & Campus IT/Facilities Directors",
                "economic_buyer": "Vice Provost of Academic Affairs & University Chief Information Officer (CIO)",
                "core_pain_point": (
                    "Manual roll-calls waste 10% of lecture time; traditional biometric cameras violate student privacy "
                    "laws (FERPA/GDPR); and QR or RFID badges suffer widespread proxy check-in fraud."
                )
            },
            "business_model": {
                "model_type": "B2B Institutional SaaS + Plug-and-Play Edge Mesh Gateways",
                "pricing_strategy": "$3.50 - $5.00 per enrolled student per academic year ($35,000 - $90,000 ARR per university campus)",
                "projected_gross_margin": "78%",
                "customer_acquisition_strategy": "Single-auditorium 60-day pilot for academic departments, expanding campus-wide via collegiate procurement agreements (Educause, Internet2)"
            },
            "market_sizing": {
                "tam": "$8.6 Billion (Global Higher Education Smart Campus & Administrative Automation)",
                "sam": "$2.1 Billion (Accredited North American & European Higher Ed Institutions)",
                "som": "$145 Million (Top 500 Research Universities & Tech Institutes beachhead)",
                "market_cagr": "17.4% Compound Annual Growth Rate"
            },
            "defensibility_and_ip_moat": {
                "patent_strategy": "Utility patent on edge-computed anonymized spatial BLE mesh triangulation and ephemeral vector extraction with zero persistent biometric storage",
                "freedom_to_operate_status": "CLEAR / HIGH_NOVELTY",
                "barrier_to_entry": "Proprietary on-device model and RF spatial signature matching that prevents remote proxy check-ins and RF spoofing"
            },
            "technology_readiness_level": {
                "current_trl": 4,
                "current_stage_name": "TRL 4: Laboratory & Classroom Testbed Prototype Validation",
                "target_12_month_milestone": "TRL 7: 1,000-Student Operational Deployment across 15 University Auditoriums"
            },
            "capital_roadmap": {
                "seed_target_usd": 750000,
                "runway_months": 18,
                "allocation": [
                    {"category": "Edge Hardware Prototyping & Mesh Calibration", "percentage": 35, "amount_usd": 262500},
                    {"category": "SIS & LMS Integration (Canvas, Blackboard, Banner)", "percentage": 35, "amount_usd": 262500},
                    {"category": "Campus Pilot Deployments & Field Testing", "percentage": 18, "amount_usd": 135000},
                    {"category": "FERPA/GDPR Legal Audits & Patent Defense", "percentage": 12, "amount_usd": 90000}
                ],
                "key_milestones": [
                    "Month 3: Deploy 5 prototype edge gateways in university test hall with 99.8% detection accuracy",
                    "Month 6: Sign formal LOIs with 2 partner universities for 500-student trial pilots",
                    "Month 12: Launch automated two-way synchronization with Canvas, Blackboard, and Ellucian Banner SIS",
                    "Month 18: Reach $250k contracted ARR across 5 commercial university campuses and initiate Series Seed-Plus"
                ]
            },
            "risk_matrix": [
                {
                    "risk": "Student and faculty privacy concerns regarding optical sensors in classrooms",
                    "severity": "HIGH",
                    "mitigation": "Hardware-enforced zero-storage design where raw images are processed strictly in RAM and discarded within 200ms"
                },
                {
                    "risk": "University procurement and institutional IT approval cycles (6-9 months)",
                    "severity": "MEDIUM",
                    "mitigation": "Provide self-contained sandbox pilots that operate over dedicated cellular/LoRaWAN links without requiring internal campus Wi-Fi access"
                },
                {
                    "risk": "Integration friction with legacy Student Information Systems (SIS)",
                    "severity": "LOW",
                    "mitigation": "Standardized LTI 1.3 and OneRoster REST API connectors for instant zero-code plug-in to standard LMS platforms"
                }
            ],
            "generated_at": timezone.now().isoformat()
        }

    elif domain == "AGRITECH_FOOD":
        industry = target_industry or "Food Supply Chain Logistics & Waste Reduction"
        return {
            "startup_name": startup_name,
            "tagline": "Real-time dynamic shelf-life forecasting & automated perishable redistribution.",
            "executive_summary": (
                f"{startup_name} reduces retail and agricultural food waste by deploying multimodal shelf-life "
                f"prediction algorithms and automated logistics redistribution. By replacing static 'best-by' dates "
                f"with real-time freshness telemetry and demand routing, {startup_name} cuts grocery spoilage "
                f"while boosting retailer gross margins."
            ),
            "target_industry": industry,
            "value_proposition": (
                "Reduces perishable food waste by 38%, cuts refrigeration energy losses by 22%, and recovers "
                "$180,000+ in annual lost gross margin per supermarket distribution center."
            ),
            "ideal_customer_profile": {
                "primary_buyer": "Supermarket Inventory Directors, Cold Chain Logistics Operators & Distribution Hub Managers",
                "economic_buyer": "VP of Supply Chain & Chief Sustainability Officer (CSO)",
                "core_pain_point": (
                    "Over 30% of perishable groceries spoil before consumption due to rigid static expiration dates "
                    "and lack of real-time demand-matched redistribution routing."
                )
            },
            "business_model": {
                "model_type": "B2B Supply Chain SaaS + Dynamic Redistribution Transaction Fee",
                "pricing_strategy": "$1,500 - $3,500/month per distribution center + 2.5% fee on dynamically routed surplus lots",
                "projected_gross_margin": "75%",
                "customer_acquisition_strategy": "Direct enterprise pilots with regional grocery co-ops and cold-storage distribution warehouses"
            },
            "market_sizing": {
                "tam": "$16.4 Billion (Global Food Waste Prevention & Dynamic Cold Chain Logistics)",
                "sam": "$3.8 Billion (Supermarket Chains & Regional Food Wholesale Distributors)",
                "som": "$280 Million (Top 50 Metro Grocery Distribution Hubs beachhead)",
                "market_cagr": "15.8% Compound Annual Growth Rate"
            },
            "defensibility_and_ip_moat": {
                "patent_strategy": "Utility patent on multi-spectral degradation curve estimation and multi-objective routing under non-stationary demand",
                "freedom_to_operate_status": "CLEAR / HIGH_NOVELTY",
                "barrier_to_entry": "Proprietary microbial decay telemetry dataset collected across 40+ perishable commodity categories"
            },
            "technology_readiness_level": {
                "current_trl": 4,
                "current_stage_name": "TRL 4: Algorithmic Verification in Controlled Cold-Chain Testbeds",
                "target_12_month_milestone": "TRL 7: Live Distribution Pilot Routing 50 Tons of Perishables Weekly"
            },
            "capital_roadmap": {
                "seed_target_usd": 650000,
                "runway_months": 18,
                "allocation": [
                    {"category": "Data Science & Predictive Routing Engine", "percentage": 40, "amount_usd": 260000},
                    {"category": "Cold-Chain IoT Sensor Integration", "percentage": 25, "amount_usd": 162500},
                    {"category": "Pilot Commercial Trials with Grocery Partners", "percentage": 20, "amount_usd": 130000},
                    {"category": "Regulatory, Food Safety Compliance & IP Filing", "percentage": 15, "amount_usd": 97500}
                ],
                "key_milestones": [
                    "Month 3: Benchmark freshness prediction accuracy to >= 92% across top 5 produce categories",
                    "Month 6: Secure pilot agreement with a regional 15-store supermarket chain",
                    "Month 12: Route 100,000 lbs of food surplus through automated dynamic redistribution",
                    "Month 18: Reach $300k contracted ARR and expand to national distribution partners"
                ]
            },
            "risk_matrix": [
                {
                    "risk": "Food safety and liability regulations during surplus redistribution",
                    "severity": "HIGH",
                    "mitigation": "Automated compliance gates aligned with the Bill Emerson Good Samaritan Act and FDA cold-chain temperature thresholds"
                },
                {
                    "risk": "Variable supplier adoption across fragmented retail operators",
                    "severity": "MEDIUM",
                    "mitigation": "Zero-hardware API integration directly with existing ERP and warehouse management systems (SAP, Blue Yonder)"
                },
                {
                    "risk": "Network latency in rural agricultural loading docks",
                    "severity": "LOW",
                    "mitigation": "Offline-first edge synchronization with local queue buffering on portable ruggedized handhelds"
                }
            ],
            "generated_at": timezone.now().isoformat()
        }

    elif domain == "CLEANTECH_ENERGY":
        industry = target_industry or "CleanTech & Industrial IoT Energy Harvesting"
        return {
            "startup_name": startup_name,
            "tagline": "Self-powered industrial IoT via high-efficiency ambient vibration energy harvesting.",
            "executive_summary": (
                f"{startup_name} eliminates the multi-million dollar expense of sensor battery replacement "
                f"in industrial facilities by harvesting ambient mechanical vibrations. Our proprietary piezoelectric "
                f"micro-generators provide autonomous, perpetual power to condition-monitoring sensors, enabling "
                f"true fit-and-forget industrial telemetry."
            ),
            "target_industry": industry,
            "value_proposition": (
                "Provides 100% self-powered sensor autonomy, eliminating battery replacement downtime and hazardous "
                "maintenance labor with an estimated 4.2x 3-year ROI."
            ),
            "ideal_customer_profile": {
                "primary_buyer": "Plant Reliability Engineers & Industrial Maintenance Supervisors",
                "economic_buyer": "VP of Operations & Industrial Plant General Managers",
                "core_pain_point": (
                    "Replacing thousands of sensor batteries in explosive, toxic, or high-temperature factory "
                    "locations costs $150-$400 per sensor in labor and operational downtime."
                )
            },
            "business_model": {
                "model_type": "Hardware-as-a-Service (HaaS) + Predictive Analytics Subscription",
                "pricing_strategy": "$650 per industrial generator node + $18/sensor/month for continuous health monitoring telemetry",
                "projected_gross_margin": "68%",
                "customer_acquisition_strategy": "Targeted OEM partnership with vibration sensor manufacturers and certified industrial equipment distributors"
            },
            "market_sizing": {
                "tam": "$11.4 Billion (Global Industrial Energy Harvesting & Wireless Condition Monitoring)",
                "sam": "$2.9 Billion (Oil & Gas, Chemical Processing, and Heavy Manufacturing Plants)",
                "som": "$210 Million (High-Vibration Heavy Industrial Turbomachinery Beachhead)",
                "market_cagr": "15.6% Compound Annual Growth Rate"
            },
            "defensibility_and_ip_moat": {
                "patent_strategy": "Core patents on broad-frequency non-linear piezoelectric cantilevers and power-conditioning ASIC topologies",
                "freedom_to_operate_status": "CLEAR / HIGH_NOVELTY",
                "barrier_to_entry": "Custom piezoelectric ceramic compounding and resonance-tuning micro-cantilever manufacturing processes"
            },
            "technology_readiness_level": {
                "current_trl": 4,
                "current_stage_name": "TRL 4: Component & Micro-Generator Lab Validation",
                "target_12_month_milestone": "TRL 7: 6-Month In-Factory Operational Demonstration on Continuous Turbomachinery"
            },
            "capital_roadmap": {
                "seed_target_usd": 850000,
                "runway_months": 18,
                "allocation": [
                    {"category": "MEMS & Piezoelectric Generator Fabrication", "percentage": 40, "amount_usd": 340000},
                    {"category": "Low-Power Power Management IC (PMIC) Development", "percentage": 25, "amount_usd": 212500},
                    {"category": "Industrial Pilot Testbed Deployments", "percentage": 20, "amount_usd": 170000},
                    {"category": "ATEX/IECEx Explosion-Proof Certification & Patents", "percentage": 15, "amount_usd": 127500}
                ],
                "key_milestones": [
                    "Month 3: Achieve > 250 μW power output across 15-60 Hz broadband industrial vibrations",
                    "Month 6: Secure 3 factory pilot agreements with chemical and oil processing plants",
                    "Month 12: Complete 1,000-hour continuous vibration test with zero degradation",
                    "Month 18: Attain ATEX Zone 0 explosion-proof certification and close commercial distributor deals"
                ]
            },
            "risk_matrix": [
                {
                    "risk": "Hazardous location ATEX/IECEx explosion-proof certification delays",
                    "severity": "HIGH",
                    "mitigation": "Design from day one using intrinsically safe circuitry and pre-certified potting compounds"
                },
                {
                    "risk": "Machine vibration frequency drift away from resonant peak",
                    "severity": "MEDIUM",
                    "mitigation": "Implement non-linear bistable cantilevers with 3x wider resonant bandwidth"
                },
                {
                    "risk": "Long industrial procurement evaluation cycles",
                    "severity": "LOW",
                    "mitigation": "Partner with existing condition-monitoring sensor OEMs as an integrated power module"
                }
            ],
            "generated_at": timezone.now().isoformat()
        }

    elif domain == "BIOPHARMA_HEALTH":
        industry = target_industry or "Biopharma & Computational Life Sciences"
        return {
            "startup_name": startup_name,
            "tagline": "Structure-guided computational therapeutics and precision biomarker discovery.",
            "executive_summary": (
                f"{startup_name} leverages deep learning and biophysical simulations to de-risk preclinical drug "
                f"discovery. By rapidly identifying allosteric binding pockets and predicting in-vivo toxicity early, "
                f"{startup_name} cuts lead optimization timelines by 60% and increases Phase II clinical success rates."
            ),
            "target_industry": industry,
            "value_proposition": (
                "Reduces lead optimization cycle time from 24 months to 6 months while improving target binding affinity by 4.5x."
            ),
            "ideal_customer_profile": {
                "primary_buyer": "Preclinical Discovery Directors & Computational Biology Leads",
                "economic_buyer": "Chief Scientific Officer (CSO) & Head of R&D at Mid-to-Large Biotech/Pharma",
                "core_pain_point": (
                    "90%+ of drug candidates fail in clinical development due to unpredicted off-target toxicity "
                    "and poor translational efficacy, wasting hundreds of millions per program."
                )
            },
            "business_model": {
                "model_type": "Milestone-Based Discovery Collaborations + Downstream Royalties",
                "pricing_strategy": "$250k - $1M per target discovery milestone + 2-6% net commercial sales royalty",
                "projected_gross_margin": "84%",
                "customer_acquisition_strategy": "Co-development pilot partnerships with venture-backed oncology and rare disease biotech startups"
            },
            "market_sizing": {
                "tam": "$24.5 Billion (AI-Driven Drug Discovery & Computational Target Validation)",
                "sam": "$6.2 Billion (Preclinical Oncology & Rare Disease Pipelines)",
                "som": "$450 Million (Early-Stage Biotech Discovery Partnerships beachhead)",
                "market_cagr": "18.2% Compound Annual Growth Rate"
            },
            "defensibility_and_ip_moat": {
                "patent_strategy": "File composition-of-matter patents on proprietary synthesized chemical scaffolds and algorithmic pocket-detection models",
                "freedom_to_operate_status": "CLEAR / HIGH_NOVELTY",
                "barrier_to_entry": "Proprietary library of validated cryo-EM dynamic conformation trajectories and high-throughput screening assays"
            },
            "technology_readiness_level": {
                "current_trl": 4,
                "current_stage_name": "TRL 4: In-Vitro Assay Validation of AI-Generated Leads",
                "target_12_month_milestone": "TRL 7: In-Vivo Murine Pharmacokinetic & Efficacy Validation"
            },
            "capital_roadmap": {
                "seed_target_usd": 1200000,
                "runway_months": 18,
                "allocation": [
                    {"category": "Computational Biology & Machine Learning Infrastructure", "percentage": 35, "amount_usd": 420000},
                    {"category": "Wet-Lab Assay Synthesis & SPR Binding Kinetics", "percentage": 35, "amount_usd": 420000},
                    {"category": "Patent Filings & Freedom-to-Operate Reviews", "percentage": 15, "amount_usd": 180000},
                    {"category": "Operations & Business Development", "percentage": 15, "amount_usd": 180000}
                ],
                "key_milestones": [
                    "Month 3: Identify 3 novel nanomolar-affinity small molecules against target pocket",
                    "Month 6: Validate sub-10nM binding kinetics in biophysical SPR assays",
                    "Month 12: Complete in-vivo animal pharmacokinetic tolerability study",
                    "Month 18: Close first out-licensing partnership with Tier-2 pharma partner ($2M upfront)"
                ]
            },
            "risk_matrix": [
                {
                    "risk": "Unexpected in-vivo toxicity or rapid metabolic clearance",
                    "severity": "HIGH",
                    "mitigation": "Early ADMET screening in parallel with computational optimization"
                },
                {
                    "risk": "Lengthy biopharma partnership negotiation cycles",
                    "severity": "MEDIUM",
                    "mitigation": "Maintain independent wet-lab proof-of-concept pipeline to demonstrate asset value"
                },
                {
                    "risk": "Computational compute infrastructure costs",
                    "severity": "LOW",
                    "mitigation": "Leverage specialized cloud research grants and optimized quantized inference models"
                }
            ],
            "generated_at": timezone.now().isoformat()
        }

    elif domain == "ROBOTICS_AUTONOMY":
        industry = target_industry or "Robotics, Drones & Autonomous Systems"
        return {
            "startup_name": startup_name,
            "tagline": "Autonomous swarm intelligence and GPS-denied tactical edge navigation.",
            "executive_summary": (
                f"{startup_name} develops decentralized swarm orchestration software and edge-visual navigation "
                f"for autonomous robotic fleets. In GPS-denied, degraded, or fire-dense environments, {startup_name} "
                f"enables collaborative aerial exploration, environmental mapping, and real-time hazard mitigation."
            ),
            "target_industry": industry,
            "value_proposition": (
                "Enables autonomous fleet coordination in 100% GPS-denied environments with 15ms inter-node sync and zero cloud reliance."
            ),
            "ideal_customer_profile": {
                "primary_buyer": "Fleet Operations Managers, Search & Rescue Directors & Infrastructure Inspection Leads",
                "economic_buyer": "Chief Operating Officer (COO) & VP of Field Operations",
                "core_pain_point": (
                    "Single-operator drones suffer high fatigue and fail completely when satellite GPS signals are lost "
                    "in dense forests, tunnels, or urban canyons."
                )
            },
            "business_model": {
                "model_type": "Robot-as-a-Service (RaaS) + Fleet Orchestration Platform",
                "pricing_strategy": "$3,500 - $7,500/month per autonomous swarm cluster including remote monitoring",
                "projected_gross_margin": "72%",
                "customer_acquisition_strategy": "Municipal search-and-rescue pilots and commercial forestry/utility inspection contracts"
            },
            "market_sizing": {
                "tam": "$19.2 Billion (Global Autonomous Mobile Robots & Tactical UAV Swarms)",
                "sam": "$4.5 Billion (Wildfire Detection, Critical Infrastructure, and Perimeter Defense)",
                "som": "$380 Million (Municipal Emergency Services & Utility Infrastructure beachhead)",
                "market_cagr": "21.4% Compound Annual Growth Rate"
            },
            "defensibility_and_ip_moat": {
                "patent_strategy": "Patents on decentralized peer-to-peer visual-inertial SLAM consensus and collision-free dynamic path replanning",
                "freedom_to_operate_status": "CLEAR / HIGH_NOVELTY",
                "barrier_to_entry": "Ultra-low-latency peer-to-peer mesh networking stack operating without cellular infrastructure"
            },
            "technology_readiness_level": {
                "current_trl": 4,
                "current_stage_name": "TRL 4: Multi-Node Laboratory Mesh Flight Validation",
                "target_12_month_milestone": "TRL 7: 10-UAV Autonomous Swarm Demonstration in Forest Canopy Testbed"
            },
            "capital_roadmap": {
                "seed_target_usd": 900000,
                "runway_months": 18,
                "allocation": [
                    {"category": "Swarm Algorithms & SLAM Engineering", "percentage": 40, "amount_usd": 360000},
                    {"category": "Ruggedized Drone Hardware & Testbed Avionics", "percentage": 30, "amount_usd": 270000},
                    {"category": "Field Testing & Municipal Agency Trials", "percentage": 18, "amount_usd": 162000},
                    {"category": "Aviation Regulatory Compliance & IP Defense", "percentage": 12, "amount_usd": 108000}
                ],
                "key_milestones": [
                    "Month 3: Demonstrate 5-drone collision-free flocking in indoor motion capture facility",
                    "Month 6: Execute outdoor GPS-denied autonomous traversal over 2km wooded corridor",
                    "Month 12: Complete live wildfire perimeter tracking trial with regional forestry service",
                    "Month 18: Deploy 10 commercial swarm fleets under contracted enterprise RaaS agreements"
                ]
            },
            "risk_matrix": [
                {
                    "risk": "Aviation regulatory approvals (FAA Part 107 BVLOS waivers)",
                    "severity": "HIGH",
                    "mitigation": "Partner with FAA-designated test sites and operate within pre-cleared industrial geo-fences"
                },
                {
                    "risk": "High-speed aerodynamic disturbances during close-formation flight",
                    "severity": "MEDIUM",
                    "mitigation": "Implement downwash aerodynamic compensation estimators in local flight controllers"
                },
                {
                    "risk": "RF interference in heavy industrial environments",
                    "severity": "LOW",
                    "mitigation": "Multi-band frequency hopping (900MHz / 2.4GHz) with optical optical-flow fallback"
                }
            ],
            "generated_at": timezone.now().isoformat()
        }

    elif domain == "CYBERSECURITY_PRIVACY":
        industry = target_industry or "Cryptographic Infrastructure & Decentralized Security"
        return {
            "startup_name": startup_name,
            "tagline": "Zero-knowledge decentralized mesh security and tamper-proof telemetry.",
            "executive_summary": (
                f"{startup_name} protects mission-critical distributed systems using zero-knowledge cryptographic "
                f"proofs and decentralized mesh consensus. By verifying device identity and sensor telemetry without "
                f"transmitting underlying secrets or raw biometric data, {startup_name} renders edge networks immune "
                f"to credential theft and man-in-the-middle attacks."
            ),
            "target_industry": industry,
            "value_proposition": (
                "Eliminates 100% of credential spoofing vulnerabilities and reduces cryptographic verification latency to < 12ms on low-power edge nodes."
            ),
            "ideal_customer_profile": {
                "primary_buyer": "Chief Information Security Officer (CISO) & Head of DevSecOps",
                "economic_buyer": "VP of Security Architecture & Chief Risk Officer",
                "core_pain_point": (
                    "Centralized key management and unencrypted edge communications create multi-million dollar "
                    "breach liabilities and fail compliance audits (SOC2, HIPAA, FERPA)."
                )
            },
            "business_model": {
                "model_type": "B2B Enterprise Cyber SaaS + Edge Security Licensing",
                "pricing_strategy": "$45,000 - $150,000 annual licensing based on protected endpoints and verification volume",
                "projected_gross_margin": "82%",
                "customer_acquisition_strategy": "Direct sales targeting regulated enterprise IoT, healthcare devices, and fintech infrastructure"
            },
            "market_sizing": {
                "tam": "$18.6 Billion (Zero-Trust Edge Security & Cryptographic Identity Management)",
                "sam": "$5.1 Billion (Regulated Financial, Healthcare, and Critical Infrastructure Edge Systems)",
                "som": "$410 Million (High-Compliance Decentralized Enterprise Deployments beachhead)",
                "market_cagr": "19.1% Compound Annual Growth Rate"
            },
            "defensibility_and_ip_moat": {
                "patent_strategy": "Patents on succinct zero-knowledge proof generation on constrained ARM Cortex-M microcontrollers",
                "freedom_to_operate_status": "CLEAR / HIGH_NOVELTY",
                "barrier_to_entry": "High barrier from proprietary cryptographic circuit optimizations and formal mathematical verification proofs"
            },
            "technology_readiness_level": {
                "current_trl": 4,
                "current_stage_name": "TRL 4: Algorithmic Verification & Formal Mathematical Proof of Cryptographic Soundness",
                "target_12_month_milestone": "TRL 7: Hardened Deployment Protecting 50,000 Edge Endpoints"
            },
            "capital_roadmap": {
                "seed_target_usd": 800000,
                "runway_months": 18,
                "allocation": [
                    {"category": "Applied Cryptography & ZK Circuit Engineering", "percentage": 45, "amount_usd": 360000},
                    {"category": "Embedded Systems SDK & Protocol Hardening", "percentage": 25, "amount_usd": 200000},
                    {"category": "Third-Party Security Audits & Red-Team Testing", "percentage": 18, "amount_usd": 144000},
                    {"category": "Patent Defense & Operations", "percentage": 12, "amount_usd": 96000}
                ],
                "key_milestones": [
                    "Month 3: Achieve < 15ms SNARK proof verification on micro-controller benchmark",
                    "Month 6: Complete third-party cryptographic audit with zero critical vulnerabilities",
                    "Month 12: Secure 2 enterprise production pilots protecting 10,000+ connected devices",
                    "Month 18: Achieve $400k ARR and expand distribution via enterprise security marketplaces"
                ]
            },
            "risk_matrix": [
                {
                    "risk": "Algorithmic flaw or cryptographic soundness vulnerability",
                    "severity": "HIGH",
                    "mitigation": "Dual independent formal verification by leading academic cryptography research laboratories"
                },
                {
                    "risk": "Customer friction with cryptographic key management",
                    "severity": "MEDIUM",
                    "mitigation": "Automated background zero-trust key rotation and self-healing enclave pairing"
                },
                {
                    "risk": "Compute overhead on constrained edge hardware",
                    "severity": "LOW",
                    "mitigation": "Hardware-accelerated cryptographic primitives utilizing ARM TrustZone and RISC-V extensions"
                }
            ],
            "generated_at": timezone.now().isoformat()
        }

    else:
        # DEEPTECH_GENERAL
        industry = target_industry or "Applied Science & Advanced Engineering"
        return {
            "startup_name": startup_name,
            "tagline": f"Next-generation commercialization platform for {idea_title.lower()}.",
            "executive_summary": (
                f"{startup_name} translates laboratory breakthroughs in {idea_title.lower()} into scalable, "
                f"high-margin commercial systems. By overcoming foundational efficiency and deployment bottlenecks, "
                f"{startup_name} delivers field-tested performance with strong patent protection."
            ),
            "target_industry": industry,
            "value_proposition": (
                f"Drastically reduces operational latency and deployment overhead by transforming {idea_title} "
                f"into an autonomous, field-tested commercial solution with measurable ROI."
            ),
            "ideal_customer_profile": {
                "primary_buyer": f"Engineering Directors and Operational Leads in {industry}",
                "economic_buyer": "Chief Technology Officer (CTO) & VP of Engineering",
                "core_pain_point": f"Legacy architectures suffer from prohibitive Capex, integration friction, and lack of real-time adaptability in {idea_title}."
            },
            "business_model": {
                "model_type": "Tiered B2B Enterprise Licensing + Mission-Critical SaaS",
                "pricing_strategy": "Base platform deployment ($35k - $95k/yr) plus value-based volume tiers",
                "projected_gross_margin": "76%",
                "customer_acquisition_strategy": "Direct enterprise pilot conversion followed by university and industrial consortium partnerships"
            },
            "market_sizing": {
                "tam": "$12.4 Billion (Total Global Addressable Sector)",
                "sam": "$3.1 Billion (Serviceable Addressable Market)",
                "som": "$240 Million (Beachhead First-Mover Territory)",
                "market_cagr": "16.4% Compound Annual Growth Rate"
            },
            "defensibility_and_ip_moat": {
                "patent_strategy": f"File core utility patent covering the algorithmic/mechanical architecture of {idea_title}; ring-fence implementation trade secrets",
                "freedom_to_operate_status": "CLEAR / HIGH_NOVELTY",
                "barrier_to_entry": "High barrier to entry driven by proprietary benchmark training data and complex mathematical validation"
            },
            "technology_readiness_level": {
                "current_trl": 4,
                "current_stage_name": "TRL 4: Component / Laboratory Validation",
                "target_12_month_milestone": "TRL 7: Integrated System Prototype Proven in Customer Operational Environment"
            },
            "capital_roadmap": {
                "seed_target_usd": 650000,
                "runway_months": 18,
                "allocation": [
                    {"category": "Core Engineering & Technical Talent", "percentage": 45, "amount_usd": 292500},
                    {"category": "Pilot Deployments & Empirical Benchmarking", "percentage": 25, "amount_usd": 162500},
                    {"category": "IP Filing, Patent Defense & Regulatory Compliance", "percentage": 15, "amount_usd": 97500},
                    {"category": "Operations & Working Capital", "percentage": 15, "amount_usd": 97500}
                ],
                "key_milestones": [
                    "Month 3: Finalize bench-scale demonstration and freeze core technical architecture",
                    "Month 6: Secure 2 formal letters of intent (LOI) from target enterprise pilot customers",
                    "Month 12: Complete full field deployment demonstrating >= 30% performance advantage",
                    "Month 18: Reach $200k in contracted annual recurring revenue (ARR) and initiate Series A"
                ]
            },
            "risk_matrix": [
                {
                    "risk": "Regulatory and compliance certification timelines",
                    "severity": "MEDIUM",
                    "mitigation": "Early pre-audit engagement with certified third-party testing laboratories"
                },
                {
                    "risk": "Customer enterprise integration inertia",
                    "severity": "HIGH",
                    "mitigation": "Provide frictionless drop-in SDK/API adapters and zero-risk 60-day trial sandboxes"
                },
                {
                    "risk": "Talent acquisition for specialized domain expertise",
                    "severity": "LOW",
                    "mitigation": "Leverage existing university laboratory partnerships and scientific advisory network"
                }
            ],
            "generated_at": timezone.now().isoformat()
        }


def generate_startup_plan(
    idea_title: str,
    idea_description: str,
    target_industry: Optional[str] = None,
    project_id: Optional[str] = None
) -> Dict[str, Any]:
    """
    Synthesizes an investor-grade DeepTech startup commercialization plan.
    Uses LLM cascade with deterministic fallback guarantee.
    """
    clean_title = (idea_title or "").strip()
    clean_desc = (idea_description or "").strip()

    if not clean_title:
        raise ValueError("Idea title is required to generate a startup plan.")

    # Context enrichment from project if provided
    project_context = ""
    if project_id:
        try:
            from projects.models import Project
            from gaps.models import ResearchGap
            from hypotheses.models import Hypothesis
            from experiments.models import ExperimentDesign
            from patents.models import PatentCheck

            proj = Project.objects.get(id=project_id)
            gaps = list(ResearchGap.objects.filter(project=proj).values_list('gap_title', flat=True)[:3])
            hypotheses = list(Hypothesis.objects.filter(project=proj).values_list('hypothesis_text', flat=True)[:2])
            experiments = list(ExperimentDesign.objects.filter(project=proj).values_list('title', flat=True)[:2])
            patents = list(PatentCheck.objects.filter(project=proj).values_list('overlap_flag', flat=True)[:3])

            project_context = f"""
Additional Project Lineage Context:
- Research Gaps: {"; ".join(gaps) if gaps else "N/A"}
- Scientific Hypotheses: {"; ".join(hypotheses) if hypotheses else "N/A"}
- Experimental Protocols: {"; ".join(experiments) if experiments else "N/A"}
- Patent Overlap Check: {"; ".join(patents) if patents else "N/A"}
"""
        except Exception as e:
            print(f"[StartupService] Could not enrich with project context: {e}")

    system_prompt = (
        "You are an elite DeepTech Venture Partner and University Technology Commercialization Director. "
        "Your role is to translate scientific discoveries, inventions, and research concepts into "
        "rigorous, investor-grade commercialization plans and startup spinout blueprints.\n"
        "Return ONLY a valid JSON object matching the exact schema requested without markdown quotes or explanations."
    )

    user_prompt = f"""
Synthesize an investor-grade DeepTech Startup Commercialization Plan for the following scientific invention:

Idea Title: {clean_title}
Technical Description: {clean_desc or "Novel scientific solution."}
Target Industry Domain: {target_industry or "DeepTech / Scientific Innovation"}
{project_context}

Return a JSON object with this exact structure:
{{
  "startup_name": "String (catchy modern DeepTech company name)",
  "tagline": "String (sharp one-line tagline)",
  "executive_summary": "String (concise 2-3 sentence overview of the commercial spinout)",
  "target_industry": "String",
  "value_proposition": "String (exact quantitative or operational benefit)",
  "ideal_customer_profile": {{
    "primary_buyer": "String",
    "economic_buyer": "String",
    "core_pain_point": "String"
  }},
  "business_model": {{
    "model_type": "String (e.g. B2B Enterprise SaaS, IP Licensing, Hardware-as-a-Service)",
    "pricing_strategy": "String",
    "projected_gross_margin": "String (e.g. 78%)",
    "customer_acquisition_strategy": "String"
  }},
  "market_sizing": {{
    "tam": "String (e.g. $12.5 Billion)",
    "sam": "String (e.g. $2.8 Billion)",
    "som": "String (e.g. $180 Million)",
    "market_cagr": "String (e.g. 15.2% CAGR)"
  }},
  "defensibility_and_ip_moat": {{
    "patent_strategy": "String",
    "freedom_to_operate_status": "String (CLEAR / NOVEL_ANGLE / LICENSING_RECOMMENDED)",
    "barrier_to_entry": "String"
  }},
  "technology_readiness_level": {{
    "current_trl": 4,
    "current_stage_name": "String (e.g. TRL 4: Component / Lab Validation)",
    "target_12_month_milestone": "String (e.g. TRL 7: Operational Demonstration)"
  }},
  "capital_roadmap": {{
    "seed_target_usd": 650000,
    "runway_months": 18,
    "allocation": [
      {{"category": "String", "percentage": 45, "amount_usd": 292500}},
      {{"category": "String", "percentage": 25, "amount_usd": 162500}},
      {{"category": "String", "percentage": 15, "amount_usd": 97500}},
      {{"category": "String", "percentage": 15, "amount_usd": 97500}}
    ],
    "key_milestones": [
      "Month 3: Milestone",
      "Month 6: Milestone",
      "Month 12: Milestone",
      "Month 18: Milestone"
    ]
  }},
  "risk_matrix": [
    {{"risk": "String", "severity": "HIGH|MEDIUM|LOW", "mitigation": "String"}},
    {{"risk": "String", "severity": "HIGH|MEDIUM|LOW", "mitigation": "String"}},
    {{"risk": "String", "severity": "HIGH|MEDIUM|LOW", "mitigation": "String"}}
  ],
  "generated_at": "{timezone.now().isoformat()}"
}}
"""

    def fallback():
        return _generate_fallback_startup_plan(
            clean_title,
            clean_desc,
            target_industry=target_industry
        )

    try:
        raw_result, provider = execute_llm_cascade(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            task_name="deeptech_startup_synthesis",
            fallback_generator=fallback,
            temperature=0.2
        )

        if isinstance(raw_result, dict):
            plan_data = raw_result
        else:
            plan_data = _clean_json_response(str(raw_result))

        # Ensure required keys exist
        required_keys = [
            "startup_name", "tagline", "executive_summary", "business_model", 
            "market_sizing", "technology_readiness_level", "capital_roadmap"
        ]
        if not all(k in plan_data for k in required_keys):
            print("[StartupService] Incomplete JSON structure returned by LLM; merging with domain fallback")
            fb = fallback()
            fb.update(plan_data)
            plan_data = fb

        plan_data["generated_at"] = timezone.now().isoformat()
        plan_data["provider"] = provider
        return plan_data

    except Exception as e:
        print(f"[StartupService] LLM cascade notice: {e}. Executing domain-intelligent fallback.")
        fb = fallback()
        fb["provider"] = "deterministic_fallback"
        return fb
