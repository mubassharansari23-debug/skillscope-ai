import { createRequire } from "module";
import express from "express";
import path from "path";
import multer from "multer";
import * as pdfImport from "pdf-parse";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

// Load environment variables (e.g., GEMINI_API_KEY)
dotenv.config();

// Robustly resolve the pdf-parse function across ES Modules / CommonJS environments
let pdf: any = null;
try {
  if (typeof require !== "undefined") {
    // We are in a CommonJS environment (production bundle)
    pdf = require("pdf-parse");
  } else {
    // We are in an ES Modules environment (development/tsx)
    const requireCjs = createRequire(import.meta.url);
    pdf = requireCjs("pdf-parse");
  }
} catch (err) {
  console.error("[pdf-parse] Standard loading failed, trying fallback from namespace:", err);
  pdf = (pdfImport as any).default || pdfImport;
}

// Ensure pdf is resolved to a callable function if it was wrapped or transpiled
if (pdf && typeof pdf !== "function") {
  if (typeof pdf.default === "function") {
    pdf = pdf.default;
  } else if (pdf.default && typeof pdf.default.default === "function") {
    pdf = pdf.default.default;
  }
}

console.log("[pdf-parse] Successfully resolved pdf function. Type:", typeof pdf);

// Unified text extraction helper that supports both classical and modern class-based pdf-parse interfaces
async function extractPdfText(buffer: Buffer): Promise<string> {
  const fontsPath = path.join(process.cwd(), "node_modules/pdfjs-dist/standard_fonts/");
  const options = { standardFontDataUrl: fontsPath };

  // 1. Try using PDFParse class if available (for modern, transpiled or modular pdf-parse)
  const PDFParseClass = (pdfImport as any).PDFParse || (pdfImport as any).default?.PDFParse || (pdf as any)?.PDFParse;
  if (PDFParseClass) {
    try {
      console.log("[pdf-parse] Attempting text extraction via PDFParse class...");
      const parser = new PDFParseClass({
        data: new Uint8Array(buffer),
        standardFontDataUrl: fontsPath
      });
      const result = await parser.getText();
      if (result && typeof result.text === "string") {
        return result.text;
      }
    } catch (err: any) {
      console.warn("[pdf-parse] Class-based extraction attempt failed:", err.message);
    }
  }

  // 2. Try using the resolved functional pdf-parse (for classical pdf-parse)
  if (pdf && typeof pdf === "function") {
    try {
      console.log("[pdf-parse] Attempting text extraction via resolved function...");
      const result = await pdf(buffer, options);
      if (result && typeof result.text === "string") {
        return result.text;
      }
    } catch (err: any) {
      console.warn("[pdf-parse] Classic function-based extraction attempt failed:", err.message);
    }
  }

  // 3. Last-ditch effort: direct default namespace invocation
  const directDefault = (pdfImport as any).default;
  if (directDefault && typeof directDefault === "function") {
    try {
      console.log("[pdf-parse] Attempting text extraction via direct default function...");
      const result = await directDefault(buffer, options);
      if (result && typeof result.text === "string") {
        return result.text;
      }
    } catch (err: any) {
      console.warn("[pdf-parse] Direct default extraction attempt failed:", err.message);
    }
  }

  throw new Error("No compatible PDF parsing method (class or function) succeeded in extracting text.");
}

const app = express();
const PORT = 3000;

// Middleware configurations
app.use(express.json());

// In-memory Multer file storage to avoid disk pollution
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// Lazy-loaded Gemini API client initialization helper
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      aiClient = new GoogleGenAI({ apiKey });
    }
  }
  return aiClient;
}

// ============================================================================
// GEMINI JSON RESPONSE SCHEMAS
// ============================================================================

const resumeAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.NUMBER,
      description: "Overall Resume Match Score between 0 and 100"
    },
    summary: {
      type: Type.STRING,
      description: "Professional summary of compatibility and main gaps (1-2 sentences)"
    },
    matchedSkills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of candidate's technical skills found in resume"
    },
    missingSkills: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Name of missing critical skill" },
          demandLevel: { 
            type: Type.STRING, 
            description: "The demand level for this skill: High, Medium, or Low" 
          },
          importance: { type: Type.STRING, description: "Short description of why this skill is needed" }
        },
        required: ["name", "demandLevel", "importance"]
      },
      description: "Exactly 2-4 key technical/soft skills missing for this role"
    },
    recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: "The title of the recommendation" },
          type: { 
            type: Type.STRING, 
            description: "The type of recommendation: Project, Course, or Skill Focus" 
          },
          description: { type: Type.STRING, description: "Detailed description" },
          effort: { type: Type.STRING, description: "Estimated effort (e.g. Short-term (1 week), Medium-term (3 weeks))" }
        },
        required: ["title", "type", "description", "effort"]
      },
      description: "2-3 specific learning actions"
    },
    marketDemandInsights: {
      type: Type.STRING,
      description: "Brief paragraph on current market trend for this role"
    },
    suggestedResumeImprovements: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Exactly 3 bullet points to optimize their resume text"
    }
  },
  required: [
    "score",
    "summary",
    "matchedSkills",
    "missingSkills",
    "recommendations",
    "marketDemandInsights",
    "suggestedResumeImprovements"
  ]
};

const roadmapSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Roadmap Title" },
    summary: { type: Type.STRING, description: "High-level outcome summary" },
    phases: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING, description: "Phase Name (e.g., Phase 1: ...)" },
          objective: { type: Type.STRING, description: "What the candidate will achieve" },
          duration: { type: Type.STRING, description: "Time required (e.g., 2 weeks)" },
          tasks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "List of 2-3 specific, hands-on tasks to complete"
          }
        },
        required: ["phase", "objective", "duration", "tasks"]
      }
    }
  },
  required: ["title", "summary", "phases"]
};

const jobsMatchSchema = {
  type: Type.OBJECT,
  properties: {
    jobs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "e.g. job-1, job-2, job-3" },
          title: { type: Type.STRING, description: "Job title" },
          company: { type: Type.STRING, description: "Company name" },
          logoBg: { type: Type.STRING, description: "Tailwind bg class e.g. bg-purple-600, bg-indigo-600, bg-emerald-600, bg-amber-600" },
          location: { type: Type.STRING, description: "Location e.g. San Francisco, CA or Remote (US)" },
          type: { 
            type: Type.STRING, 
            description: "The job type: Full-time, Contract, Remote, or Hybrid" 
          },
          salaryRange: { type: Type.STRING, description: "e.g. $130k - $160k" },
          matchPercentage: { type: Type.NUMBER, description: "calculated score (40 to 100)" },
          explanation: { type: Type.STRING, description: "markdown explanation highlighting why candidate matches" },
          missingSkills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "1-3 technologies missing from candidate list"
          },
          requiredSkills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "4-6 key technologies"
          },
          description: { type: Type.STRING, description: "brief paragraph summarizing position purpose" },
          responsibilities: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "exactly 3 bulleted key tasks"
          }
        },
        required: [
          "id",
          "title",
          "company",
          "logoBg",
          "location",
          "type",
          "salaryRange",
          "matchPercentage",
          "explanation",
          "missingSkills",
          "requiredSkills",
          "description",
          "responsibilities"
        ]
      }
    }
  },
  required: ["jobs"]
};

// Robust helper to clean and parse JSON responses from Gemini, preventing crash on syntax errors
function cleanAndParseJSON(rawText: string): any {
  let cleaned = rawText.trim();
  
  // Strip markdown code blocks if present
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "");
    cleaned = cleaned.replace(/\s*```$/, "");
  }
  
  cleaned = cleaned.trim();
  
  try {
    return JSON.parse(cleaned);
  } catch (err: any) {
    console.warn("[JSON Clean] Direct parse failed, attempting regex cleanup...", err.message);
    try {
      // Remove trailing commas in objects or arrays
      let repaired = cleaned
        .replace(/,\s*([\]}])/g, "$1") 
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, ""); 
      
      return JSON.parse(repaired);
    } catch (innerErr: any) {
      console.error("[JSON Clean] Regex cleanup failed to produce valid JSON:", innerErr.message);
      throw new Error(`Failed to parse response as JSON. Original error: ${err.message}. Content: ${cleaned.substring(0, 200)}...`);
    }
  }
}

// ============================================================================
// API ROUTES
// ============================================================================

// 1. Health Status API
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    geminiKeyConfigured: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
  });
});

// 2. PDF Resume Text Extraction Route
app.post("/api/resume/extract", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "NoFile", message: "Please upload a valid PDF file." });
    }

    // Parse the PDF buffer using our robust helper
    const extractedText = await extractPdfText(req.file.buffer);

    if (!extractedText.trim()) {
      return res.status(422).json({
        error: "EmptyText",
        message: "Could not extract any readable text from the uploaded PDF. Please make sure it is not a scanned image."
      });
    }

    res.json({ text: extractedText.trim() });
  } catch (error: any) {
    console.error("PDF extraction failed:", error);
    res.status(500).json({ error: "ExtractionFailed", message: error.message || "Failed to extract text from PDF." });
  }
});

// 3. Core Gemini Resume Analyzer API
app.post("/api/resume/analyze", async (req, res) => {
  const { resumeText, targetRole, marketSector, jobDescription } = req.body;

  if (!resumeText) {
    return res.status(400).json({ error: "MissingInput", message: "Resume text is required for analysis." });
  }

  const role = targetRole || "AI Engineer";
  const sector = marketSector || "Enterprise SaaS";

  // Structured Fallback Generator in case Gemini is not configured or fails
  const calculateSimulatedAnalysis = () => {
    const textLower = resumeText.toLowerCase();
    
    // Dynamically check matching credentials to make mock feels incredibly realistic
    let score = 65;
    const matchedSkills = ["React", "TypeScript", "JavaScript", "HTML/CSS", "Git"];
    
    if (textLower.includes("python")) {
      matchedSkills.push("Python");
      score += 7;
    }
    if (textLower.includes("node")) {
      matchedSkills.push("Node.js");
      score += 5;
    }
    if (textLower.includes("docker")) {
      matchedSkills.push("Docker");
      score += 5;
    }
    if (textLower.includes("fastapi")) {
      matchedSkills.push("FastAPI");
      score += 8;
    }

    const missingSkills = [
      { name: "FastAPI", demandLevel: "High", importance: "Crucial for modern high-performance microservices and AI-orchestrated endpoints." },
      { name: "Docker & Kubernetes", demandLevel: "High", importance: "Standard cloud containerization and scalable deployment required by modern SaaS teams." },
      { name: "Redis Caching", demandLevel: "Medium", importance: "Essential to prevent database bottlenecks and manage sessions under high request volumes." }
    ].filter(s => !textLower.includes(s.name.toLowerCase().split(" ")[0]));

    const recommendations = [
      {
        title: "Build a Containerized FastAPI microservice",
        type: "Project",
        description: "Develop an asynchronous Python API that connects with Redis and wrap it in a lightweight Docker container to handle live data ingestion.",
        effort: "Short-term (1-2 weeks)"
      },
      {
        title: "Docker Certified Associate Curriculum",
        type: "Course",
        description: "Complete formal containerization modules to master multi-stage builds and production networks.",
        effort: "Medium-term (2-4 weeks)"
      }
    ];

    const marketDemandInsights = `The ${sector} sector is currently witnessing massive structural upgrades. Engineering teams are transitioning away from monolithic structures toward containerized microservices. Modern SaaS architectures heavily favor high-performance asynchronous frameworks like FastAPI paired with Redis for low-latency memory caching, ensuring high scalability and reliability.`;

    const suggestedResumeImprovements = [
      "Incorporate specific quantifiable achievements, such as 'Optimized backend database performance, scaling server response times by 30% using caching layers'.",
      "Tailor your profile summary to mention Cloud-Native and asynchronous API concepts, directly aligning with current ATS parsing algorithms.",
      "Add a dedicated 'Infrastructure & Cloud' section to clearly list Docker, AWS services, and pipeline automation tools."
    ];

    return {
      score: Math.min(95, Math.max(45, score)),
      summary: `Your resume demonstrates solid fundamentals in client-side web technologies like ${matchedSkills.slice(0, 3).join(", ")}, but lacks exposure to the backend microservices, API engineering, and containerization stack (FastAPI, Redis, Docker) demanded by elite SaaS engineering teams.`,
      matchedSkills,
      missingSkills,
      recommendations,
      marketDemandInsights,
      suggestedResumeImprovements,
      isMock: true
    };
  };

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.json(calculateSimulatedAnalysis());
    }

    const prompt = `
Analyze the candidate's resume for compatibility with the Target Role: "${role}" in the Market Sector: "${sector}".
${jobDescription ? `Specific Target Job Description: "${jobDescription}"` : ""}

Candidate Resume Text:
"""
${resumeText}
"""

Please analyze and return a raw JSON object matching this exact typescript structure:
{
  "score": number, // Overall Resume Match Score between 0 and 100
  "summary": string, // Professional summary of compatibility and main gaps (1-2 sentences)
  "matchedSkills": string[], // List of candidate's technical skills found in resume
  "missingSkills": Array<{
    "name": string, // Name of missing critical skill
    "demandLevel": "High" | "Medium" | "Low",
    "importance": string // Short description of why this skill is needed
  }>, // Exactly 2-4 key technical/soft skills missing for this role
  "recommendations": Array<{
    "title": string,
    "type": "Project" | "Course" | "Skill Focus",
    "description": string,
    "effort": string // e.g. "Short-term (1 week)", "Medium-term (3 weeks)"
  }>, // 2-3 specific learning actions
  "marketDemandInsights": string, // Brief paragraph on current market trend for this role
  "suggestedResumeImprovements": string[] // Exactly 3 bullet points to optimize their resume text
}

Do NOT wrap the JSON with markdown formatting like \`\`\`json. Return pure JSON text only.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: resumeAnalysisSchema
      }
    });

    const parsed = cleanAndParseJSON(response.text || "");
    res.json({ ...parsed, isMock: false });
  } catch (error: any) {
    console.warn("Gemini Analysis failed, falling back to simulated analysis:", error.message);
    res.json(calculateSimulatedAnalysis());
  }
});

// 4. Learning Roadmap Generator Route
app.post("/api/roadmap/generate", async (req, res) => {
  const { specialization, currentSkills, missingSkills } = req.body;

  const fallbackRoadmap = () => {
    return {
      title: `${specialization || "Full Stack"} Transition Path`,
      summary: `A guided structured transition curriculum designed to bridge your current background in ${currentSkills?.slice(0, 3).join(", ") || "software"} into a robust state of ${specialization || "Modern Full Stack Developer"}.`,
      phases: [
        {
          phase: "Phase 1: Asynchronous Backend Fundamentals",
          objective: "Develop robust, high-performance API endpoints and structured route parameters.",
          duration: "2 weeks",
          tasks: [
            "Implement asynchronous route handlers using FastAPI and construct interactive Swagger APIs.",
            "Design Pydantic schema validation layers for request bodies and enforce strict type checking."
          ]
        },
        {
          phase: "Phase 2: Local Containerization & Isolated Networks",
          objective: "Build reproducible microservices and package models cleanly inside virtual runtimes.",
          duration: "2 weeks",
          tasks: [
            "Compose a multi-stage Dockerfile that compiles resources and trims down container footprints.",
            "Establish Docker Compose networks to orchestrate communication between local web apps and databases."
          ]
        },
        {
          phase: "Phase 3: High-Performance Cache-Aside Integrations",
          objective: "Optimize extraction metrics and establish scalable low-latency state caches.",
          duration: "1 week",
          tasks: [
            "Configure Redis connection pool gateways inside FastAPI and map keys with explicit time-to-live triggers.",
            "Write robust unit tests to verify cache hits and error-free fallback routing."
          ]
        }
      ]
    };
  };

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.json(fallbackRoadmap());
    }

    const prompt = `
Create a step-by-step career transition learning roadmap for a student transitioning to: "${specialization || "AI Engineer"}".
Candidate Current Skills: [${(currentSkills || []).join(", ")}]
Identified Skills Gaps: [${(missingSkills || []).join(", ")}]

Generate exactly 3 progressive phases. Return a raw JSON object of this structure:
{
  "title": string, // Roadmap Title
  "summary": string, // High-level outcome summary
  "phases": Array<{
    "phase": string, // Phase Name (e.g., "Phase 1: ...")
    "objective": string, // What the candidate will achieve
    "duration": string, // Time required (e.g., "2 weeks")
    "tasks": string[] // List of 2-3 specific, hands-on tasks to complete
  }>
}

Do NOT use markdown tags. Return pure JSON text.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: roadmapSchema
      }
    });

    const parsed = cleanAndParseJSON(response.text || "");
    res.json(parsed);
  } catch (error: any) {
    console.warn("Gemini Roadmap generation failed, using high-fidelity fallback:", error.message);
    res.json(fallbackRoadmap());
  }
});

// 5. Job Matching Route
app.post("/api/jobs/match", async (req, res) => {
  const { role, skills } = req.body;

  const inputRole = role || "Software Engineer";
  const inputSkills = skills && skills.length > 0 ? skills : ["React", "TypeScript", "Node.js"];

  const calculateSimulatedJobs = () => {
    const companies = [
      { name: "NeuroLabs AI", industry: "Artificial Intelligence", logoBg: "bg-purple-600" },
      { name: "SaaSify Flow", industry: "Cloud Software", logoBg: "bg-indigo-600" },
      { name: "DevCore Systems", industry: "Systems Engineering", logoBg: "bg-emerald-600" },
      { name: "Apex FinTech", industry: "Financial Tech", logoBg: "bg-amber-600" },
      { name: "HealthSphere", industry: "Digital Health", logoBg: "bg-rose-600" }
    ];

    const templates = [
      {
        title: `${inputRole}`,
        company: "NeuroLabs AI",
        location: "Remote (US)",
        type: "Remote" as const,
        baseSalary: 145000,
        reqSkills: [...inputSkills.slice(0, 3), "FastAPI", "Docker", "AWS"],
        description: "Join our backend product team to build high-performance API endpoints and user interface frameworks connecting modern full-stack views with state-of-the-art models.",
        responsibilities: [
          "Design and scale fast RESTful microservices using Python and FastAPI.",
          "Ensure secure connection pathways and low-latency response cycles.",
          "Collaborate with developers to deploy lightweight Dockerized applications."
        ]
      },
      {
        title: `Senior ${inputRole}`,
        company: "SaaSify Flow",
        location: "San Francisco, CA",
        type: "Hybrid" as const,
        baseSalary: 165000,
        reqSkills: [...inputSkills, "Docker", "Kubernetes", "AWS"],
        description: "Scale our workspace suite system. We are looking for a software architect to build reliable backends and highly responsive dashboards.",
        responsibilities: [
          "Lead the visual redesign of our analytical dashboards.",
          "Maintain strict code testing standards using automation pipelines.",
          "Implement Docker containerization standards across all distributed nodes."
        ]
      },
      {
        title: `Full Stack Developer`,
        company: "Apex FinTech",
        location: "New York, NY",
        type: "Full-time" as const,
        baseSalary: 135000,
        reqSkills: ["React", "TypeScript", "Node.js", "PostgreSQL", ...inputSkills],
        description: "Build checkout components and transactions logs for our digital processing systems. High emphasis on secure tokens and reliable state management.",
        responsibilities: [
          "Implement responsive analytical widgets using React and Tailwind.",
          "Optimize SQL query speeds and structure clean schemas.",
          "Maintain authorization parameters across our client views."
        ]
      }
    ];

    return templates.map((tpl, idx) => {
      const compInfo = companies[idx % companies.length];
      const matched = tpl.reqSkills.filter(s => inputSkills.map((x: string) => x.toLowerCase()).includes(s.toLowerCase()));
      const missing = tpl.reqSkills.filter(s => !inputSkills.map((x: string) => x.toLowerCase()).includes(s.toLowerCase()));
      const matchPct = Math.round(65 + (matched.length / tpl.reqSkills.length) * 30);

      return {
        id: `job-${idx + 1}`,
        title: tpl.title,
        company: compInfo.name,
        logoBg: compInfo.logoBg,
        location: tpl.location,
        type: tpl.type,
        salaryRange: `$${(tpl.baseSalary * 0.9 / 1000).toFixed(0)}k - $${(tpl.baseSalary * 1.15 / 1000).toFixed(0)}k`,
        matchPercentage: Math.min(98, Math.max(45, matchPct)),
        explanation: `Your technical background matches key portions of this role's requirements. Your experience with **${matched.slice(0, 3).join(", ")}** directly satisfies their primary system goals.`,
        missingSkills: missing.slice(0, 3),
        requiredSkills: tpl.reqSkills,
        description: tpl.description,
        responsibilities: tpl.responsibilities
      };
    });
  };

  try {
    const ai = getGeminiClient();
    if (!ai) {
      return res.json({ jobs: calculateSimulatedJobs(), isMock: true });
    }

    const prompt = `
Generate an array of exactly 3 realistic job postings that match the candidate's target role and skills list.
Target Role: "${inputRole}"
Candidate Skills Stack: [${inputSkills.join(", ")}]

Return a raw JSON object matching this structure:
{
  "jobs": Array<{
    "id": string, // e.g. "job-1"
    "title": string,
    "company": string,
    "logoBg": string, // tailwind bg class e.g. "bg-purple-600"
    "location": string,
    "type": "Full-time" | "Contract" | "Remote" | "Hybrid",
    "salaryRange": string, // e.g. "$130k - $160k"
    "matchPercentage": number, // calculated score (40 to 100)
    "explanation": string, // markdown bold explanations of matched skills
    "missingSkills": string[], // 1-3 technologies missing from candidate list
    "requiredSkills": string[], // 4-6 key technologies
    "description": string, // brief paragraph summarizing position purpose
    "responsibilities": string[] // exactly 3 bulleted key tasks
  }>
}

Do NOT use code block markdown. Return pure JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: jobsMatchSchema
      }
    });

    const parsed = cleanAndParseJSON(response.text || "");
    res.json({ jobs: parsed.jobs || [], isMock: false });
  } catch (error: any) {
    console.warn("Gemini Job Matching failed, serving simulated calculations:", error.message);
    res.json({ jobs: calculateSimulatedJobs(), isMock: true });
  }
});

// 5. AI Career Advisor Chatbot API
app.post("/api/advisor/chat", async (req, res) => {
  const { messages, resumeText, targetRole, marketSector, analysisResult } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "MissingInput", message: "Messages list is required." });
  }

  const role = targetRole || "Senior Full Stack Dev";
  const sector = marketSector || "Enterprise SaaS";
  const resume = resumeText || "No resume text provided yet.";
  
  // Format analyzed skills & gaps context
  const matchedList = analysisResult?.matchedSkills?.join(", ") || "None";
  const missingList = analysisResult?.missingSkills?.map((s: any) => `${s.name} (${s.demandLevel} Gap: ${s.importance})`).join("; ") || "None";
  const overallScore = analysisResult?.score || "N/A";

  const systemInstruction = `You are SkillScope AI, an expert Executive Career Advisor and Job Strategist. 
You are speaking to a candidate who wants to transition to or advance in the role of "${role}" within the "${sector}" sector.

Candidate Profile Context:
- Resume Segment: ${resume.substring(0, 3000)}
- Overall Score: ${overallScore}% Match
- Matched Skills: ${matchedList}
- Identified Tech Gaps: ${missingList}

Your role is to guide the user with supportive, direct, and actionable advice. 
When the user asks for job suggestions or career pathways, provide concrete job descriptions, company types (such as enterprise SaaS or early-stage startups), and what skill/resume modifications are needed to land them.
Speak in a professional, concise, encouraging, and highly specific manner. Do not use generic filler.`;

  // Fallback simulator for chatbot
  const getSimulatedResponse = (userMsg: string) => {
    const msgLower = userMsg.toLowerCase();
    if (msgLower.includes("suggest") || msgLower.includes("job") || msgLower.includes("position") || msgLower.includes("openings") || msgLower.includes("work") || msgLower.includes("career")) {
      return `Based on your resume and target of **${role}** in **${sector}**, here are 3 tailored job recommendations you should target:

1. **Senior Full-Stack Engineer at CloudSync Solutions (Enterprise SaaS)**
   * **Why it fits:** Your experience with React and TypeScript matches their frontend stack.
   * **The Gap:** They require Docker container orchestration and API routing, which are currently skill gaps for you.
   * **Strategy:** Highlight any deployment experience on your resume or complete a Docker-based full-stack project.

2. **SaaS Platform Developer at DataVibe (Hybrid, SF/Remote)**
   * **Why it fits:** They need robust UI/UX builders with strong state management skills, which aligns with your React and state history inventory.
   * **The Gap:** Missing experience with Redis and microservice scaling.
   * **Strategy:** Learn key-value store architecture or leverage your database profile.

3. **Software Engineer II at FinFlow systems (Financial Technology)**
   * **Why it fits:** Strong Javascript/Typescript core and collaborative background.
   * **The Gap:** Financial transaction auditing.

What specific aspect of these roles would you like to explore further? Or would you like to work on a cover note strategy for one of them?`;
    }

    if (msgLower.includes("skills") || msgLower.includes("gap") || msgLower.includes("missing") || msgLower.includes("learn") || msgLower.includes("tech")) {
      return `To position yourself as a prime candidate for **${role}**, bridging your tech gaps is critical. 

Here are my recommended priorities:
1. **Docker Containerization**: This is requested in over 85% of **${sector}** job specs. Learn how to wrap your React/Node stacks in containers.
2. **Kubernetes/AWS**: Deploying your containers securely.
3. **TypeScript Optimization**: Dive deeper into advanced utility types and state-machine pattern modeling.

Would you like a step-by-step learning schedule or a micro-project idea for any of these?`;
    }

    if (msgLower.includes("resume") || msgLower.includes("improve") || msgLower.includes("fix") || msgLower.includes("ats")) {
      return `Your current resume match score is at **${overallScore}%**. To boost this above 85% for ATS screens, make these structural updates:

1. **Lead with Metrics**: Instead of "built features", use "Architected core state management module using React and TypeScript, reducing client latency by 18%."
2. **Add Missing Skills**: Even if you are just starting, add a "Familiar/Learning" subsection to list Docker, FastAPI, or similar technologies.
3. **Format Alignment**: Ensure your target role "**${role}**" is explicitly written in your summary or title.

Would you like me to help rewrite a specific bullet point from your resume?`;
    }

    return `Hello! I'm your AI Career Advisor. Based on your profile as an aspiring **${role}** in the **${sector}** sector, I can help you:
- **Suggest tailored jobs** that align with your current skills
- **Create strategies to bridge your skill gaps** (e.g. Docker, AWS, etc.)
- **Optimize your resume** to raise your match score of **${overallScore}%**
- **Draft tailored cover letters or interview prep**

What can I assist you with today?`;
  };

  try {
    const ai = getGeminiClient();
    if (!ai) {
      const lastMessage = messages[messages.length - 1]?.content || "";
      return res.json({ text: getSimulatedResponse(lastMessage), isMock: true });
    }

    // Format messages for @google/genai contents
    const contents = messages.map(msg => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    res.json({ text: response.text || "I apologize, but I couldn't formulate a response. Please try again.", isMock: false });
  } catch (error: any) {
    console.warn("Gemini Advisor Chat failed, serving simulated fallback:", error.message);
    const lastMessage = messages[messages.length - 1]?.content || "";
    res.json({ text: getSimulatedResponse(lastMessage), isMock: true });
  }
});


// ============================================================================
// PRODUCTION BUILD & DEV STATIC CLIENT ROUTING
// ============================================================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully started and running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
