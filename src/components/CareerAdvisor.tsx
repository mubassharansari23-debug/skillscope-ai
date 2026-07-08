import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Send,
  Sparkles,
  User,
  Compass,
  AlertCircle,
  Briefcase,
  TrendingUp,
  FileText,
  RefreshCw,
  BookOpen,
  ArrowRight,
  HelpCircle
} from "lucide-react";
import { AnalysisResult } from "../types";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface CareerAdvisorProps {
  darkMode: boolean;
  resumeText: string;
  targetRole: string;
  marketSector: string;
  analysisResult: AnalysisResult | null;
  setNotification: (notif: { message: string; type: "success" | "info" } | null) => void;
  setActiveTab: (tab: string) => void;
}

export default function CareerAdvisor({
  darkMode,
  resumeText,
  targetRole,
  marketSector,
  analysisResult,
  setNotification,
  setActiveTab
}: CareerAdvisorProps) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hello! I am your SkillScope Career Advisor. I have loaded your target parameters of **${targetRole || "Senior Developer"}** in **${marketSector || "Tech SaaS"}**. 

I can analyze your resume text and help you:
- **Suggest tailored jobs** that match your background
- **Pinpoint actions to bridge your tech gaps**
- **Optimize your resume bullet points** for modern ATS screens
- **Formulate cover note strategies** for open positions

How would you like to start? Try clicking one of the quick suggestions below.`
    }
  ]);
  const [userInput, setUserInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  // Quick Action Suggestions
  const suggestionChips = [
    { label: "Suggest jobs according to my resume", icon: Briefcase },
    { label: "How can I improve my resume score?", icon: FileText },
    { label: "Which skill gaps should I learn first?", icon: TrendingUp },
    { label: "Draft a pitch for a Senior SaaS Role", icon: Sparkles }
  ];

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isSending) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: textToSend.trim()
    };

    setMessages(prev => [...prev, userMessage]);
    setUserInput("");
    setIsSending(true);

    try {
      // Build conversation history payload
      const historyPayload = [...messages, userMessage].map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      const response = await fetch("/api/advisor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: historyPayload,
          resumeText,
          targetRole,
          marketSector,
          analysisResult
        })
      });

      const contentType = response.headers.get("content-type");
      if (!response.ok) {
        let errorMessage = "Failed to reach Career Advisor API.";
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
        
        const assistantMessage: Message = {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.text || "I was unable to formulate a response. Please try again."
        };

        setMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error("Server returned an unexpected non-JSON response.");
      }
    } catch (error: any) {
      console.error("Chat error:", error);
      setNotification({ message: "Network connection lost. Serving offline simulated suggestions.", type: "info" });
      
      // Local simulated response fallback
      setTimeout(() => {
        const fallbacks: Record<string, string> = {
          jobs: `Based on your resume, I suggest target roles like:
1. **Senior Full-Stack Developer at CloudSync Systems**
2. **SaaS Platform Architect at DataVibe**

Complete your Match Engine analysis or learn Docker to boost your match rating!`,
          resume: "To improve your resume bullet points, try framing accomplishments with high-impact action verbs (e.g., 'Optimized', 'Architected', 'Spearheaded') accompanied by clear metrics and percentage gains.",
          default: "That is an excellent career goal. Bridging key backend technologies and system orchestration patterns will give you the strongest market edge."
        };

        const responseText = textToSend.toLowerCase().includes("job") || textToSend.toLowerCase().includes("suggest")
          ? fallbacks.jobs
          : textToSend.toLowerCase().includes("resume") || textToSend.toLowerCase().includes("improve")
          ? fallbacks.resume
          : fallbacks.default;

        setMessages(prev => [...prev, {
          id: `assistant-fallback-${Date.now()}`,
          role: "assistant",
          content: responseText
        }]);
      }, 800);
    } finally {
      setIsSending(false);
    }
  };

  const handleQuickSuggestion = (label: string) => {
    handleSendMessage(label);
  };

  // Helper function to render text with bold segments and line breaks elegantly
  const renderMessageContent = (content: string) => {
    return content.split("\n").map((line, lineIdx) => {
      // Simple custom markdown parser for bold tokens: **text**
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;

      while ((match = boldRegex.exec(line)) !== null) {
        if (match.index > lastIndex) {
          parts.push(line.substring(lastIndex, match.index));
        }
        parts.push(
          <strong key={match.index} className="text-indigo-400 font-extrabold font-sans">
            {match[1]}
          </strong>
        );
        lastIndex = boldRegex.lastIndex;
      }

      if (lastIndex < line.length) {
        parts.push(line.substring(lastIndex));
      }

      // Check if line is bullet list or heading
      const isBullet = line.trim().startsWith("*") || line.trim().startsWith("-");
      const isNumbered = /^\d+\.\s/.test(line.trim());

      if (isBullet) {
        return (
          <div key={lineIdx} className="pl-4 py-0.5 flex gap-2 items-start text-xs font-medium">
            <span className="text-indigo-500 shrink-0 mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500" />
            <span className="leading-relaxed grow">
              {parts.length > 0 ? parts : line.replace(/^[\*\-]\s*/, "")}
            </span>
          </div>
        );
      }

      if (isNumbered) {
        return (
          <div key={lineIdx} className="pl-2 py-1 flex gap-2 items-start text-xs font-semibold leading-relaxed">
            <span className="text-indigo-400 shrink-0 font-mono text-[10px] uppercase font-black">
              {line.trim().match(/^\d+\./)?.[0]}
            </span>
            <span className="grow">
              {parts.length > 0 ? parts : line.replace(/^\d+\.\s*/, "")}
            </span>
          </div>
        );
      }

      return (
        <p key={lineIdx} className={`text-xs leading-relaxed font-medium min-h-[1.2rem] ${line.trim().startsWith("#") ? "text-sm font-black text-slate-200 mt-2 pb-1 border-b border-slate-800/20" : ""}`}>
          {parts.length > 0 ? parts : line}
        </p>
      );
    });
  };

  const isResumeEmpty = !resumeText.trim();

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 flex flex-col gap-6">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/10 pb-6 shrink-0">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-400 animate-pulse" />
            <h2 className="text-2xl font-black tracking-tight">AI Career Advisor Chat</h2>
          </div>
          <p className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-600"} font-medium`}>
            Consult our expert match engine to transform your target credentials into high-matching applications.
          </p>
        </div>

        {/* Reset Chat button */}
        <button
          onClick={() => {
            setMessages([
              {
                id: "welcome-reset",
                role: "assistant",
                content: `Workspace conversations reset. I have loaded your target parameters of **${targetRole || "Senior Developer"}** in **${marketSector || "Tech SaaS"}**. How can I help you match more successfully today?`
              }
            ]);
            setNotification({ message: "Cleared advisor conversation history.", type: "info" });
          }}
          className={`px-3.5 py-1.5 rounded-xl text-[10px] font-mono font-bold border cursor-pointer hover:bg-slate-850/5 transition-all ${
            darkMode ? "bg-slate-950 border-slate-800 text-slate-300" : "bg-white border-slate-200 text-slate-600 shadow-xs"
          }`}
        >
          Reset Chat
        </button>
      </div>

      {isResumeEmpty && (
        <div className={`p-5 rounded-2xl border flex gap-3.5 items-start ${
          darkMode ? "bg-slate-900/30 border-slate-850 text-slate-300" : "bg-white border-slate-200 text-slate-800 shadow-xs"
        }`}>
          <AlertCircle className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="flex flex-col gap-1 grow">
            <h4 className="text-xs font-mono font-extrabold uppercase tracking-wider text-indigo-400">
              Incomplete Resume Workspace
            </h4>
            <p className="text-xs leading-relaxed font-medium">
              You haven't uploaded or written a resume in your sandbox profile yet. Our AI Career Advisor can still chat, but will deliver far more personalized matches once you configure your profile details.
            </p>
            <button
              onClick={() => setActiveTab("analyzer")}
              className="mt-2.5 self-start px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-[10px] font-mono uppercase tracking-wider rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span>Setup Resume Workspace</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      {/* CHAT DISPLAY CONTAINER */}
      <div className={`flex flex-col rounded-3xl border min-h-[480px] max-h-[580px] ${
        darkMode ? "bg-slate-900/30 border-slate-850" : "bg-white border-slate-200 shadow-sm"
      }`}>
        
        {/* Chat Bubbles Scroll Frame */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5 min-h-0">
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const isAssistant = msg.role === "assistant";
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex gap-3.5 max-w-[85%] ${
                    isAssistant ? "self-start" : "self-end flex-row-reverse"
                  }`}
                >
                  {/* Avatar Icon */}
                  <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border ${
                    isAssistant
                      ? darkMode
                        ? "bg-slate-950 border-slate-800 text-indigo-400"
                        : "bg-slate-100 border-slate-200 text-indigo-500 shadow-xs"
                      : "bg-indigo-600 border-indigo-500 text-white shadow-xs"
                  }`}>
                    {isAssistant ? <Compass className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  </div>

                  {/* Message Bubble */}
                  <div className={`p-4 rounded-2xl flex flex-col gap-2 ${
                    isAssistant
                      ? darkMode
                        ? "bg-slate-900/60 border border-slate-850/60 text-slate-100"
                        : "bg-slate-50 border border-slate-150 text-slate-800 shadow-xs"
                      : "bg-indigo-600 text-white rounded-tr-none"
                  }`}>
                    {/* Role Header label (small) */}
                    <span className={`text-[9px] font-mono font-extrabold uppercase tracking-wider ${
                      isAssistant ? "text-slate-500" : "text-white/60"
                    }`}>
                      {isAssistant ? "AI Advisor" : "Candidate"}
                    </span>

                    {/* Styled Text body */}
                    <div className="flex flex-col gap-2.5 font-sans break-words text-xs">
                      {isAssistant ? renderMessageContent(msg.content) : <p className="leading-relaxed font-semibold">{msg.content}</p>}
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {isSending && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3.5 max-w-[80%] self-start"
              >
                <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 border ${
                  darkMode ? "bg-slate-950 border-slate-800 text-indigo-400" : "bg-slate-100 border-slate-200 text-indigo-500"
                }`}>
                  <Compass className="h-4 w-4 animate-spin" />
                </div>
                <div className={`p-4 rounded-2xl flex items-center gap-1.5 ${
                  darkMode ? "bg-slate-900/60 border border-slate-850/60" : "bg-slate-50 border border-slate-150"
                }`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={chatEndRef} />
        </div>

        {/* Suggestion Chips Row */}
        <div className="px-6 py-2 flex flex-wrap gap-1.5 border-t border-slate-800/5 shrink-0">
          {suggestionChips.map((chip, index) => {
            const IconComponent = chip.icon;
            return (
              <button
                key={index}
                onClick={() => handleQuickSuggestion(chip.label)}
                disabled={isSending}
                className={`px-3 py-1.5 rounded-xl border text-[10px] font-sans font-semibold flex items-center gap-1.5 transition-all cursor-pointer select-none ${
                  darkMode
                    ? "bg-slate-950/80 border-slate-850 hover:border-slate-800 text-slate-300 hover:text-white"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700 hover:text-slate-900"
                }`}
              >
                <IconComponent className="h-3 w-3 text-indigo-400" />
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {/* Message input footer */}
        <div className="p-4 border-t border-slate-850 bg-slate-950/20 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(userInput);
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder="Ask about resume updates, key interview tips, or job opening details..."
              disabled={isSending}
              className={`flex-1 px-4 py-3 text-xs rounded-xl border focus:outline-hidden focus:ring-1 focus:ring-indigo-500 font-medium ${
                darkMode
                  ? "bg-slate-950 border-slate-800 text-slate-200 focus:border-slate-750 placeholder-slate-600"
                  : "bg-slate-50 border-slate-200 text-slate-800 focus:border-slate-300 placeholder-slate-400"
              }`}
            />
            
            <button
              type="submit"
              disabled={isSending || !userInput.trim()}
              className="px-4.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800/80 text-white rounded-xl transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
