export interface BoxPlotStats {
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  whisker_low: number;
  whisker_high: number;
  mean: number;
  std: number;
}

export interface CurvePoint {
  x: number;
  control_pdf: number;
  treatment_pdf: number;
  control_norm: number;
  treatment_norm: number;
}

export interface SyntheticSampleRow {
  sample_id: number;
  control_value: number;
  treatment_value: number;
  unit: string;
}

export interface SimulationResult {
  metric_name: string;
  unit: string;
  baseline_val: number;
  target_val: number;
  sample_size: number;
  noise_level: number;
  effect_multiplier: number;
  control_mean: number;
  control_std: number;
  treatment_mean: number;
  treatment_std: number;
  cohens_d: number;
  effect_label: string;
  t_statistic: number;
  degrees_of_freedom: number;
  p_value: number;
  p_value_formatted: string;
  is_significant: boolean;
  statistical_power: number;
  recommended_sample_size: number;
  overlap_percentage: number;
  curve_points: CurvePoint[];
  box_plot: {
    control: BoxPlotStats;
    treatment: BoxPlotStats;
  };
  sample_preview: SyntheticSampleRow[];
  csv_data: string;
  python_script: string;
  scientific_summary: string;
}
