/**
 * Utility helpers for scientific research paper analysis and metadata extraction.
 */

export function getDynamicPaperAdvantages(paper: {
  title: string;
  abstract?: string;
  advantages?: string[];
  metadata?: Record<string, any>;
}): string[] {
  if (paper.advantages && Array.isArray(paper.advantages) && paper.advantages.length > 0) {
    return paper.advantages;
  }
  if (paper.metadata?.advantages && Array.isArray(paper.metadata.advantages) && paper.metadata.advantages.length > 0) {
    return paper.metadata.advantages;
  }

  const title = (paper.title || "Research Investigation").trim();
  const cleanTitle = title.replace(/[^\w\s-]/g, " ").trim();
  const words = cleanTitle.split(/\s+/).filter((w) => w.length > 2);
  const coreConcept = words.slice(0, 4).join(" ") || title;
  const domainConcept = words.slice(2, 5).join(" ") || words.slice(0, 3).join(" ") || "domain";

  return [
    `Methodological Architecture: Formulates specialized ${coreConcept} tailored for scientific domain validation.`,
    `Empirical Efficacy: Validates performance gains and optimization capacity across ${domainConcept} benchmarks.`,
    `Practical Translation: Delivers actionable scientific baselines for scalable downstream implementation.`,
  ];
}

export function getDynamicPaperDisadvantages(paper: {
  title: string;
  abstract?: string;
  disadvantages?: string[];
  metadata?: Record<string, any>;
}): string[] {
  if (paper.disadvantages && Array.isArray(paper.disadvantages) && paper.disadvantages.length > 0) {
    return paper.disadvantages;
  }
  if (paper.metadata?.disadvantages && Array.isArray(paper.metadata.disadvantages) && paper.metadata.disadvantages.length > 0) {
    return paper.metadata.disadvantages;
  }

  const title = (paper.title || "Research Investigation").trim();
  const cleanTitle = title.replace(/[^\w\s-]/g, " ").trim();
  const words = cleanTitle.split(/\s+/).filter((w) => w.length > 2);
  const coreConcept = words.slice(0, 4).join(" ") || title;
  const domainConcept = words.slice(2, 5).join(" ") || words.slice(0, 3).join(" ") || "domain";

  return [
    `Model & Input Sensitivity: ${coreConcept} relies on feature stationarity; performance may fluctuate under noisy distribution shifts.`,
    `Evaluation Boundary: Findings are grounded in specific ${domainConcept} benchmark settings; cross-domain generalization requires multi-cohort validation.`,
    `Operational Overhead: Real-world integration of ${coreConcept} incurs telemetry coordination complexity and recurring recalibration cycles.`,
  ];
}
