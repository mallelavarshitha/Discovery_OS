export interface IdealCustomerProfile {
  primary_buyer: string;
  economic_buyer: string;
  core_pain_point: string;
}

export interface BusinessModel {
  model_type: string;
  pricing_strategy: string;
  projected_gross_margin: string;
  customer_acquisition_strategy: string;
}

export interface MarketSizing {
  tam: string;
  sam: string;
  som: string;
  market_cagr: string;
}

export interface DefensibilityAndMoat {
  patent_strategy: string;
  freedom_to_operate_status: string;
  barrier_to_entry: string;
}

export interface TechnologyReadinessLevel {
  current_trl: number;
  current_stage_name: string;
  target_12_month_milestone: string;
}

export interface CapitalAllocationItem {
  category: string;
  percentage: number;
  amount_usd: number;
}

export interface CapitalRoadmap {
  seed_target_usd: number;
  runway_months: number;
  allocation: CapitalAllocationItem[];
  key_milestones: string[];
}

export interface RiskItem {
  risk: string;
  severity: "HIGH" | "MEDIUM" | "LOW";
  mitigation: string;
}

export interface StartupPlanData {
  id?: string;
  startup_name: string;
  tagline: string;
  executive_summary: string;
  target_industry: string;
  value_proposition: string;
  ideal_customer_profile: IdealCustomerProfile;
  business_model: BusinessModel;
  market_sizing: MarketSizing;
  defensibility_and_ip_moat: DefensibilityAndMoat;
  technology_readiness_level: TechnologyReadinessLevel;
  capital_roadmap: CapitalRoadmap;
  risk_matrix: RiskItem[];
  generated_at: string;
  provider?: string;
}

export interface SavedStartupPlan {
  id: string;
  owner: number;
  owner_username: string;
  project?: string | null;
  idea_title: string;
  idea_description: string;
  startup_name: string;
  tagline: string;
  target_industry: string;
  plan_data: StartupPlanData;
  created_at: string;
  updated_at: string;
}
