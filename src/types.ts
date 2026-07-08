export interface SkillGap {
  name: string;
  demandLevel: string; // "High" | "Medium" | "Low"
  importance: string;
}

export interface Recommendation {
  title: string;
  type: string; // "Project" | "Course" | "Skill Focus"
  description: string;
  effort: string; // "Short-term" | "Medium-term" | "Long-term"
}

export interface AnalysisResult {
  score: number;
  summary: string;
  matchedSkills: string[];
  missingSkills: SkillGap[];
  recommendations: Recommendation[];
  marketDemandInsights: string;
  suggestedResumeImprovements: string[];
  isMock?: boolean;
}

export interface PredefinedResume {
  id: string;
  name: string;
  role: string;
  sector: string;
  text: string;
}

export interface ArchitectureSection {
  id: string;
  title: string;
  category: "Core" | "Data" | "AI & Workflow" | "Ops & Security" | "Design & Code";
  summary: string;
  details: string; // markdown or detailed text
  codeSnippet?: {
    language: string;
    filename: string;
    code: string;
  };
}
