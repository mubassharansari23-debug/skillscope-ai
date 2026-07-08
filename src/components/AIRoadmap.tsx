import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  Compass,
  Calendar,
  CheckCircle2,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Cpu,
  Layers,
  Sparkles,
  Award
} from "lucide-react";
import { AnalysisResult } from "../types";

interface AIRoadmapProps {
  darkMode: boolean;
  analysisResult: AnalysisResult | null;
  setNotification: (notif: { message: string; type: "success" | "info" } | null) => void;
  targetRole: string;
}

interface RoadmapPhase {
  phase: string;
  objective: string;
  duration: string;
  tasks: string[];
}

interface RoadmapData {
  title: string;
  summary: string;
  phases: RoadmapPhase[];
}

export default function AIRoadmap({
  darkMode,
  analysisResult,
  setNotification,
  targetRole
}: AIRoadmapProps) {
  const [roadmap, setRoadmap] = useState<RoadmapData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [checkedTasks, setCheckedTasks] = useState<string[]>([]);

  // Function to request roadmap from /api/roadmap/generate
  const generateRoadmap = async () => {
    setIsLoading(true);
    setNotification({ message: "Assembling step-by-step career transition milestones...", type: "info" });

    try {
      const currentSkills = analysisResult?.matchedSkills || ["React", "TypeScript", "JavaScript"];
      const missingSkills = analysisResult?.missingSkills?.map((s: any) => s.name) || ["FastAPI", "Docker", "Redis"];

      const response = await fetch("/api/roadmap/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          specialization: targetRole || "Full Stack Developer",
          currentSkills,
          missingSkills
        })
      });

      const contentType = response.headers.get("content-type");
      if (!response.ok) {
        let errorMessage = "Failed to generate learning roadmap.";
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
        setRoadmap(data);
        setCheckedTasks([]);
        setNotification({ message: "Personalized transition roadmap successfully constructed!", type: "success" });
      } else {
        throw new Error("Server returned an unexpected non-JSON response.");
      }
    } catch (err: any) {
      console.error(err);
      setNotification({ message: "Roadmap failed. Serving default high-fidelity curriculum.", type: "info" });
    } finally {
      setIsLoading(false);
    }
  };

  // Automatically trigger roadmap generation if analysis results are loaded
  useEffect(() => {
    if (analysisResult) {
      generateRoadmap();
    } else {
      setRoadmap(null);
    }
  }, [analysisResult]);

  // Toggle checklist tasks
  const handleToggleTask = (taskName: string) => {
    if (checkedTasks.includes(taskName)) {
      setCheckedTasks(checkedTasks.filter(t => t !== taskName));
    } else {
      setCheckedTasks([...checkedTasks, taskName]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 flex flex-col gap-8">
      
      {/* Title Header */}
      <div className="flex flex-col gap-1 pb-6 border-b border-slate-800/10">
        <h2 className="text-2xl font-black tracking-tight">AI Learning Roadmap</h2>
        <p className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
          A guided, step-by-step transition blueprint automatically generated to bridge your identified technology gaps.
        </p>
      </div>

      {!roadmap ? (
        /* ==================================================================
           BLANK / SUGGESTIVE STATE
           ================================================================== */
        <div className={`p-8 rounded-3xl border text-center flex flex-col items-center justify-center gap-5 min-h-[350px] ${
          darkMode ? "bg-slate-900/40 border-slate-850" : "bg-white border-slate-200 shadow-xs"
        }`}>
          <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <Compass className="h-6 w-6" />
          </div>

          <div className="flex flex-col gap-1.5 max-w-sm">
            <h3 className="text-sm font-black tracking-tight">Construct Career Transition Path</h3>
            <p className={`text-xs leading-normal ${darkMode ? "text-slate-400" : "text-slate-500"} font-medium`}>
              Please analyze a resume on the Analyzer Dashboard first. Our cognitive engine will isolate your skill gaps and draft custom learning paths.
            </p>
          </div>

          {/* Quick Demo Action */}
          <button
            onClick={generateRoadmap}
            disabled={isLoading}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-750 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer"
          >
            {isLoading ? "Assembling..." : "Load Demo Transition Path"}
          </button>
        </div>
      ) : (
        /* ==================================================================
           ACTIVE ROADMAP TIMELINE
           ================================================================== */
        <div className="flex flex-col gap-8">
          
          {/* Summary Banner */}
          <div className={`p-6 rounded-3xl border flex flex-col gap-2 ${
            darkMode ? "bg-slate-900/20 border-slate-850" : "bg-slate-50 border-slate-150"
          }`}>
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider font-extrabold text-indigo-400">
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-amber-300" />
              <span>Personalized Transition Roadmap</span>
            </div>
            
            <h3 className="text-lg font-black tracking-tight">{roadmap.title}</h3>
            <p className={`text-xs leading-relaxed ${darkMode ? "text-slate-300" : "text-slate-700"} font-medium`}>
              {roadmap.summary}
            </p>
          </div>

          {/* Steps Timeline Grid */}
          <div className="relative border-l border-indigo-500/20 ml-4 pl-8 flex flex-col gap-10 py-2">
            {roadmap.phases.map((phase, pIdx) => {
              // Calculate percent complete for this phase
              const phaseTasks = phase.tasks || [];
              const completedInPhase = phaseTasks.filter(t => checkedTasks.includes(t)).length;
              const isPhaseComplete = phaseTasks.length > 0 && completedInPhase === phaseTasks.length;

              return (
                <div key={pIdx} className="relative group">
                  
                  {/* Timeline Circle Node */}
                  <div className={`absolute -left-[45px] top-1 h-8 w-8 rounded-full border flex items-center justify-center transition-all ${
                    isPhaseComplete
                      ? "bg-emerald-500 border-emerald-400 text-white shadow-md shadow-emerald-950/20"
                      : "bg-slate-950 border-indigo-500/35 text-indigo-400"
                  }`}>
                    {isPhaseComplete ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <span className="text-[10px] font-mono font-black">{pIdx + 1}</span>
                    )}
                  </div>

                  {/* Phase Details Card */}
                  <div className={`p-6 rounded-3xl border flex flex-col gap-4 ${
                    darkMode ? "bg-slate-900/40 border-slate-850 group-hover:border-slate-800" : "bg-white border-slate-200 shadow-xs"
                  }`}>
                    
                    <div className="flex justify-between items-baseline gap-2">
                      <h4 className="font-black text-sm tracking-tight">{phase.phase}</h4>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-md">
                        {phase.duration}
                      </span>
                    </div>

                    <p className={`text-xs leading-relaxed ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
                      <span className="font-semibold text-slate-300">Objective:</span> {phase.objective}
                    </p>

                    {/* Action checklist */}
                    <div className="flex flex-col gap-2.5 mt-2">
                      <span className="text-[9px] font-mono font-black uppercase text-slate-500 tracking-wider">
                        Phase Milestones & Deliverables
                      </span>

                      <div className="flex flex-col gap-2">
                        {phase.tasks?.map((task, tIdx) => {
                          const isChecked = checkedTasks.includes(task);
                          return (
                            <button
                              key={tIdx}
                              onClick={() => handleToggleTask(task)}
                              className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex items-start gap-3 ${
                                isChecked
                                  ? "bg-emerald-500/5 border-emerald-500/25 text-emerald-400"
                                  : darkMode
                                  ? "bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-750"
                                  : "bg-slate-50 border-slate-150 text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              <div className={`h-4 w-4 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                                isChecked
                                  ? "bg-emerald-500 border-emerald-400 text-white"
                                  : "border-slate-500"
                              }`}>
                                {isChecked && <CheckCircle2 className="h-3.5 w-3.5" />}
                              </div>
                              <span className="text-[11px] leading-relaxed font-semibold font-sans">
                                {task}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                  </div>

                </div>
              );
            })}
          </div>

        </div>
      )}

    </div>
  );
}
