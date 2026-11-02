"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Star,
  Sparkles,
  MessageSquare,
  ThumbsUp,
  Award,
  CheckCircle2,
  Edit3,
  Send,
  X,
  BookOpen,
  GitPullRequestDraft,
  FlaskConical,
  TestTube2,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/common/Toast";

export interface ProjectFeedbackData {
  id?: string;
  project?: string;
  project_title?: string;
  username?: string;
  overall_rating: number;
  literature_relevance_rating: number;
  gap_discovery_rating: number;
  hypothesis_quality_rating: number;
  experiment_feasibility_rating: number;
  patent_novelty_rating: number;
  would_recommend: number;
  tags: string[];
  feedback_text: string;
  created_at?: string;
  updated_at?: string;
}

interface WorkflowFeedbackSectionProps {
  projectId: string;
  projectTitle: string;
  isModal?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  onFeedbackSaved?: () => void;
}

const AVAILABLE_TAGS = [
  "🎯 High Novelty",
  "📑 Accurate Citations",
  "🔬 Lab-Ready Protocols",
  "⚡ Rapid Synthesis",
  "💡 Strong Hypotheses",
  "🛡️ Clear Prior-Art Defense",
  "📈 High Commercial Value",
  "🤖 Human-in-the-Loop Friendly",
  "🛠️ Custom Protocol Needed",
];

const RATING_DESCRIPTIONS: Record<number, string> = {
  1: "Poor / Inaccurate",
  2: "Needs Improvement",
  3: "Good / Satisfactory",
  4: "Very Good / Actionable",
  5: "Exceptional / Publication-Grade",
};

export function WorkflowFeedbackSection({
  projectId,
  projectTitle,
  isModal = false,
  isOpen = true,
  onClose,
  onFeedbackSaved,
}: WorkflowFeedbackSectionProps) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [hasExistingFeedback, setHasExistingFeedback] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showDimensionBreakdown, setShowDimensionBreakdown] = useState(false);

  // Form State
  const [overallRating, setOverallRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [litRating, setLitRating] = useState(5);
  const [gapRating, setGapRating] = useState(5);
  const [hypoRating, setHypoRating] = useState(5);
  const [expRating, setExpRating] = useState(5);
  const [patentRating, setPatentRating] = useState(5);
  const [npsScore, setNpsScore] = useState(10);
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "🎯 High Novelty",
    "📑 Accurate Citations",
  ]);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittedFeedback, setSubmittedFeedback] = useState<ProjectFeedbackData | null>(null);

  const fetchFeedback = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await fetchApi<{
        has_feedback: boolean;
        feedback: ProjectFeedbackData | null;
        total_feedbacks: number;
        average_rating: number;
      }>(`/api/projects/${projectId}/feedback/`);

      if (res.has_feedback && res.feedback) {
        setHasExistingFeedback(true);
        setSubmittedFeedback(res.feedback);
        setOverallRating(res.feedback.overall_rating);
        setLitRating(res.feedback.literature_relevance_rating);
        setGapRating(res.feedback.gap_discovery_rating);
        setHypoRating(res.feedback.hypothesis_quality_rating);
        setExpRating(res.feedback.experiment_feasibility_rating);
        setPatentRating(res.feedback.patent_novelty_rating);
        setNpsScore(res.feedback.would_recommend);
        setSelectedTags(res.feedback.tags || []);
        setFeedbackText(res.feedback.feedback_text || "");
        setIsEditing(false);
      } else {
        setHasExistingFeedback(false);
        setIsEditing(true);
      }
    } catch (err) {
      console.error("Failed to load feedback", err);
      setIsEditing(true);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!projectId) return;

    setSubmitting(true);
    try {
      const payload: ProjectFeedbackData = {
        overall_rating: overallRating,
        literature_relevance_rating: litRating,
        gap_discovery_rating: gapRating,
        hypothesis_quality_rating: hypoRating,
        experiment_feasibility_rating: expRating,
        patent_novelty_rating: patentRating,
        would_recommend: npsScore,
        tags: selectedTags,
        feedback_text: feedbackText.trim(),
      };

      const res = await fetchApi<{
        message: string;
        feedback: ProjectFeedbackData;
      }>(`/api/projects/${projectId}/feedback/`, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setSubmittedFeedback(res.feedback);
      setHasExistingFeedback(true);
      setIsEditing(false);
      toast.success(
        "Feedback Recorded",
        "Thank you! Your feedback helps continuously calibrate Discovery OS scientific models."
      );

      if (onFeedbackSaved) {
        onFeedbackSaved();
      }

      if (isModal && onClose) {
        setTimeout(() => onClose(), 800);
      }
    } catch (err: any) {
      toast.error("Submission Failed", err?.detail || "Could not save workflow feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen && isModal) return null;

  const content = (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E5DDD0]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#7C3F00]/10 border border-[#7C3F00]/20 text-[#7C3F00] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5 text-[#7C3F00]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-[#3E2C1C] tracking-tight">
                Workflow Lifecycle Feedback
              </h3>
              <Badge variant="primary" size="sm" className="font-mono text-[10px]">
                Stage 7 Complete
              </Badge>
            </div>
            <p className="text-xs text-[#705742]">
              Help us evaluate and fine-tune Discovery OS autonomous synthesis for &ldquo;{projectTitle}&rdquo;.
            </p>
          </div>
        </div>

        {isModal && onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-[#E5DDD0] text-[#705742] transition-colors focus:outline-none"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-[#705742] space-y-2">
          <div className="w-6 h-6 border-2 border-[#7C3F00] border-t-transparent rounded-full animate-spin mx-auto" />
          <p>Loading workflow feedback telemetry...</p>
        </div>
      ) : hasExistingFeedback && !isEditing && submittedFeedback ? (
        /* Read-Only Submitted Feedback Summary Card */
        <div className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#C5DCB8] space-y-4 animate-fade-in shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B8E4E]">
              <CheckCircle2 className="w-4 h-4 text-[#6B8E4E]" />
              <span>Feedback Recorded • Thank you for your review!</span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(true)}
              leftIcon={<Edit3 className="w-3.5 h-3.5 text-[#7C3F00]" />}
            >
              Update Review
            </Button>
          </div>

          {/* Star Rating & NPS Display */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 rounded-xl bg-[#F0EAE0] border border-[#E5DDD0] space-y-1">
              <span className="text-[11px] font-mono uppercase text-[#705742] font-semibold block">
                Overall Synthesis Quality
              </span>
              <div className="flex items-center gap-1 text-[#7C3F00]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= submittedFeedback.overall_rating
                        ? "fill-[#7C3F00] text-[#7C3F00]"
                        : "text-[#E5DDD0]"
                    }`}
                  />
                ))}
                <span className="text-xs font-bold font-mono ml-1 text-[#3E2C1C]">
                  {submittedFeedback.overall_rating} / 5 (
                  {RATING_DESCRIPTIONS[submittedFeedback.overall_rating] || "Good"})
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F0EAE0] border border-[#E5DDD0] space-y-1">
              <span className="text-[11px] font-mono uppercase text-[#705742] font-semibold block">
                Likelihood to Recommend (NPS)
              </span>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold font-mono text-[#6B8E4E]">
                  {submittedFeedback.would_recommend} / 10
                </span>
                <span className="text-[11px] text-[#705742]">
                  {submittedFeedback.would_recommend >= 9
                    ? "Promoter / High Confidence"
                    : submittedFeedback.would_recommend >= 7
                    ? "Passive / Neutral"
                    : "Detractor / Needs Tuning"}
                </span>
              </div>
            </div>
          </div>

          {/* Tags */}
          {submittedFeedback.tags && submittedFeedback.tags.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <span className="text-[11px] font-mono text-[#705742] uppercase font-semibold block">
                Selected Highlights:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {submittedFeedback.tags.map((tag, idx) => (
                  <Badge key={idx} variant="outline" size="sm" className="font-mono text-[11px] text-[#3E2C1C]">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Qualitative Comment */}
          {submittedFeedback.feedback_text && (
            <div className="p-3 rounded-xl bg-[#F0EAE0] border border-[#E5DDD0] space-y-1">
              <span className="text-[10px] font-mono text-[#705742] uppercase font-semibold block flex items-center gap-1">
                <MessageSquare className="w-3 h-3 text-[#7C3F00]" />
                Researcher Insights:
              </span>
              <p className="text-xs text-[#3E2C1C] leading-relaxed italic">
                &ldquo;{submittedFeedback.feedback_text}&rdquo;
              </p>
            </div>
          )}
        </div>
      ) : (
        /* Interactive Feedback Form */
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1. Overall Star Rating */}
          <div className="space-y-2 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0]">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-[#705742] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#7C3F00]" />
                Overall Scientific Synthesis Rating
              </label>
              <span className="text-xs font-mono font-bold text-[#7C3F00]">
                {RATING_DESCRIPTIONS[hoverRating || overallRating]}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setOverallRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  className="p-1 rounded-lg hover:scale-110 transition-transform focus:outline-none"
                  aria-label={`Rate ${star} star`}
                >
                  <Star
                    className={`w-7 h-7 transition-colors ${
                      star <= (hoverRating || overallRating)
                        ? "fill-[#7C3F00] text-[#7C3F00]"
                        : "text-[#E5DDD0] hover:text-[#7C3F00]/50"
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-mono text-[#705742] ml-2">
                ({overallRating} of 5 stars)
              </span>
            </div>
          </div>

          {/* 2. Dimensional Quality Breakdown (Collapsible or visible) */}
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-3">
            <button
              type="button"
              onClick={() => setShowDimensionBreakdown(!showDimensionBreakdown)}
              className="w-full flex items-center justify-between text-left focus:outline-none"
            >
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#7C3F00]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[#705742]">
                  Stage-by-Stage Quality Breakdown (Optional)
                </span>
              </div>
              <div className="flex items-center gap-1 text-xs text-[#7C3F00] font-mono font-semibold">
                <span>{showDimensionBreakdown ? "Hide Breakdown" : "Rate Individual Stages"}</span>
                {showDimensionBreakdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {showDimensionBreakdown && (
              <div className="space-y-3 pt-2 border-t border-[#E5DDD0] animate-fade-in">
                {/* Lit Ingestion */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="text-[#3E2C1C] flex items-center gap-1.5 font-medium">
                    <BookOpen className="w-3.5 h-3.5 text-[#7C3F00]" />
                    Literature & Citation Relevance:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setLitRating(s)}
                        className={`w-6 h-6 rounded-md text-[11px] font-mono font-bold transition-all ${
                          s === litRating
                            ? "bg-[#7C3F00] text-white"
                            : "bg-[#F0EAE0] text-[#705742] hover:bg-[#E5DDD0]"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Gap Analysis */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="text-[#3E2C1C] flex items-center gap-1.5 font-medium">
                    <GitPullRequestDraft className="w-3.5 h-3.5 text-[#7C3F00]" />
                    Research Gap Reasoning:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setGapRating(s)}
                        className={`w-6 h-6 rounded-md text-[11px] font-mono font-bold transition-all ${
                          s === gapRating
                            ? "bg-[#7C3F00] text-white"
                            : "bg-[#F0EAE0] text-[#705742] hover:bg-[#E5DDD0]"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Hypothesis Quality */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="text-[#3E2C1C] flex items-center gap-1.5 font-medium">
                    <FlaskConical className="w-3.5 h-3.5 text-[#7C3F00]" />
                    Hypothesis Quality & Testability:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setHypoRating(s)}
                        className={`w-6 h-6 rounded-md text-[11px] font-mono font-bold transition-all ${
                          s === hypoRating
                            ? "bg-[#7C3F00] text-white"
                            : "bg-[#F0EAE0] text-[#705742] hover:bg-[#E5DDD0]"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Experiment Protocol */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="text-[#3E2C1C] flex items-center gap-1.5 font-medium">
                    <TestTube2 className="w-3.5 h-3.5 text-[#7C3F00]" />
                    Experiment Protocol Feasibility:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setExpRating(s)}
                        className={`w-6 h-6 rounded-md text-[11px] font-mono font-bold transition-all ${
                          s === expRating
                            ? "bg-[#7C3F00] text-white"
                            : "bg-[#F0EAE0] text-[#705742] hover:bg-[#E5DDD0]"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Patent Intelligence */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="text-[#3E2C1C] flex items-center gap-1.5 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#7C3F00]" />
                    Patent & Freedom-to-Operate Claims:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setPatentRating(s)}
                        className={`w-6 h-6 rounded-md text-[11px] font-mono font-bold transition-all ${
                          s === patentRating
                            ? "bg-[#7C3F00] text-white"
                            : "bg-[#F0EAE0] text-[#705742] hover:bg-[#E5DDD0]"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 3. NPS Likelihood to Recommend */}
          <div className="space-y-2 p-4 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold uppercase tracking-wider text-[#705742] flex items-center gap-1.5">
                <ThumbsUp className="w-3.5 h-3.5 text-[#7C3F00]" />
                How likely are you to recommend Discovery OS?
              </label>
              <span className="text-xs font-mono font-bold text-[#6B8E4E]">
                Score: {npsScore} / 10
              </span>
            </div>

            <div className="grid grid-cols-11 gap-1 pt-1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setNpsScore(score)}
                  className={`py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                    score === npsScore
                      ? "bg-[#7C3F00] text-white ring-2 ring-[#7C3F00]/30 shadow-xs"
                      : "bg-[#F0EAE0] text-[#3E2C1C] hover:bg-[#E5DDD0]"
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#705742] font-mono pt-0.5">
              <span>0 (Not likely at all)</span>
              <span>10 (Extremely likely)</span>
            </div>
          </div>

          {/* 4. Experience & Feature Highlights (Tags) */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-[#705742] block">
              Highlight Key Strengths & Observations:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                      isSelected
                        ? "bg-[#7C3F00] text-white border border-[#7C3F00] shadow-xs"
                        : "bg-[#FAF7F2] text-[#3E2C1C] border border-[#E5DDD0] hover:border-[#7C3F00]/40"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Qualitative Feedback Textarea */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-[#705742] flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#7C3F00]" />
              Researcher Notes & Suggestions (Optional):
            </label>
            <textarea
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Share details on how the synthesized hypotheses, protocols, or patent analysis aligned with your research domain..."
              className="w-full bg-[#FAF7F2] border border-[#E5DDD0] focus:border-[#7C3F00] text-[#3E2C1C] text-xs rounded-xl p-3 focus:outline-none placeholder:text-[#705742]/50 transition-colors shadow-inner"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E5DDD0]">
            {hasExistingFeedback && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
            )}

            {isModal && onClose && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
                disabled={submitting}
              >
                Maybe Later
              </Button>
            )}

            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
              leftIcon={<Send className="w-3.5 h-3.5 text-white" />}
            >
              {hasExistingFeedback ? "Update Feedback" : "Submit Lifecycle Feedback"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto">
        <Card className="max-w-xl w-full p-6 bg-[#FAF7F2] border-[#E5DDD0] shadow-2xl my-8">
          {content}
        </Card>
      </div>
    );
  }

  return (
    <Card accentBorder="blue" className="p-6 bg-[#F0EAE0] border-[#E5DDD0] shadow-sm">
      {content}
    </Card>
  );
}
