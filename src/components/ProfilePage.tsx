import React, { useState } from "react";
import { motion } from "motion/react";
import {
  User,
  Target,
  Code,
  FileText,
  Save,
  Check,
  Plus,
  X,
  Sparkles,
  Layers,
  Sliders
} from "lucide-react";

interface ProfilePageProps {
  darkMode: boolean;
  resumeText: string;
  setResumeText: (text: string) => void;
  targetRole: string;
  setTargetRole: (role: string) => void;
  marketSector: string;
  setMarketSector: (sector: string) => void;
  setNotification: (notif: { message: string; type: "success" | "info" } | null) => void;
}

export default function ProfilePage({
  darkMode,
  resumeText,
  setResumeText,
  targetRole,
  setTargetRole,
  marketSector,
  setMarketSector,
  setNotification
}: ProfilePageProps) {
  const [roleInput, setRoleInput] = useState(targetRole);
  const [sectorInput, setSectorInput] = useState(marketSector);
  const [resumeInput, setResumeInput] = useState(resumeText);
  const [isSaving, setIsSaving] = useState(false);

  // Default core skills for the dashboard profile
  const [skills, setSkills] = useState<string[]>([
    "TypeScript", "React", "JavaScript", "HTML/CSS", "Python", "Git", "Node.js"
  ]);
  const [newSkill, setNewSkill] = useState("");

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    if (skills.includes(newSkill.trim())) {
      setNotification({ message: "Skill already exists in your profile list.", type: "info" });
      return;
    }
    setSkills([...skills, newSkill.trim()]);
    setNewSkill("");
    setNotification({ message: "Skill tag added!", type: "success" });
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter(s => s !== skillToRemove));
    setNotification({ message: "Skill tag removed.", type: "success" });
  };

  const handleSaveProfile = () => {
    setIsSaving(true);
    
    // Simulate minor delay for professional feel
    setTimeout(() => {
      setTargetRole(roleInput);
      setMarketSector(sectorInput);
      setResumeText(resumeInput);
      
      // Save user skills in local storage
      localStorage.setItem("skillscope_profile_skills", JSON.stringify(skills));
      localStorage.setItem("skillscope_target_role", roleInput);
      localStorage.setItem("skillscope_market_sector", sectorInput);
      localStorage.setItem("skillscope_resume_text", resumeInput);

      setIsSaving(false);
      setNotification({ message: "Profile credentials updated successfully!", type: "success" });
    }, 600);
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 flex flex-col gap-8">
      {/* Page Title Header */}
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-black tracking-tight">Professional Profile Sandbox</h2>
        <p className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
          Configure your career parameters, technical inventory, and raw resume text.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Side: General Info & Target configs */}
        <div className="md:col-span-1 flex flex-col gap-6">
          <div className={`p-6 rounded-2xl border ${
            darkMode ? "bg-slate-900/60 border-slate-850" : "bg-white border-slate-200 shadow-xs"
          } flex flex-col gap-5`}>
            
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800/10">
              <User className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider">Career Intent</h3>
            </div>

            {/* Target Role */}
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                Target Job Role
              </label>
              <input
                type="text"
                value={roleInput}
                onChange={(e) => setRoleInput(e.target.value)}
                placeholder="e.g. Senior Full Stack Dev"
                className={`px-3 py-2 text-xs rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-medium ${
                  darkMode 
                    ? "bg-slate-950 border-slate-800 text-slate-200 focus:border-slate-750" 
                    : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-300"
                }`}
              />
            </div>

            {/* Market Sector */}
            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">
                Market Sector
              </label>
              <input
                type="text"
                value={sectorInput}
                onChange={(e) => setSectorInput(e.target.value)}
                placeholder="e.g. Enterprise SaaS"
                className={`px-3 py-2 text-xs rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-medium ${
                  darkMode 
                    ? "bg-slate-950 border-slate-800 text-slate-200 focus:border-slate-750" 
                    : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-300"
                }`}
              />
            </div>

            {/* Action Save Button */}
            <button
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="mt-2 w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaving ? (
                <div className="h-3.5 w-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {isSaving ? "Saving..." : "Save Credentials"}
            </button>
          </div>

          {/* Technical Skills Inventory */}
          <div className={`p-6 rounded-2xl border ${
            darkMode ? "bg-slate-900/60 border-slate-850" : "bg-white border-slate-200 shadow-xs"
          } flex flex-col gap-5`}>
            
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800/10">
              <Code className="h-4.5 w-4.5 text-indigo-400" />
              <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider">Skills Inventory</h3>
            </div>

            {/* Current Chips list */}
            <div className="flex flex-wrap gap-1.5 min-h-[50px]">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className={`inline-flex items-center gap-1 pl-2.5 pr-1 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider border ${
                    darkMode
                      ? "bg-slate-950/80 border-slate-800 text-slate-300"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  {skill}
                  <button
                    onClick={() => handleRemoveSkill(skill)}
                    className="h-3.5 w-3.5 rounded-full hover:bg-slate-800/10 dark:hover:bg-white/10 flex items-center justify-center text-slate-500 hover:text-red-400 transition-colors"
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>

            {/* Add New Skill Input Form */}
            <form onSubmit={handleAddSkill} className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add skill tag..."
                className={`px-2.5 py-1.5 text-xs rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-medium grow ${
                  darkMode 
                    ? "bg-slate-950 border-slate-800 text-slate-200 focus:border-slate-750" 
                    : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-300"
                }`}
              />
              <button
                type="submit"
                className="px-3 bg-slate-800 hover:bg-slate-750 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: Raw Resume Text Editor */}
        <div className="md:col-span-2 flex flex-col gap-6">
          <div className={`p-6 rounded-2xl border flex flex-col gap-4 grow ${
            darkMode ? "bg-slate-900/60 border-slate-850" : "bg-white border-slate-200 shadow-xs"
          }`}>
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/10">
              <div className="flex items-center gap-2">
                <FileText className="h-4.5 w-4.5 text-indigo-400" />
                <h3 className="text-xs font-mono font-extrabold uppercase tracking-wider">Raw Resume Workspace</h3>
              </div>
              <span className="text-[10px] font-mono text-slate-500 font-bold">
                {resumeInput.length} characters
              </span>
            </div>

            <p className={`text-[11px] ${darkMode ? "text-slate-400" : "text-slate-600"} leading-relaxed font-medium`}>
              Directly edit your resume details below. The Gemini Match Engine parses this plain text segment to analyze your matching score, track soft skills, and trace missing technologies.
            </p>

            <textarea
              value={resumeInput}
              onChange={(e) => setResumeInput(e.target.value)}
              placeholder="Paste or type your resume details..."
              rows={16}
              className={`w-full p-4 text-xs font-mono rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:border-slate-700 leading-relaxed ${
                darkMode 
                  ? "bg-slate-950 border-slate-800 text-slate-300 focus:border-slate-750" 
                  : "bg-slate-50 border-slate-200 text-slate-700 focus:border-slate-300"
              }`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
