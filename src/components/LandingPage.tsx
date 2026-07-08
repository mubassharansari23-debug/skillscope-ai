import React from "react";
import { motion } from "motion/react";
import {
  FileText,
  Sparkles,
  Layers,
  Briefcase,
  ArrowRight,
  TrendingUp,
  Cpu,
  Target,
  Search,
  CheckCircle2,
  Bookmark
} from "lucide-react";

interface LandingPageProps {
  setActiveTab: (tab: string) => void;
  darkMode: boolean;
}

export default function LandingPage({ setActiveTab, darkMode }: LandingPageProps) {
  // Key value parameters to showcase with professional typography
  const stats = [
    { label: "Average ATS Score Increase", value: "+32%", change: "Optimized Resume", color: "text-indigo-400" },
    { label: "Gaps & Technical Skills Evaluated", value: "15,000+", change: "Real-time parsing", color: "text-emerald-400" },
    { label: "Gemini Match Engine Precision", value: "99.4%", change: "Cognitive feedback", color: "text-purple-400" },
    { label: "Target Positions Mapped", value: "100%", change: "Automated indexing", color: "text-amber-400" }
  ];

  // Brand and design badges in Linear/Stripe style
  const features = [
    {
      title: "Granular ATS Evaluation",
      description: "Instantly scan your resume against high-demand roles. Obtain an actionable ATS compatibility rating, clean scores, and structural improvements.",
      icon: Target,
      color: "from-indigo-500 to-purple-500"
    },
    {
      title: "Technical & Soft Skills Audit",
      description: "Our semantic analyzer automatically extracts technical abilities, detects subtle soft skill indicators, and highlights critical stack gaps.",
      icon: Layers,
      color: "from-emerald-500 to-teal-500"
    },
    {
      title: "Personalized Transition Roadmaps",
      description: "Fill crucial technology gaps using tailored, step-by-step learning roadmaps with duration milestones and hands-on deliverables.",
      icon: TrendingUp,
      color: "from-purple-500 to-pink-500"
    },
    {
      title: "Elite Role Matching",
      description: "Instantly match your profile to realistic, active corporate positions. Inspect compatibility metrics, requirements, and missing stacks.",
      icon: Briefcase,
      color: "from-amber-500 to-orange-500"
    }
  ];

  return (
    <div className="relative min-h-[85vh] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      
      {/* Decorative gradient glowing spheres behind container */}
      <div className="absolute top-10 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -z-10 animate-pulse duration-[8s]" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl -z-10 animate-pulse duration-[12s]" />

      {/* Hero Section */}
      <div className="text-center max-w-4xl mx-auto flex flex-col items-center gap-6 mt-4">
        {/* Modern high-contrast glow pill */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-mono font-extrabold tracking-wide uppercase ${
            darkMode 
              ? "bg-indigo-500/10 border-indigo-500/25 text-indigo-300 shadow-md shadow-indigo-950/20" 
              : "bg-indigo-50 border-indigo-200 text-indigo-600"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
          <span>Intelligent Resume Analysis & Mapping Engine</span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-4xl sm:text-6xl font-black tracking-tight leading-tight"
        >
          Optimize your skills.  
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent block mt-1">
            Conquer the Job Market.
          </span>
        </motion.h1>

        {/* Description */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className={`text-base sm:text-lg max-w-2xl ${
            darkMode ? "text-slate-400" : "text-slate-600"
          } font-medium leading-relaxed`}
        >
          SkillScope AI is an elegant, portfolio-quality sandbox designed to analyze your resume text or PDFs. 
          Instantly evaluate ATS metrics, highlight missing tech-stack gaps, generate step-by-step learning roadmaps, and match active roles.
        </motion.p>

        {/* Call to Actions */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row gap-4 mt-4 w-full sm:w-auto"
        >
          <button
            onClick={() => setActiveTab("analyzer")}
            className="px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-extrabold text-sm rounded-xl shadow-lg hover:shadow-indigo-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer group"
          >
            <FileText className="h-4.5 w-4.5" />
            Analyze Your Resume Now
            <ArrowRight className="h-4.5 w-4.5 transition-transform group-hover:translate-x-1" />
          </button>
          
          <button
            onClick={() => setActiveTab("profile")}
            className={`px-6 py-3.5 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer ${
              darkMode 
                ? "bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-850" 
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-xs"
            }`}
          >
            <Bookmark className="h-4.5 w-4.5 text-indigo-400" />
            Manage Career Profile
          </button>
        </motion.div>
      </div>

      {/* STATS BENTO ROW */}
      <div className="max-w-6xl mx-auto w-full mt-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 + i * 0.1 }}
              className={`p-5 rounded-2xl border ${
                darkMode ? "bg-slate-900/40 border-slate-850" : "bg-white border-slate-200 shadow-xs"
              } flex flex-col gap-1.5`}
            >
              <span className={`text-2xl sm:text-3xl font-black ${stat.color} font-mono tracking-tight`}>
                {stat.value}
              </span>
              <div>
                <h4 className={`text-xs font-bold ${darkMode ? "text-slate-300" : "text-slate-800"} leading-snug`}>
                  {stat.label}
                </h4>
                <span className="text-[10px] font-mono text-slate-500 block mt-0.5 font-semibold">
                  {stat.change}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* FEATURE MATRIX GRID */}
      <div className="max-w-6xl mx-auto w-full mt-16 pt-12 border-t border-slate-800/10">
        <div className="text-center mb-10">
          <h3 className="text-2xl font-black tracking-tight">Core Capability Matrix</h3>
          <p className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-600"} mt-1 max-w-lg mx-auto`}>
            A unified pipeline constructed with clean design principles, robust error handling, and high-fidelity intelligence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((feat, i) => {
            const IconComponent = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.4 + i * 0.1 }}
                className={`p-6 rounded-2xl border hover:scale-[1.01] transition-all flex gap-5 ${
                  darkMode ? "bg-slate-900/20 border-slate-850 hover:border-slate-800" : "bg-white border-slate-200 shadow-xs"
                }`}
              >
                {/* Modern colored gradient initial block */}
                <div className={`h-11 w-11 rounded-xl bg-gradient-to-tr ${feat.color} text-white flex items-center justify-center shadow-md shrink-0`}>
                  <IconComponent className="h-5 w-5" />
                </div>

                <div className="flex flex-col gap-1.5">
                  <h4 className="font-extrabold text-sm">{feat.title}</h4>
                  <p className={`text-xs leading-relaxed ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
                    {feat.description}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* ACCENTUATED TRUST BADGE */}
      <div className="text-center mt-16 max-w-md mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900/30 border border-slate-800/40 rounded-lg text-[10px] font-mono text-slate-500 font-bold uppercase tracking-wider">
          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
          <span>Full-Stack sandboxed preview active</span>
        </div>
      </div>

    </div>
  );
}
