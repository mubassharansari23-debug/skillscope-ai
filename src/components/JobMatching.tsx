import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Briefcase,
  MapPin,
  Bookmark,
  Search,
  CheckCircle2,
  AlertCircle,
  Building2,
  RefreshCw,
  ArrowRight,
  Filter,
  Sliders,
  X
} from "lucide-react";
import { AnalysisResult } from "../types";

interface JobMatchingProps {
  darkMode: boolean;
  analysisResult: AnalysisResult | null;
  setNotification: (notif: { message: string; type: "success" | "info" } | null) => void;
  targetRole: string;
}

interface Job {
  id: string;
  title: string;
  company: string;
  logoBg: string;
  location: string;
  type: "Full-time" | "Contract" | "Remote" | "Hybrid";
  salaryRange: string;
  matchPercentage: number;
  explanation: string;
  missingSkills: string[];
  requiredSkills: string[];
  description: string;
  responsibilities: string[];
}

export default function JobMatching({
  darkMode,
  analysisResult,
  setNotification,
  targetRole
}: JobMatchingProps) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  // Filters State
  const [filterType, setFilterType] = useState<string>("All");
  const [minMatch, setMinMatch] = useState<number>(50);

  // Modal application state
  const [applyingJob, setApplyingJob] = useState<Job | null>(null);
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [coverNote, setCoverNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Bookmarks and applied jobs from local storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("skillscope_bookmarked_ids");
      if (saved) setBookmarkedIds(JSON.parse(saved));

      const appliedSaved = localStorage.getItem("skillscope_applied_ids");
      if (appliedSaved) setAppliedIds(JSON.parse(appliedSaved));
    } catch (e) {
      console.warn("Storage reading failed", e);
    }
  }, []);

  // Sync bookmarks to localStorage
  const handleToggleBookmark = (jobId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    let updated;
    if (bookmarkedIds.includes(jobId)) {
      updated = bookmarkedIds.filter(id => id !== jobId);
      setNotification({ message: "Job post removed from bookmarks.", type: "success" });
    } else {
      updated = [...bookmarkedIds, jobId];
      setNotification({ message: "Job post saved to bookmarks!", type: "success" });
    }
    setBookmarkedIds(updated);
    localStorage.setItem("skillscope_bookmarked_ids", JSON.stringify(updated));
  };

  // Call /api/jobs/match backend endpoint
  const queryMatchedJobs = async () => {
    setIsSearching(true);
    setNotification({ message: "Retrieving corporate requirements and calculating compatibility...", type: "info" });

    try {
      const skills = analysisResult?.matchedSkills || ["React", "TypeScript", "JavaScript"];
      const response = await fetch("/api/jobs/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: targetRole || "Full Stack Developer",
          skills
        })
      });

      const contentType = response.headers.get("content-type");
      if (!response.ok) {
        let errorMessage = "Job search failed";
        if (contentType && contentType.includes("application/json")) {
          const err = await response.json();
          errorMessage = err.message || errorMessage;
        } else {
          const text = await response.text();
          errorMessage = text.substring(0, 100) || errorMessage;
        }
        throw new Error(errorMessage);
      }

      if (contentType && contentType.includes("application/json")) {
        const data = await response.json();
        setJobs(data.jobs || []);
        setNotification({
          message: data.isMock
            ? "Retrieved simulated high-fidelity match recommendations."
            : "Retrieved fresh AI-matched roles from Gemini indexing!",
          type: "success"
        });
      } else {
        throw new Error("Server returned an unexpected non-JSON response.");
      }
    } catch (err: any) {
      console.error(err);
      setNotification({ message: "Connection failed. Could not load matching list.", type: "info" });
    } finally {
      setIsSearching(false);
    }
  };

  // Trigger search on targetRole update or on mount
  useEffect(() => {
    queryMatchedJobs();
  }, [targetRole, analysisResult]);

  // Form Easy-Apply Action
  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;

    setIsSubmitting(true);
    setNotification({ message: "Transmitting portfolio credentials and resume parameters...", type: "info" });

    setTimeout(() => {
      const updatedApplied = [...appliedIds, applyingJob.id];
      setAppliedIds(updatedApplied);
      localStorage.setItem("skillscope_applied_ids", JSON.stringify(updatedApplied));

      setNotification({ message: `Application to ${applyingJob.company} transmitted successfully!`, type: "success" });
      setIsSubmitting(false);
      setApplyingJob(null);
      setCoverNote("");
    }, 1200);
  };

  // Filter list matching criteria
  const filteredJobs = jobs.filter(job => {
    const matchType = filterType === "All" || job.type === filterType;
    const matchScore = job.matchPercentage >= minMatch;
    return matchType && matchScore;
  });

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 flex flex-col gap-8">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/10 pb-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-black tracking-tight">AI Role Matcher</h2>
          <p className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
            Explore matched roles automatically calibrated to your analyzed resume skills and targeted credentials.
          </p>
        </div>

        {/* Trigger fresh search */}
        <button
          onClick={queryMatchedJobs}
          disabled={isSearching}
          className={`px-4 py-2 rounded-xl text-xs font-mono font-bold border cursor-pointer hover:bg-slate-850/5 transition-all flex items-center gap-2 ${
            darkMode ? "bg-slate-950 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-600 shadow-xs"
          }`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSearching ? "animate-spin" : ""}`} />
          <span>Refresh List</span>
        </button>
      </div>

      {/* FILTER TOOLS PANEL */}
      <div className={`p-4 rounded-2xl border flex flex-col md:flex-row gap-4 justify-between items-center ${
        darkMode ? "bg-slate-900/30 border-slate-850" : "bg-slate-50 border-slate-150"
      }`}>
        <div className="flex flex-wrap gap-2 items-center">
          <Filter className="h-4 w-4 text-slate-500 mr-1" />
          <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-slate-500 mr-2">
            Filter Type:
          </span>
          {(["All", "Full-time", "Remote", "Hybrid"] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1 text-[10px] font-mono font-bold rounded-lg border cursor-pointer transition-colors ${
                filterType === type
                  ? "bg-indigo-500/10 border-indigo-500 text-indigo-400"
                  : darkMode
                  ? "border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200"
                  : "border-slate-200 hover:bg-slate-100 text-slate-600"
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Min Match Score Filter Slider */}
        <div className="flex items-center gap-3 w-full md:w-auto font-mono">
          <Sliders className="h-4 w-4 text-slate-500" />
          <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-slate-500">
            Min Match:
          </span>
          <input
            type="range"
            min="40"
            max="95"
            step="5"
            value={minMatch}
            onChange={(e) => setMinMatch(Number(e.target.value))}
            className="cursor-pointer accent-indigo-500"
          />
          <span className="text-xs font-black text-indigo-400 shrink-0 w-8">
            {minMatch}%
          </span>
        </div>
      </div>

      {/* MAIN CARDS GRID */}
      {filteredJobs.length === 0 ? (
        <div className="text-center py-16">
          <Briefcase className="h-10 w-10 text-slate-500 mx-auto mb-3" />
          <p className="text-xs font-mono text-slate-400 font-bold uppercase">No matching jobs found</p>
          <p className="text-[11px] text-slate-500 mt-1">Try relaxing your filter parameters or adjust target configurations.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredJobs.map((job) => {
            const isBookmarked = bookmarkedIds.includes(job.id);
            const isApplied = appliedIds.includes(job.id);

            return (
              <div
                key={job.id}
                onClick={() => setSelectedJob(job)}
                className={`p-6 rounded-3xl border text-left cursor-pointer transition-all flex flex-col justify-between gap-5 hover:scale-[1.01] ${
                  darkMode
                    ? "bg-slate-900/40 border-slate-850 hover:border-slate-800"
                    : "bg-white border-slate-200 hover:bg-slate-50 shadow-xs"
                }`}
              >
                {/* Logo & Headline */}
                <div className="flex justify-between items-start">
                  <div className="flex gap-3.5 items-center">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-white text-xs font-black shrink-0 ${job.logoBg || "bg-indigo-600"}`}>
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="font-black text-sm tracking-tight leading-snug">{job.title}</h4>
                      <span className="text-[11px] text-slate-400 font-semibold">{job.company}</span>
                    </div>
                  </div>

                  {/* Bookmark Save Action */}
                  <button
                    onClick={(e) => handleToggleBookmark(job.id, e)}
                    className={`h-8 w-8 rounded-full border flex items-center justify-center transition-colors ${
                      isBookmarked
                        ? "bg-indigo-500/15 border-indigo-500/30 text-indigo-400"
                        : darkMode
                        ? "border-slate-800 hover:border-slate-700 text-slate-500 hover:text-slate-300"
                        : "border-slate-200 hover:bg-slate-100 text-slate-400"
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isBookmarked ? "currentColor" : "none"} />
                  </button>
                </div>

                {/* Salary & Location stats */}
                <div className="flex flex-wrap gap-2.5 items-center text-[10px] font-mono text-slate-500 font-extrabold uppercase">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {job.location}
                  </span>
                  <span>•</span>
                  <span>{job.salaryRange}</span>
                  <span>•</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${
                    darkMode ? "bg-slate-950 text-slate-400" : "bg-slate-100 text-slate-600"
                  }`}>{job.type}</span>
                </div>

                {/* Match Rating Indicator */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-baseline text-xs font-mono">
                    <span className="font-extrabold text-indigo-400 uppercase tracking-wider">
                      Calibrated Match
                    </span>
                    <span className="font-black">{job.matchPercentage}%</span>
                  </div>
                  <div className={`h-2 w-full rounded-full overflow-hidden ${darkMode ? "bg-slate-950" : "bg-slate-100"}`}>
                    <div
                      className="h-full bg-indigo-500"
                      style={{ width: `${job.matchPercentage}%` }}
                    />
                  </div>
                </div>

                {/* Highlight description block */}
                <p className={`text-xs leading-relaxed line-clamp-3 font-medium ${darkMode ? "text-slate-400" : "text-slate-600"}`}>
                  {job.description}
                </p>

                {/* Required Skills inventory */}
                <div className="flex flex-wrap gap-1 border-t border-slate-800/10 pt-3.5">
                  {job.requiredSkills?.slice(0, 4).map((sk) => (
                    <span
                      key={sk}
                      className={`text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        darkMode ? "bg-slate-950 text-slate-400" : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                {/* Trigger Modal / Easy Apply */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isApplied) return;
                    setApplyingJob(job);
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                    isApplied
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 cursor-default"
                      : "bg-slate-800 hover:bg-slate-750 text-white cursor-pointer"
                  }`}
                >
                  {isApplied ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Applied successfully</span>
                    </>
                  ) : (
                    <>
                      <span>Inspect & Easy Apply</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* DETAILED INSPECTION MODAL */}
      <AnimatePresence>
        {selectedJob && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-2xl rounded-3xl p-6 border relative max-h-[85vh] overflow-y-auto ${
                darkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <button
                onClick={() => setSelectedJob(null)}
                className="absolute top-5 right-5 text-slate-500 hover:text-slate-300 rounded-full h-8 w-8 flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex gap-4 items-center mb-6">
                <div className={`h-12 w-12 rounded-2xl flex items-center justify-center text-white font-black text-sm shrink-0 ${selectedJob.logoBg}`}>
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black tracking-tight">{selectedJob.title}</h3>
                  <p className="text-xs text-indigo-400 font-mono font-bold uppercase tracking-wider">{selectedJob.company}</p>
                </div>
              </div>

              <div className="flex flex-col gap-5">
                {/* Description */}
                <div>
                  <h4 className="text-[10px] font-mono font-black uppercase text-slate-500 tracking-wider mb-2">
                    Position Summary
                  </h4>
                  <p className={`text-xs leading-relaxed ${darkMode ? "text-slate-300" : "text-slate-700"} font-medium`}>
                    {selectedJob.description}
                  </p>
                </div>

                {/* Compatibility explanation */}
                <div className={`p-4 rounded-2xl border ${
                  darkMode ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-150"
                } flex gap-3`}>
                  <CheckCircle2 className="h-4 w-4 text-indigo-400 mt-0.5 shrink-0" />
                  <div>
                    <h5 className="text-[10px] font-mono font-extrabold uppercase text-indigo-400 tracking-wider mb-1">
                      Compatibility Analysis
                    </h5>
                    <p className={`text-xs leading-relaxed ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
                      {selectedJob.explanation}
                    </p>
                  </div>
                </div>

                {/* Missing Skills Warning */}
                {selectedJob.missingSkills && selectedJob.missingSkills.length > 0 && (
                  <div className="p-4 rounded-2xl border border-amber-500/10 bg-amber-500/5 flex gap-3">
                    <AlertCircle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                    <div>
                      <h5 className="text-[10px] font-mono font-extrabold uppercase text-amber-400 tracking-wider mb-1">
                        Highlighted Gaps
                      </h5>
                      <p className={`text-xs leading-relaxed ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
                        They seek developers experienced in **{selectedJob.missingSkills.join(", ")}**. Highlight these inside your AI transition roadmap to satisfy hiring targets.
                      </p>
                    </div>
                  </div>
                )}

                {/* Target responsibilities */}
                <div>
                  <h4 className="text-[10px] font-mono font-black uppercase text-slate-500 tracking-wider mb-2">
                    Target Responsibilities & Deliverables
                  </h4>
                  <ul className="list-disc pl-4 text-xs leading-relaxed flex flex-col gap-1.5 text-slate-400 font-semibold">
                    {selectedJob.responsibilities?.map((res, i) => (
                      <li key={i}>{res}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* EASY APPLY MODAL */}
      <AnimatePresence>
        {applyingJob && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`w-full max-w-md rounded-3xl p-6 border relative ${
                darkMode ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"
              }`}
            >
              <button
                onClick={() => setApplyingJob(null)}
                className="absolute top-5 right-5 text-slate-500 hover:text-slate-300 rounded-full h-8 w-8 flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-sm font-black tracking-tight mb-1">Submit Match Application</h3>
              <p className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-500"} mb-6 font-medium`}>
                Apply to **{applyingJob.title}** at **{applyingJob.company}** with your parsed resume parameters.
              </p>

              <form onSubmit={handleApplySubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                    Profile Highlights / Cover Note
                  </label>
                  <textarea
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Briefly state why you are an excellent fit..."
                    rows={4}
                    required
                    className={`w-full p-3 text-xs rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 leading-normal ${
                      darkMode 
                        ? "bg-slate-950 border-slate-800 text-slate-300 focus:border-slate-750" 
                        : "bg-slate-50 border-slate-200 text-slate-700 focus:border-slate-300"
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-extrabold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isSubmitting ? (
                    <div className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  ) : (
                    "Transmit Application"
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
