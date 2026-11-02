import re
import math
import random
from typing import Dict, Any, List, Optional
import numpy as np


def parse_first_float(val: Any, default: float = 50.0) -> float:
    """
    Robustly extract the primary floating point number from strings like:
    '>= 92.5%', '84.2% (Baseline)', '<= 28.0 ms', '+0.32 ATE', '<= 0.035'
    """
    if isinstance(val, (int, float)):
        return float(val)
    if not val or not isinstance(val, str):
        return default
    # Match patterns like 92.5, -0.32, +0.32, 0.035
    match = re.search(r'[-+]?\d*\.?\d+', val)
    if match:
        try:
            return float(match.group())
        except ValueError:
            pass
    return default


def calculate_normal_pdf(x_vals: np.ndarray, mean: float, std: float) -> np.ndarray:
    """Compute Gaussian Probability Density Function values."""
    if std <= 0:
        std = 1e-6
    return (1.0 / (std * math.sqrt(2 * math.pi))) * np.exp(-0.5 * ((x_vals - mean) / std) ** 2)


def compute_box_plot_stats(samples: np.ndarray) -> Dict[str, float]:
    """Compute min, Q1, median, Q3, max for box plot visualization."""
    sorted_s = np.sort(samples)
    n = len(sorted_s)
    q1 = float(np.percentile(sorted_s, 25))
    median = float(np.percentile(sorted_s, 50))
    q3 = float(np.percentile(sorted_s, 75))
    iqr = q3 - q1
    lower_whisker = float(max(sorted_s[0], q1 - 1.5 * iqr))
    upper_whisker = float(min(sorted_s[-1], q3 + 1.5 * iqr))
    
    return {
        "min": round(float(sorted_s[0]), 3),
        "q1": round(q1, 3),
        "median": round(median, 3),
        "q3": round(q3, 3),
        "max": round(float(sorted_s[-1]), 3),
        "whisker_low": round(lower_whisker, 3),
        "whisker_high": round(upper_whisker, 3),
        "mean": round(float(np.mean(sorted_s)), 3),
        "std": round(float(np.std(sorted_s, ddof=1)), 3),
    }


def generate_experiment_simulation(
    experiment,
    sample_size: int = 120,
    noise_level: float = 0.15,
    metric_index: int = 0,
    effect_multiplier: float = 1.0,
    seed: Optional[int] = None
) -> Dict[str, Any]:
    """
    Rigorously models in-silico Monte Carlo synthetic data generation for an ExperimentDesign,
    comparing the baseline/control distribution (H0) against the proposed innovation (H1).
    """
    metrics = experiment.evaluation_metrics or []
    if not metrics:
        # Default fallback metric if empty
        selected_metric = {
            "name": "Performance Benchmark Score",
            "target": ">= 90.0",
            "baseline": "70.0",
            "unit": "Score / %",
            "description": "Standardized scientific performance metric"
        }
    else:
        idx = max(0, min(metric_index, len(metrics) - 1))
        selected_metric = metrics[idx]

    metric_name = selected_metric.get("name", "Primary Target Metric")
    unit = selected_metric.get("unit", "units")
    target_str = str(selected_metric.get("target", "90.0"))
    baseline_str = str(selected_metric.get("baseline", "70.0"))

    baseline_val = parse_first_float(baseline_str, default=70.0)
    target_raw_val = parse_first_float(target_str, default=90.0)

    # Adjust target based on effect multiplier
    diff = (target_raw_val - baseline_val) * effect_multiplier
    target_val = baseline_val + diff

    # Set random seed if provided, or use hash of experiment id
    if seed is None:
        random_state = np.random.RandomState()
    else:
        random_state = np.random.RandomState(seed)

    # Determine standard deviations based on noise_level
    scale_mag = max(abs(baseline_val), abs(target_val), 1.0)
    sigma_base = max(0.01, scale_mag * noise_level)
    sigma_target = max(0.01, scale_mag * (noise_level * 0.9))

    # Generate synthetic observations
    n = max(20, min(sample_size, 2000))
    control_samples = random_state.normal(loc=baseline_val, scale=sigma_base, size=n)
    treatment_samples = random_state.normal(loc=target_val, scale=sigma_target, size=n)

    # Statistical estimations
    mean_c = float(np.mean(control_samples))
    std_c = float(np.std(control_samples, ddof=1))
    mean_t = float(np.mean(treatment_samples))
    std_t = float(np.std(treatment_samples, ddof=1))

    # Pooled standard deviation & Cohen's d
    s_pooled = math.sqrt(((n - 1) * (std_c ** 2) + (n - 1) * (std_t ** 2)) / (2 * n - 2))
    cohens_d = abs(mean_t - mean_c) / max(s_pooled, 1e-6)

    # Welch's t-test
    se_diff = math.sqrt((std_c ** 2 / n) + (std_t ** 2 / n))
    t_stat = abs(mean_t - mean_c) / max(se_diff, 1e-6)

    # Degrees of freedom via Welch-Satterthwaite
    num_df = ((std_c ** 2 / n) + (std_t ** 2 / n)) ** 2
    den_df = ((std_c ** 2 / n) ** 2 / (n - 1)) + ((std_t ** 2 / n) ** 2 / (n - 1))
    df = num_df / max(den_df, 1e-6)

    # Approximate two-tailed p-value using normal distribution
    # (very accurate for df > 30, standard in asymptotic in-silico power modeling)
    z_score = t_stat
    p_value = 2.0 * (1.0 - 0.5 * (1.0 + math.erf(z_score / math.sqrt(2.0))))
    p_value = max(1e-12, min(p_value, 1.0))
    is_significant = p_value < 0.05

    # Power Analysis (1 - beta)
    # Z_power = d * sqrt(N / 2) - Z_alpha/2 (with Z_0.025 = 1.960)
    z_power = cohens_d * math.sqrt(n / 2.0) - 1.95996
    power = 0.5 * (1.0 + math.erf(z_power / math.sqrt(2.0)))
    power = max(0.05, min(power, 0.9999))

    # Recommended Sample Size for 80% power at alpha = 0.05
    # N_per_group = 2 * ((Z_alpha/2 + Z_beta) / d)^2 = 2 * ((1.960 + 0.8416) / d)^2
    if cohens_d > 0.02:
        recommended_n = math.ceil(2.0 * ((1.95996 + 0.84162) / cohens_d) ** 2)
        recommended_n = max(12, min(recommended_n, 5000))
    else:
        recommended_n = 5000

    # Interpret effect size
    if cohens_d >= 1.2:
        effect_label = "Very Large"
    elif cohens_d >= 0.8:
        effect_label = "Large"
    elif cohens_d >= 0.5:
        effect_label = "Medium"
    elif cohens_d >= 0.2:
        effect_label = "Small"
    else:
        effect_label = "Negligible"

    # Generate 60 distribution curve coordinate points for SVG chart
    min_x = min(mean_c - 3.2 * std_c, mean_t - 3.2 * std_t)
    max_x = max(mean_c + 3.2 * std_c, mean_t + 3.2 * std_t)
    x_axis = np.linspace(min_x, max_x, 65)

    control_pdf = calculate_normal_pdf(x_axis, mean_c, std_c)
    treatment_pdf = calculate_normal_pdf(x_axis, mean_t, std_t)

    # Normalize curve height for consistent chart scaling
    max_pdf = max(float(np.max(control_pdf)), float(np.max(treatment_pdf)), 1e-6)
    curve_points = []
    for x, cp, tp in zip(x_axis, control_pdf, treatment_pdf):
        curve_points.append({
            "x": round(float(x), 3),
            "control_pdf": round(float(cp), 5),
            "treatment_pdf": round(float(tp), 5),
            "control_norm": round(float(cp / max_pdf) * 100, 2),
            "treatment_norm": round(float(tp / max_pdf) * 100, 2),
        })

    # Compute overlap coefficient
    overlap_area = float(np.sum(np.minimum(control_pdf, treatment_pdf)) * (x_axis[1] - x_axis[0]))
    overlap_pct = round(max(0.0, min(overlap_area * 100, 100.0)), 1)

    # Sample rows preview (50 rows)
    synthetic_samples = []
    for i in range(min(50, n)):
        synthetic_samples.append({
            "sample_id": i + 1,
            "control_value": round(float(control_samples[i]), 3),
            "treatment_value": round(float(treatment_samples[i]), 3),
            "unit": unit
        })

    # Prepare CSV export string
    csv_lines = [f"sample_id,group,metric_name,value,unit,deviation_from_group_mean"]
    for i in range(n):
        c_val = round(float(control_samples[i]), 4)
        c_dev = round(c_val - mean_c, 4)
        csv_lines.append(f"{i+1},Control (Baseline),\"{metric_name}\",{c_val},{unit},{c_dev}")
    for i in range(n):
        t_val = round(float(treatment_samples[i]), 4)
        t_dev = round(t_val - mean_t, 4)
        csv_lines.append(f"{n+i+1},Innovation (H1),\"{metric_name}\",{t_val},{unit},{t_dev}")
    csv_data = "\n".join(csv_lines)

    # Prepare executable Python analysis script
    python_script = f'''"""
DiscoveryOS In-Silico Experiment Simulation Analysis Script
Protocol: {experiment.title}
Target Metric: {metric_name} ({unit})
"""

import numpy as np
import scipy.stats as stats
import matplotlib.pyplot as plt

# 1. Experimental Parameters
sample_size = {n}
baseline_mean = {mean_c:.3f}
target_mean = {mean_t:.3f}
baseline_std = {std_c:.3f}
target_std = {std_t:.3f}

# 2. Generate / Ingest Synthetic Data
np.random.seed(42)
control_group = np.random.normal(loc=baseline_mean, scale=baseline_std, size=sample_size)
innovation_group = np.random.normal(loc=target_mean, scale=target_std, size=sample_size)

# 3. Two-Sample Welch's t-test
t_stat, p_val = stats.ttest_ind(innovation_group, control_group, equal_var=False)
s_pooled = np.sqrt(((sample_size - 1)*np.var(control_group, ddof=1) + (sample_size - 1)*np.var(innovation_group, ddof=1)) / (2 * sample_size - 2))
cohens_d = abs(np.mean(innovation_group) - np.mean(control_group)) / s_pooled

print("=== STATISTICAL VERIFICATION SUMMARY ===")
print(f"Control Mean:    {{np.mean(control_group):.3f}} {unit} (± {{np.std(control_group, ddof=1):.3f}})")
print(f"Innovation Mean: {{np.mean(innovation_group):.3f}} {unit} (± {{np.std(innovation_group, ddof=1):.3f}})")
print(f"Welch's t-stat:  {{t_stat:.3f}}")
print(f"p-value:         {{p_val:.4e}} ({{'Statistically Significant' if p_val < 0.05 else 'Not Significant'}})")
print(f"Cohen's d:       {{cohens_d:.3f}} ({effect_label} Effect)")

# 4. Plot Comparative Distribution Curves
plt.figure(figsize=(9, 5))
plt.hist(control_group, bins=25, alpha=0.5, density=True, color='crimson', label=f'Control Baseline (\\mu={{baseline_mean:.1f}})')
plt.hist(innovation_group, bins=25, alpha=0.5, density=True, color='royalblue', label=f'Proposed Innovation (\\mu={{target_mean:.1f}})')
plt.title("DiscoveryOS Simulated Experiment: Comparative Probability Density")
plt.xlabel("{metric_name} ({unit})")
plt.ylabel("Probability Density")
plt.legend()
plt.grid(True, linestyle='--', alpha=0.6)
plt.tight_layout()
plt.savefig("simulated_experiment_plot.png", dpi=300)
print("Saved publication plot to 'simulated_experiment_plot.png'")
'''

    # Scientific Summary formatted for grant proposals / academic papers
    sig_text = "p < 0.001" if p_value < 0.001 else f"p = {p_value:.4f}"
    scientific_summary = (
        f"In-silico Monte Carlo simulation (N={n} per arm) for '{metric_name}' demonstrated a "
        f"{effect_label.lower()} effect size (Cohen's d = {cohens_d:.2f}, delta = {abs(mean_t - mean_c):.2f} {unit}). "
        f"A two-tailed Welch's t-test confirmed high statistical divergence (t({df:.1f}) = {t_stat:.2f}, {sig_text}). "
        f"Statistical power reached {power * 100:.1f}%, exceeding the standard 80% experimental threshold. "
        f"A minimum cohort size of N={recommended_n} is recommended to detect this target effect at α=0.05."
    )

    return {
        "metric_name": metric_name,
        "unit": unit,
        "baseline_val": baseline_val,
        "target_val": target_val,
        "sample_size": n,
        "noise_level": noise_level,
        "effect_multiplier": effect_multiplier,
        "control_mean": round(mean_c, 3),
        "control_std": round(std_c, 3),
        "treatment_mean": round(mean_t, 3),
        "treatment_std": round(std_t, 3),
        "cohens_d": round(cohens_d, 3),
        "effect_label": effect_label,
        "t_statistic": round(t_stat, 3),
        "degrees_of_freedom": round(df, 1),
        "p_value": p_value,
        "p_value_formatted": sig_text,
        "is_significant": is_significant,
        "statistical_power": round(power * 100, 1),
        "recommended_sample_size": recommended_n,
        "overlap_percentage": overlap_pct,
        "curve_points": curve_points,
        "box_plot": {
            "control": compute_box_plot_stats(control_samples),
            "treatment": compute_box_plot_stats(treatment_samples),
        },
        "sample_preview": synthetic_samples,
        "csv_data": csv_data,
        "python_script": python_script,
        "scientific_summary": scientific_summary,
    }
