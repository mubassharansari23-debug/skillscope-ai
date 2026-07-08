import React, { useState, useEffect } from "react";
import {
  FileText,
  TrendingUp,
  Briefcase,
  User,
  Sparkles,
  Moon,
  Sun,
  Layout,
  RefreshCw,
  X,
  Compass
} from "lucide-react";
import { PREDEFINED_RESUMES } from "./data/resumes";
import { AnalysisResult } from "./types";
import LandingPage from "./components/LandingPage";
import Dashboard from "./components/Dashboard";
import AIRoadmap from "./components/AIRoadmap";
import JobMatching from "./components/JobMatching";
import ProfilePage from "./components/ProfilePage";
import CareerAdvisor from "./components/CareerAdvisor";

export default function App() {
  // Theme state
  const [darkMode, setDarkMode] = useState<boolean>(true);

  // Active Navigation Tab
  // Options: 'landing' | 'analyzer' | 'roadmap' | 'jobs' | 'profile'
  const [activeTab, setActiveTab] = useState<string>("landing");

  // Core Resume Workspace State
  const [resumeText, setResumeText] = useState<string>("");
  const [selectedPreset, setSelectedPreset] = useState<string>("resume-1");
  const [targetRole, setTargetRole] = useState<string>("Senior Full Stack Dev");
  const [marketSector, setMarketSector] = useState<string>("Enterprise SaaS");

  // Analyzer Async States
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);

  // Global Notification Banner State
  const [notification, setNotification] = useState<{ message: string; type: "success" | "info" } | null>(null);

  // Load initial configurations on mount
  useEffect(() => {
    try {
      // Set default preset resume on first load
      const defaultPreset = PREDEFINED_RESUMES[0];
      setResumeText(defaultPreset.text);
      setTargetRole(defaultPreset.role);
      setMarketSector(defaultPreset.sector);

      // Restore profile states from localStorage if available
      const savedSkills = localStorage.getItem("skillscope_profile_skills");
      const savedRole = localStorage.getItem("skillscope_target_role");
      const savedSector = localStorage.getItem("skillscope_market_sector");
      const savedResume = localStorage.getItem("skillscope_resume_text");

      if (savedRole) setTargetRole(savedRole);
      if (savedSector) setMarketSector(savedSector);
      if (savedResume) {
        setResumeText(savedResume);
        setSelectedPreset(""); // Custom resume has priority
      }
    } catch (e) {
      console.warn("Could not restore localStorage values.", e);
    }
  }, []);

  // Set timeout to clear notifications automatically
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${
      darkMode ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
    }`}>
      
      {/* GLOBAL HEADER HEADER */}
      <header className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors ${
        darkMode ? "bg-slate-950/80 border-slate-900" : "bg-white/80 border-slate-200/80 shadow-xs"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo Brand */}
          <div
            onClick={() => setActiveTab("landing")}
            className="flex items-center gap-2.5 cursor-pointer group select-none"
          >
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/10 transition-transform group-hover:scale-105">
              <Compass className="h-4.5 w-4.5" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-sm font-black tracking-tight leading-tight uppercase">
                SkillScope <span className="text-indigo-400">AI</span>
              </h1>
              <span className="text-[9px] font-mono font-extrabold text-slate-500 uppercase tracking-wider leading-none">
                Job Market Analyzer
              </span>
            </div>
          </div>

          {/* Center Navigation Rails */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => setActiveTab("landing")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                activeTab === "landing"
                  ? "text-indigo-400 bg-indigo-500/5"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              Home
            </button>
            
            <button
              onClick={() => setActiveTab("analyzer")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                activeTab === "analyzer"
                  ? "text-indigo-400 bg-indigo-500/5"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              Match Engine
            </button>

            <button
              onClick={() => setActiveTab("roadmap")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                activeTab === "roadmap"
                  ? "text-indigo-400 bg-indigo-500/5"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              Roadmap
            </button>

            <button
              onClick={() => setActiveTab("jobs")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                activeTab === "jobs"
                  ? "text-indigo-400 bg-indigo-500/5"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              Job Matcher
            </button>

            <button
              onClick={() => setActiveTab("advisor")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                activeTab === "advisor"
                  ? "text-indigo-400 bg-indigo-500/5"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              AI Advisor
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                activeTab === "profile"
                  ? "text-indigo-400 bg-indigo-500/5"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              My Profile
            </button>
          </nav>

          {/* Right Controls: Theme Toggle & Mini Indicator */}
          <div className="flex items-center gap-4">
            
            {/* Theme Toggle Button */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className={`h-9 w-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                darkMode 
                  ? "bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-850" 
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 shadow-xs"
              }`}
              title="Toggle theme mode"
            >
              {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            {/* Sandbox Status Badge */}
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900/40 border border-slate-850 rounded-lg text-[9px] font-mono text-slate-500 font-extrabold uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Preview Live</span>
            </div>
          </div>

        </div>
      </header>

      {/* MOBILE TAB BAR NAVIGATION (Responsive fallback) */}
      <div className={`md:hidden sticky top-16 z-30 border-b flex overflow-x-auto scrollbar-none gap-2 px-4 py-2 bg-slate-950 border-slate-900 ${
        darkMode ? "" : "bg-white border-slate-200"
      }`}>
        {[
          { id: "landing", label: "Home" },
          { id: "analyzer", label: "Matcher" },
          { id: "roadmap", label: "Roadmap" },
          { id: "jobs", label: "Jobs" },
          { id: "advisor", label: "Advisor" },
          { id: "profile", label: "Profile" }
        ].map(item => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1 rounded-lg text-[10px] font-mono font-extrabold uppercase tracking-wider whitespace-nowrap cursor-pointer transition-colors ${
              activeTab === item.id
                ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/25"
                : "text-slate-500"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* NOTIFICATION TOAST OVERLAY */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {notification && (
          <div className={`p-4 rounded-xl border shadow-lg flex items-center justify-between gap-4 max-w-sm pointer-events-auto animate-bounce duration-500 ${
            notification.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
              : "bg-indigo-500/10 border-indigo-500/25 text-indigo-400"
          }`}>
            <span className="text-xs font-semibold leading-normal">{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-500 hover:text-slate-300 rounded-full h-5 w-5 flex items-center justify-center shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* MAIN CONTAINER CONTENT VIEW */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {activeTab === "landing" && (
          <LandingPage setActiveTab={setActiveTab} darkMode={darkMode} />
        )}

        {activeTab === "analyzer" && (
          <Dashboard
            darkMode={darkMode}
            resumeText={resumeText}
            setResumeText={setResumeText}
            selectedPreset={selectedPreset}
            setSelectedPreset={setSelectedPreset}
            targetRole={targetRole}
            setTargetRole={setTargetRole}
            marketSector={marketSector}
            setMarketSector={setMarketSector}
            isAnalyzing={isAnalyzing}
            setIsAnalyzing={setIsAnalyzing}
            analysisResult={analysisResult}
            setAnalysisResult={setAnalysisResult}
            setNotification={setNotification}
          />
        )}

        {activeTab === "roadmap" && (
          <AIRoadmap
            darkMode={darkMode}
            analysisResult={analysisResult}
            setNotification={setNotification}
            targetRole={targetRole}
          />
        )}

        {activeTab === "jobs" && (
          <JobMatching
            darkMode={darkMode}
            analysisResult={analysisResult}
            setNotification={setNotification}
            targetRole={targetRole}
          />
        )}

        {activeTab === "advisor" && (
          <CareerAdvisor
            darkMode={darkMode}
            resumeText={resumeText}
            targetRole={targetRole}
            marketSector={marketSector}
            analysisResult={analysisResult}
            setNotification={setNotification}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === "profile" && (
          <ProfilePage
            darkMode={darkMode}
            resumeText={resumeText}
            setResumeText={setResumeText}
            targetRole={targetRole}
            setTargetRole={setTargetRole}
            marketSector={marketSector}
            setMarketSector={setMarketSector}
            setNotification={setNotification}
          />
        )}
      </main>

      {/* FOOTER METADATA */}
      <footer className={`py-12 border-t mt-12 transition-colors ${
        darkMode ? "bg-slate-950 border-slate-900 text-slate-600" : "bg-white border-slate-200 text-slate-500 shadow-inner"
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4 text-center md:text-left font-mono">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-black tracking-tight uppercase">SkillScope AI</span>
            <span className="text-[10px] font-bold">Intelligent Resume Analyzer Sandbox © 2026</span>
          </div>

          <div className="flex gap-4 text-[10px] font-bold uppercase tracking-wider">
            <span>Portfolio Quality</span>
            <span>•</span>
            <span>Client-Driven Storage</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
