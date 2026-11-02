'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Search,
  Compass,
  Lightbulb,
  FlaskConical,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle,
} from 'lucide-react';

interface TourStep {
  title: string;
  subtitle: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  color: string;
  details: string[];
}

const TOUR_STEPS: TourStep[] = [
  {
    title: 'Natural Language Idea Formulation',
    subtitle: 'Stage 1 — Idea Inception',
    description:
      'Begin by describing any novel scientific problem, clinical bottleneck, or engineering challenge in plain natural language.',
    icon: Lightbulb,
    badge: 'STAGE 1',
    color: 'bg-[#F5EBE1] border-[#DFBE9A] text-[#7C3F00]',
    details: [
      'Automatic domain detection (Biomedical, Agricultural AI, Materials, etc.)',
      'Extraction of high-precision search keywords and concepts',
      'Initial feasibility and scoping validation',
    ],
  },
  {
    title: 'Automated Multi-Source Knowledge Ingestion',
    subtitle: 'Stages 2 & 3 — OpenAlex, Semantic Scholar & USPTO',
    description:
      'Autonomous ingestion workers fetch real peer-reviewed scientific papers and patent claims directly related to your research problem.',
    icon: Search,
    badge: 'STAGE 2 & 3',
    color: 'bg-[#EBF3E7] border-[#87A96B]/50 text-[#435934]',
    details: [
      'Multi-index retrieval: OpenAlex, Semantic Scholar, and PatentsView',
      'Project-scoped ChromaDB embeddings for sub-second semantic search',
      'Full metadata indexing (citations, DOIs, publication years, assignees)',
    ],
  },
  {
    title: 'Grounded Research Gap Analysis',
    subtitle: 'Stage 4 — Deep Multi-Paper AI Reasoning',
    description:
      'The Gap Analysis Agent synthesizes the entire collected corpus to uncover methodological bottlenecks, scale discrepancies, and empirical voids.',
    icon: Compass,
    badge: 'STAGE 4',
    color: 'bg-[#FAFEF9] border-[#B3541E]/40 text-[#78330C]',
    details: [
      'Strict grounding: Every gap must cite exact KnowledgeItem IDs from your corpus',
      'Rejection of vague platitudes in favor of concrete physical/chemical mechanisms',
      'Impact scoring (1.0 to 10.0) with suggested hypothesis vectors',
    ],
  },
  {
    title: 'Falsifiable Hypothesis Generation',
    subtitle: 'Stage 5 — Scientific Method Chaining',
    description:
      'Transforms grounded gaps into testable, mathematically precise propositions equipped with explicit refutation boundaries.',
    icon: Sparkles,
    badge: 'STAGE 5',
    color: 'bg-[#F5EBE1] border-[#DFBE9A] text-[#7C3F00]',
    details: [
      'Direct Gap-to-Hypothesis parent-child traceability',
      'Operationalized independent and dependent variables',
      'Explicit quantitative falsification criteria to ensure testability',
    ],
  },
  {
    title: 'Executable Experimental Protocols & Budgets',
    subtitle: 'Stage 6 — Step-by-Step Laboratory Roadmap',
    description:
      'Generates end-to-end, reproducible experimental designs with multi-phase milestones, metric targets vs baselines, and estimated cost/timelines.',
    icon: FlaskConical,
    badge: 'STAGE 6',
    color: 'bg-[#EFF6EB] border-[#C8DEC0] text-[#3C5429]',
    details: [
      'Structured phases with durations and specific deliverables',
      'Tabular quantitative evaluation metrics (Target vs Baseline)',
      'Budget estimation ($ USD) and required instruments / apparatus list',
    ],
  },
  {
    title: 'Patent Intelligence & Executive Dossier Export',
    subtitle: 'Stages 7 & 8 — Prior-Art Novelty & Publication PDF',
    description:
      'Compares your hypotheses against indexed prior-art patents to flag novel angles versus potential overlap, then compiles a publication-grade PDF research dossier.',
    icon: ShieldCheck,
    badge: 'STAGE 7 & 8',
    color: 'bg-[#EBF3E7] border-[#87A96B]/50 text-[#435934]',
    details: [
      'Cosine similarity prior-art checks (NOVEL_ANGLE vs POTENTIAL_OVERLAP)',
      'Instant one-click PDF dossier export with ReportLab typography',
      'Markdown research brief download for immediate grant writing & presentation',
    ],
  },
];

interface TourModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WorkflowTourModal({ isOpen, onClose }: TourModalProps) {
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && currentStep < TOUR_STEPS.length - 1) {
        setCurrentStep((prev) => prev + 1);
      }
      if (e.key === 'ArrowLeft' && currentStep > 0) {
        setCurrentStep((prev) => prev - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentStep, onClose]);

  if (!isOpen) return null;

  const step = TOUR_STEPS[currentStep];
  const StepIcon = step.icon;

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-[#3E2C1C]/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-[#FAF7F2] border border-[#E5DDD0] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5DDD0] bg-[#F0EAE0]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#FAF7F2] border border-[#E5DDD0] flex items-center justify-center text-[#7C3F00]">
              <Sparkles className="w-4 h-4 text-[#87A96B]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#3E2C1C]">
                DiscoveryOS Autonomous Workflow Tour
              </h3>
              <p className="text-xs text-[#705742]">
                Step {currentStep + 1} of {TOUR_STEPS.length}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-[#705742] hover:text-[#3E2C1C] p-1.5 rounded-lg hover:bg-[#E5DDD0] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Top Stage Card */}
          <div className={`p-6 rounded-2xl border ${step.color} space-y-3`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold tracking-wider px-2.5 py-1 rounded-full bg-[#FAF7F2] border border-current">
                {step.badge}
              </span>
              <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-current">
                <StepIcon className="w-6 h-6" />
              </div>
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#3E2C1C]">{step.title}</h2>
              <p className="text-xs font-semibold mt-0.5">{step.subtitle}</p>
            </div>

            <p className="text-sm text-[#5E4632] leading-relaxed">{step.description}</p>
          </div>

          {/* Key Capabilities List */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#705742]">
              Core Capabilities & Highlights:
            </h4>
            <div className="grid gap-2">
              {step.details.map((detail, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F0EAE0] border border-[#E5DDD0] text-xs text-[#3E2C1C]"
                >
                  <CheckCircle className="w-4 h-4 text-[#6B8E4E] flex-shrink-0 mt-0.5" />
                  <span>{detail}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="px-6 py-4 border-t border-[#E5DDD0] bg-[#F0EAE0] flex items-center justify-between">
          {/* Step indicators */}
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentStep(idx)}
                className={`h-2 rounded-full transition-all duration-200 ${
                  idx === currentStep
                    ? 'w-6 bg-[#7C3F00]'
                    : 'w-2 bg-[#D5CABD] hover:bg-[#8A7360]'
                }`}
              />
            ))}
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {currentStep > 0 && (
              <button
                onClick={() => setCurrentStep((prev) => prev - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF7F2] hover:bg-[#E5DDD0] text-[#3E2C1C] font-semibold text-xs border border-[#E5DDD0] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Previous
              </button>
            )}

            {currentStep < TOUR_STEPS.length - 1 ? (
              <button
                onClick={() => setCurrentStep((prev) => prev + 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7C3F00] hover:bg-[#633200] text-[#FAF7F2] font-semibold text-xs shadow-sm transition-all cursor-pointer"
              >
                Next Stage
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6B8E4E] hover:bg-[#5A7A3E] text-[#FAF7F2] font-semibold text-xs shadow-sm transition-all cursor-pointer"
              >
                Start Exploring
                <CheckCircle className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
