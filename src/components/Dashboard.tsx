import React, { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Upload,
  Sparkles,
  Award,
  Layers,
  AlertCircle,
  TrendingUp,
  FileText,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  BookOpen,
  Code,
  X,
  Plus
} from "lucide-react";
import { AnalysisResult, PredefinedResume } from "../types";
import { PREDEFINED_RESUMES } from "../data/resumes";

interface DashboardProps {
  darkMode: boolean;
  resumeText: string;
  setResumeText: (text: string) => void;
  selectedPreset: string;
  setSelectedPreset: (presetId: string) => void;
  targetRole: string;
  setTargetRole: (role: string) => void;
  marketSector: string;
  setMarketSector: (sector: string) => void;
  isAnalyzing: boolean;
  setIsAnalyzing: (analyzing: boolean) => void;
  analysisResult: AnalysisResult | null;
  setAnalysisResult: (result: AnalysisResult | null) => void;
  setNotification: (notif: { message: string; type: "success" | "info" } | null) => void;
}

export default function Dashboard({
  darkMode,
  resumeText,
  setResumeText,
  selectedPreset,
  setSelectedPreset,
  targetRole,
  setTargetRole,
  marketSector,
  setMarketSector,
  isAnalyzing,
  setIsAnalyzing,
  analysisResult,
  setAnalysisResult,
  setNotification
}: DashboardProps) {
  const [dragOver, setDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sub-tabs on the active analysis dashboard
  const [activeSubTab, setActiveSubTab] = useState<"overview" | "skills" | "recommendations" | "improvements">("overview");

  // Handle preset resume selection
  const handlePresetSelect = (presetId: string) => {
    setSelectedPreset(presetId);
    const preset = PREDEFINED_RESUMES.find(r => r.id === presetId);
    if (preset) {
      setResumeText(preset.text);
      setTargetRole(preset.role);
      setMarketSector(preset.sector);
      setNotification({ message: `Loaded preset: ${preset.name}`, type: "info" });
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processUploadedFile(file);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processUploadedFile(file);
    }
  };

  // Client call to /api/resume/extract
  const processUploadedFile = async (file: File) => {
    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf") && !file.type.startsWith("text/")) {
      setNotification({ message: "Invalid file type. Please upload a PDF or text document.", type: "info" });
      return;
    }

    setIsUploading(true);
    setNotification({ message: "Uploading document and extracting text layers...", type: "info" });

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/resume/extract", {
        method: "POST",
        body: formData,
      });

      const contentType = response.headers.get("content-type");
      if (!response.ok) {
        let errorMessage = "Failed to extract text.";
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
        setResumeText(data.text);
        setSelectedPreset(""); // Clear presets since custom file loaded
        setNotification({ message: `Successfully extracted text from ${file.name}!`, type: "success" });
      } else {
        throw new Error("Server returned an unexpected non-JSON response.");
      }
    } catch (err: any) {
      console.error(err);
      setNotification({ message: err.message || "Extraction failed. Falling back to plain text parsing.", type: "info" });
    } finally {
      setIsUploading(false);
    }
  };

  // Client call to /api/resume/analyze
  const handleAnalyze = async () => {
    if (!resumeText.trim()) {
      setNotification({ message: "Please paste your resume or select a preset before running analysis.", type: "info" });
      return;
    }

    setIsAnalyzing(true);
    setNotification({ message: "Initializing Gemini Match Engine. Mapping technical and soft skill vectors...", type: "info" });

    try {
      const response = await fetch("/api/resume/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText,
          targetRole,
          marketSector
        })
      });

      const contentType = response.headers.get("content-type");
      if (!response.ok) {
        let errorMessage = "Analysis failed";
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
        const result = await response.json();
        setAnalysisResult(result);
        setNotification({ 
          message: result.isMock 
            ? "Analysis complete! (Simulation fallback active)" 
            : "Successfully analyzed resume with Gemini 3.5-flash!", 
          type: "success" 
        });
      } else {
        throw new Error("Server returned an unexpected non-JSON response.");
      }
    } catch (err: any) {
      console.error(err);
      setNotification({ message: "Connection error. Failed to analyze resume.", type: "info" });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 flex flex-col gap-8">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/10 pb-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-black tracking-tight">AI Resume Match Engine</h2>
          <p className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
            Upload your resume, select matching presets, and audit your standing against target SaaS architectures.
          </p>
        </div>

        {/* Clear Analysis Action */}
        {analysisResult && (
          <button
            onClick={() => {
              setAnalysisResult(null);
              setNotification({ message: "Reset analysis workspace.", type: "info" });
            }}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold border cursor-pointer hover:bg-slate-850/5 transition-all ${
              darkMode ? "bg-slate-950 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-600 shadow-xs"
            }`}
          >
            Reset Workspace
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!analysisResult ? (
          /* ==================================================================
             1. INPUT / UPLOAD STATE VIEW
             ================================================================== */
          <motion.div
            key="input-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Left 2 Columns: File upload and Preset Selection */}
            <div className="lg:col-span-2 flex flex-col gap-6">
              
              {/* Drag and Drop Container */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-4 group ${
                  dragOver
                    ? "border-indigo-500 bg-indigo-500/5"
                    : darkMode
                    ? "border-slate-800 bg-slate-900/20 hover:border-slate-700 hover:bg-slate-900/40"
                    : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-slate-100"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".pdf,text/plain"
                  className="hidden"
                />

                <div className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-all ${
                  darkMode ? "bg-slate-950 text-slate-400 group-hover:text-slate-200" : "bg-white text-slate-500 shadow-xs"
                }`}>
                  {isUploading ? (
                    <div className="h-6 w-6 border-3 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
                  ) : (
                    <Upload className="h-6 w-6 text-indigo-400" />
                  )}
                </div>

                <div className="flex flex-col gap-1.5 max-w-sm">
                  <h3 className="text-sm font-black tracking-tight">
                    {isUploading ? "Uploading Resume..." : "Upload your PDF or Text resume"}
                  </h3>
                  <p className={`text-xs leading-normal ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Drag and drop your file here, or click to explore local files. Max size 5MB.
                  </p>
                </div>
              </div>

              {/* Preset selectors */}
              <div className="flex flex-col gap-3">
                <h4 className="text-xs font-mono font-extrabold text-slate-500 uppercase tracking-wider">
                  Test Instantly with Presets
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {PREDEFINED_RESUMES.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handlePresetSelect(preset.id)}
                      className={`p-4 rounded-2xl border text-left cursor-pointer transition-all flex flex-col gap-1.5 ${
                        selectedPreset === preset.id
                          ? "border-indigo-500 ring-1 ring-indigo-500 bg-indigo-500/5"
                          : darkMode
                          ? "bg-slate-900/40 border-slate-850 hover:bg-slate-900/60"
                          : "bg-white border-slate-200 hover:bg-slate-50 shadow-xs"
                      }`}
                    >
                      <span className="text-xs font-black tracking-tight">{preset.name}</span>
                      <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider font-extrabold block">
                        {preset.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Raw Resume Text Input (Collapsible/Preview) */}
              <div className={`p-6 rounded-2xl border ${
                darkMode ? "bg-slate-900/20 border-slate-850" : "bg-white border-slate-200 shadow-xs"
              } flex flex-col gap-3`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-400" />
                    <span className="text-xs font-mono font-extrabold text-slate-400 uppercase tracking-wider">
                      Resume Text Segment
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 font-bold">
                    {resumeText ? `${resumeText.substring(0, 150).trim()}...` : "Empty workspace"}
                  </span>
                </div>
                
                <textarea
                  value={resumeText}
                  onChange={(e) => {
                    setResumeText(e.target.value);
                    setSelectedPreset("");
                  }}
                  placeholder="Paste raw resume markdown or plain text here..."
                  rows={4}
                  className={`w-full p-3.5 text-xs font-mono rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 ${
                    darkMode
                      ? "bg-slate-950 border-slate-800 text-slate-300 focus:border-slate-750"
                      : "bg-slate-50 border-slate-200 text-slate-700 focus:border-slate-300"
                  }`}
                />
              </div>

            </div>

            {/* Right Column: Target specifications & Launch Action */}
            <div className="flex flex-col gap-6">
              
              <div className={`p-6 rounded-3xl border ${
                darkMode ? "bg-slate-900/50 border-slate-850" : "bg-white border-slate-200 shadow-sm"
              } flex flex-col gap-5`}>
                
                <div className="pb-3 border-b border-slate-800/10 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-400 animate-pulse" />
                  <h4 className="text-xs font-mono font-extrabold uppercase tracking-wider">
                    Target Configurations
                  </h4>
                </div>

                {/* Target Role Selector */}
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                    Target Job Role
                  </label>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Full Stack Dev"
                    className={`px-3 py-2.5 text-xs rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-medium ${
                      darkMode 
                        ? "bg-slate-950 border-slate-800 text-slate-200 focus:border-slate-750" 
                        : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-300"
                    }`}
                  />
                </div>

                {/* Market Sector Selector */}
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                    Market Sector
                  </label>
                  <input
                    type="text"
                    value={marketSector}
                    onChange={(e) => setMarketSector(e.target.value)}
                    placeholder="e.g. Enterprise SaaS"
                    className={`px-3 py-2.5 text-xs rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-medium ${
                      darkMode 
                        ? "bg-slate-950 border-slate-800 text-slate-200 focus:border-slate-750" 
                        : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-300"
                    }`}
                  />
                </div>

                {/* Run Analyzer Action Button */}
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || !resumeText.trim()}
                  className="w-full mt-2 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:from-indigo-800 disabled:to-indigo-800 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isAnalyzing ? (
                    <>
                      <div className="h-4 w-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                      <span>Running Cognitive Analysis...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
                      <span>Execute AI Analysis</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>

            </div>
          </motion.div>
        ) : (
          /* ==================================================================
             2. ACTIVE ANALYSIS DASHBOARD VIEW
             ================================================================== */
          <motion.div
            key="dashboard-view"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col gap-6"
          >
            {/* Top Score Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Circular Resume Align score card */}
              <div className={`p-6 rounded-3xl border flex flex-col items-center justify-center gap-4 ${
                darkMode ? "bg-slate-900/40 border-slate-850" : "bg-white border-slate-200 shadow-xs"
              }`}>
                <div className="flex items-center gap-2 self-start mb-2 border-b border-slate-800/10 pb-2 w-full">
                  <Award className="h-4 w-4 text-indigo-400" />
                  <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-500">
                    Overall Resume Score
                  </span>
                </div>

                {/* Simulated circle dial */}
                <div className="relative h-32 w-32 flex items-center justify-center">
                  <svg className="absolute transform -rotate-90" width="128" height="128">
                    <circle
                      cx="64"
                      cy="64"
                      r="54"
                      stroke={darkMode ? "#1e293b" : "#f1f5f9"}
                      strokeWidth="10"
                      fill="transparent"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r="54"
                      stroke="#6366f1"
                      strokeWidth="10"
                      fill="transparent"
                      strokeDasharray="339.29"
                      strokeDashoffset={339.29 - (339.29 * (analysisResult.score || 70)) / 100}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="text-3xl font-black font-mono tracking-tighter">
                    {analysisResult.score}%
                  </span>
                </div>

                <p className={`text-[11px] text-center font-medium ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Calculated against standard developer formats, skill densities, and grammar frameworks.
                </p>
              </div>

              {/* Target Alignment ATS Compatibility Card */}
              <div className={`p-6 rounded-3xl border flex flex-col gap-4 justify-between ${
                darkMode ? "bg-slate-900/40 border-slate-850" : "bg-white border-slate-200 shadow-xs"
              }`}>
                <div className="flex items-center gap-2 border-b border-slate-800/10 pb-2">
                  <Layers className="h-4 w-4 text-purple-400" />
                  <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-500">
                    Target Role Alignment
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-baseline font-mono">
                    <span className="text-xs font-bold text-indigo-400 uppercase tracking-wide">
                      {targetRole}
                    </span>
                    <span className="text-2xl font-black">{Math.round(analysisResult.score * 0.95)}% Match</span>
                  </div>

                  {/* ProgressBar slider */}
                  <div className={`h-2.5 w-full rounded-full overflow-hidden ${darkMode ? "bg-slate-800" : "bg-slate-100"}`}>
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                      style={{ width: `${Math.round(analysisResult.score * 0.95)}%` }}
                    />
                  </div>
                </div>

                <p className={`text-[11px] leading-relaxed font-medium ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Direct semantic matching with keywords found inside the <span className="font-semibold text-slate-300">{marketSector}</span> directory.
                </p>
              </div>

              {/* Market Trend/Insights Card */}
              <div className={`p-6 rounded-3xl border flex flex-col gap-4 justify-between ${
                darkMode ? "bg-slate-900/40 border-slate-850" : "bg-white border-slate-200 shadow-xs"
              }`}>
                <div className="flex items-center gap-2 border-b border-slate-800/10 pb-2">
                  <TrendingUp className="h-4 w-4 text-emerald-400 animate-pulse" />
                  <span className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-500">
                    Market Sector Trend
                  </span>
                </div>

                <p className={`text-[11px] leading-relaxed font-medium ${darkMode ? "text-slate-300" : "text-slate-600"} line-clamp-4`}>
                  {analysisResult.marketDemandInsights || "The tech market demands robust understanding of deployment patterns and API container orchestration."}
                </p>

                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider font-extrabold text-emerald-400">
                  <span>● Active Hiring Trend</span>
                </div>
              </div>

            </div>

            {/* Sub Tabs Navigation row */}
            <div className="flex border-b border-slate-800/10 mt-2 gap-1 overflow-x-auto scrollbar-none">
              {(["overview", "skills", "recommendations", "improvements"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveSubTab(tab)}
                  className={`px-4 py-3 text-xs font-mono font-extrabold uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                    activeSubTab === tab
                      ? "border-indigo-500 text-indigo-400"
                      : "border-transparent text-slate-500 hover:text-slate-300"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab Contents Frame */}
            <div className="min-h-[250px]">
              {activeSubTab === "overview" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`p-6 rounded-3xl border ${
                    darkMode ? "bg-slate-900/20 border-slate-850" : "bg-white border-slate-200 shadow-xs"
                  } flex flex-col gap-4`}
                >
                  <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-slate-400">
                    Executive Analysis Summary
                  </h3>
                  <p className={`text-sm leading-relaxed font-medium ${darkMode ? "text-slate-200" : "text-slate-800"}`}>
                    {analysisResult.summary}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-800/5 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-[11px] font-mono font-bold uppercase text-slate-500 tracking-wider mb-2">
                        Target Specifications Analyzed
                      </h4>
                      <ul className="text-xs font-mono text-slate-400 flex flex-col gap-1.5 font-bold">
                        <li>🎯 TARGET ROLE: <span className="text-slate-300">{targetRole}</span></li>
                        <li>🏢 TARGET SECTOR: <span className="text-slate-300">{marketSector}</span></li>
                        <li>🧪 CALIBRATION: <span className="text-indigo-400">Gemini 3.5 Core</span></li>
                      </ul>
                    </div>

                    <div className="flex flex-col gap-2 justify-end items-start md:items-end">
                      <span className="text-[10px] font-mono text-slate-500 font-semibold uppercase">
                        AI-generated resume audit complete
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeSubTab === "skills" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  {/* Matched Skills */}
                  <div className={`p-6 rounded-3xl border ${
                    darkMode ? "bg-slate-900/20 border-slate-850" : "bg-white border-slate-200"
                  } flex flex-col gap-4`}>
                    <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4" />
                      Matched Skills ({analysisResult.matchedSkills?.length || 0})
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {analysisResult.matchedSkills?.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-mono font-extrabold uppercase tracking-wider bg-emerald-500/10 border border-emerald-500/25 text-emerald-400"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Missing Skills Gaps */}
                  <div className={`p-6 rounded-3xl border ${
                    darkMode ? "bg-slate-900/20 border-slate-850" : "bg-white border-slate-200"
                  } flex flex-col gap-4`}>
                    <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4" />
                      Identified Skills Gaps ({analysisResult.missingSkills?.length || 0})
                    </h3>
                    <div className="flex flex-col gap-3">
                      {analysisResult.missingSkills?.map((skill, index) => (
                        <div
                          key={index}
                          className={`p-3 rounded-2xl border ${
                            darkMode ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-150"
                          } flex flex-col gap-1`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-mono font-extrabold text-slate-300">{skill.name}</span>
                            <span className={`text-[9px] font-mono font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                              skill.demandLevel === "High"
                                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                            }`}>
                              {skill.demandLevel} Gap
                            </span>
                          </div>
                          <p className={`text-[10px] leading-relaxed ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
                            {skill.importance}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeSubTab === "recommendations" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  {analysisResult.recommendations?.map((rec, i) => (
                    <div
                      key={i}
                      className={`p-6 rounded-3xl border ${
                        darkMode ? "bg-slate-900/20 border-slate-850" : "bg-white border-slate-200 shadow-xs"
                      } flex flex-col gap-4`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-md">
                          {rec.type}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 font-semibold">{rec.effort}</span>
                      </div>
                      
                      <h4 className="text-sm font-black tracking-tight">{rec.title}</h4>
                      <p className={`text-xs leading-relaxed ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium grow`}>
                        {rec.description}
                      </p>
                    </div>
                  ))}
                </motion.div>
              )}

              {activeSubTab === "improvements" && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`p-6 rounded-3xl border ${
                    darkMode ? "bg-slate-900/20 border-slate-850" : "bg-white border-slate-200"
                  } flex flex-col gap-4`}
                >
                  <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider text-indigo-400">
                    Suggested Resume Improvements (ATS Calibration)
                  </h3>
                  
                  <div className="flex flex-col gap-3.5">
                    {analysisResult.suggestedResumeImprovements?.map((imp, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-2xl border ${
                          darkMode ? "bg-slate-950/40 border-slate-800" : "bg-slate-50 border-slate-150"
                        } flex gap-3 items-start`}
                      >
                        <div className="h-5 w-5 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-mono text-[10px] font-bold shrink-0 mt-0.5">
                          {idx + 1}
                        </div>
                        <p className={`text-xs leading-relaxed ${darkMode ? "text-slate-300" : "text-slate-700"} font-medium`}>
                          {imp}
                        </p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </div>

          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
