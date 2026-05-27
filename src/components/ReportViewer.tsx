import React, { useState } from "react";
import { TestPlan, Session, AIReport } from "../types";
import { Sparkles, AlertCircle, TrendingUp, Trophy, ArrowRight, Ban, Settings, Check, HelpCircle, BadgeAlert, RefreshCw, BarChart2, Plus, Download, FileText, ChevronRight } from "lucide-react";

interface ReportViewerProps {
  plan: TestPlan;
  sessions: Session[];
}

export default function ReportViewer({ plan, sessions }: ReportViewerProps) {
  const [aiReport, setAiReport] = useState<AIReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const completedSessions = sessions.filter(s => s.planId === plan.id);
  const totalCompleted = completedSessions.length;

  // Manual Calculations
  const averageSus = totalCompleted > 0
    ? Math.round(completedSessions.reduce((acc, s) => acc + s.susScore, 0) / totalCompleted)
    : 0;

  // Detailed calculations of completion rate
  let totalTasksAttempted = 0;
  let totalTasksSucceeded = 0;
  completedSessions.forEach(s => {
    s.taskResults.forEach(tr => {
      totalTasksAttempted++;
      if (tr.status === "success") {
        totalTasksSucceeded++;
      }
    });
  });

  const completionRate = totalTasksAttempted > 0
    ? Math.round((totalTasksSucceeded / totalTasksAttempted) * 100)
    : 0;

  // High level highlights & challenges
  const allPositives = completedSessions.flatMap(s => s.positives).filter(s => s.trim() !== "");
  const allPainpoints = completedSessions.flatMap(s => s.painPoints).filter(s => s.trim() !== "");

  // Generate Report with Gemini Client
  const handleGenerateAiReport = async () => {
    if (totalCompleted === 0) {
      setError("At least one completed usability testing session is required to perform report synthesis.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/generate-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          sessions: completedSessions
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to compile usability report.");
      }

      const reportData = await response.json();
      setAiReport(reportData);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during report synthesis.");
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (sev: string) => {
    switch (sev.toLowerCase()) {
      case "critical":
        return "bg-red-50 text-red-700 border-red-200";
      case "major":
        return "bg-amber-50 text-amber-700 border-amber-200";
      default:
        return "bg-blue-50 text-blue-700 border-blue-200";
    }
  };

  const getSusAdjective = (score: number) => {
    if (score >= 85) return { adj: "Excellent", col: "text-emerald-700 bg-emerald-50" };
    if (score >= 73) return { adj: "Good", col: "text-teal-700 bg-teal-50" };
    if (score >= 68) return { adj: "Average", col: "text-blue-700 bg-blue-50" };
    if (score >= 51) return { adj: "Poor", col: "text-amber-700 bg-amber-50" };
    return { adj: "Failing", col: "text-red-700 bg-red-50" };
  };

  const handleExportCsv = () => {
    // Generate simple data CSV mock trigger
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Participant,Date,SUS Score,Success Rate,Observations\r\n";
    
    completedSessions.forEach(s => {
      const sSuccessCount = s.taskResults.filter(tr => tr.status === 'success').length;
      const sSuccessRate = s.taskResults.length > 0 ? Math.round((sSuccessCount / s.taskResults.length) * 100) : 0;
      const cleanNotes = s.overallNotes.replace(/,/g, ";");
      csvContent += `"${s.participantName}","${s.date}",${s.susScore},"${sSuccessRate}%","${cleanNotes}"\r\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Usability_Report_${plan.title.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-fade-in" id="report-view-panel">
      
      {/* Metric Quick view banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Plan Completion rate</span>
            <p className="text-3xl font-extrabold text-gray-900 font-sans tracking-tight">{completionRate}%</p>
            <p className="text-[11px] text-gray-500">Across {totalTasksAttempted} tasks attempted</p>
          </div>
          <div className={`p-3 rounded-xl bg-indigo-50 text-indigo-600`}>
            <BarChart2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Average System Usability</span>
            <div className="flex items-baseline space-x-1.5">
              <span className="text-3xl font-extrabold text-gray-900 font-sans tracking-tight">{averageSus}</span>
              <span className="text-xs text-gray-500">/ 100 max</span>
            </div>
            {totalCompleted > 0 && (
              <span className={`inline-block px-2 py-0.25 text-[10px] rounded font-semibold mt-1 ${getSusAdjective(averageSus).col}`}>
                Grade adjective: {getSusAdjective(averageSus).adj}
              </span>
            )}
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
            <Trophy className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Completed Sessions</span>
            <p className="text-3xl font-extrabold text-gray-900 font-sans tracking-tight">{totalCompleted}</p>
            <p className="text-[11px] text-gray-500">Target: Minimum 2-3 users</p>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Primary Report Core Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Session lists / manual transcripts */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-gray-50 pb-3">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">Included User Logs</h3>
              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                {totalCompleted} Session{totalCompleted !== 1 ? 's' : ''}
              </span>
            </div>

            {totalCompleted === 0 ? (
              <div className="text-center py-10 space-y-3">
                <p className="text-xs text-gray-400 italic">No completed sessions recorded for this plan yet.</p>
                <p className="text-[11px] text-gray-400 max-w-xs mx-auto">Please select the 'Run Sessions' tab to moderate and simulated sessions before compiling statistics.</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
                {completedSessions.map(s => {
                  const successfulCount = s.taskResults.filter(tr => tr.status === 'success').length;
                  return (
                    <div key={s.id} className="p-4 border border-gray-100 rounded-xl hover:bg-gray-50 bg-white space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-800">{s.participantName}</span>
                        <span className="font-mono text-[10px] text-gray-400">{s.date}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-gray-500">
                        <span>SUS Score: <span className="font-semibold text-gray-800">{s.susScore}</span></span>
                        <span>Succeeded: <span className="font-semibold text-gray-800">{successfulCount}/{s.taskResults.length}</span></span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {totalCompleted > 0 && (
              <div className="pt-2">
                <button
                  onClick={handleExportCsv}
                  className="w-full py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 font-bold text-xs rounded-xl inline-flex items-center justify-center space-x-1.5 transition"
                  id="btn-export-csv"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Session Data CSV</span>
                </button>
              </div>
            )}
          </div>

          {/* Qualitative highlights card */}
          {totalCompleted > 0 && (
            <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-xs space-y-5">
              <h3 className="text-sm font-bold text-gray-900 border-b border-gray-50 pb-3 uppercase tracking-wide">Consolidated Raw Feedback</h3>
              
              <div className="space-y-4">
                {/* Positives lists */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Qualitative Appreciations</p>
                  {allPositives.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">None logged.</p>
                  ) : (
                    allPositives.map((p, idx) => (
                      <div key={idx} className="flex items-start space-x-2 p-2 rounded-lg bg-emerald-50/30 text-xs">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="text-gray-700">{p}</span>
                      </div>
                    ))
                  )}
                </div>

                {/* Challenges lists */}
                <div className="space-y-2 pt-2 border-t border-gray-50">
                  <p className="text-[11px] font-bold text-red-700 uppercase tracking-wider">Usability Painpoints</p>
                  {allPainpoints.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">None logged.</p>
                  ) : (
                    allPainpoints.map((p, idx) => (
                      <div key={idx} className="flex items-start space-x-2 p-2 rounded-lg bg-red-50/30 text-xs">
                        <Ban className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                        <span className="text-gray-700">{p}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Main Report Output */}
        <div className="lg:col-span-8 space-y-8">
          
          <div className="bg-white border border-gray-100 rounded-2xl p-8 shadow-xs min-h-[420px] flex flex-col justify-between">
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl flex items-start space-x-2.5 text-xs" id="report-error-indicators">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {!aiReport ? (
              /* BEFORE GENERATED STATE */
              <div className="my-auto text-center max-w-md mx-auto space-y-5 py-8" id="empty-report-prompter">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                  <Sparkles className="w-8 h-8 text-indigo-500 animate-pulse" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-gray-900 tracking-tight">AI Usability Report & Recommendations</h3>
                  <p className="text-sm text-gray-500">
                    Let Gemini analyze completion times, success counts, System Usability Scale (SUS) scores, and raw real-time research observations. Gemini will compile executive findings, flag major friction areas, and provide concrete, psychology-grounded UI redesign templates.
                  </p>
                </div>
                <div>
                  <button
                    onClick={handleGenerateAiReport}
                    disabled={loading || totalCompleted === 0}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-100 disabled:text-gray-400 font-bold text-sm rounded-xl inline-flex items-center space-x-2 transition cursor-pointer"
                    id="btn-trigger-ai-report"
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span>Conducting UX Deep-Research...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Synthesize Professional Usability Report</span>
                      </>
                    )}
                  </button>
                  {totalCompleted === 0 && (
                    <p className="text-[10px] text-red-500 font-semibold mt-2">
                      ⚠️ Complete at least one user session before calling analysis models.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              /* REPORT OUTPUT */
              <div className="space-y-8 animate-fade-in text-gray-800" id="synthesized-report-view">
                
                {/* Executive Header */}
                <div className="border-b border-gray-100 pb-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest font-mono">Synthesized UX Assessment</span>
                    <h3 className="text-xl font-bold tracking-tight text-gray-900">Usability & Interaction Evaluation</h3>
                    <p className="text-[11px] text-gray-500">Based on {totalCompleted} completed test sessions • Live UTC Compilation</p>
                  </div>
                  <button
                    onClick={handleGenerateAiReport}
                    className="px-3.5 py-1.5 bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 font-semibold text-xs rounded-lg inline-flex items-center space-x-1.5 transition"
                    id="btn-re-run-report"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate Analysis</span>
                  </button>
                </div>

                {/* 1. Executive Summary */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">1. Executive Summary</h4>
                  <p className="text-sm text-gray-600 leading-relaxed font-sans">{aiReport.executiveSummary}</p>
                </div>

                {/* 2. Statistical Deep Dive */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">2. Metric Analytics Detail</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-gray-600">
                    <div className="space-y-2 p-4 bg-gray-50/50 rounded-xl border border-gray-100">
                      <p className="font-bold text-gray-800 uppercase tracking-wider text-[10px]">Scale Performance (SUS)</p>
                      <p className="leading-relaxed font-sans">{aiReport.susAnalysis}</p>
                    </div>
                    <div className="space-y-2 p-4 bg-gray-50/50 rounded-xl border border-gray-100">
                      <p className="font-bold text-gray-800 uppercase tracking-wider text-[10px]">Flow & Task Completion Analysis</p>
                      <p className="leading-relaxed font-sans">{aiReport.completionAnalysis}</p>
                    </div>
                  </div>
                </div>

                {/* 3. Major UX Issues flagging */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">3. Actionable Major Findings</h4>
                  
                  <div className="space-y-4">
                    {aiReport.majorIssues.map((issue, idx) => (
                      <div key={idx} className="p-5 rounded-2xl border border-gray-100 bg-white space-y-3 shadow-xs">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <h5 className="text-xs font-bold text-gray-900 inline-flex items-center space-x-2">
                            <span className="w-5 h-5 bg-indigo-50 text-indigo-600 font-bold rounded-full flex items-center justify-center text-[10px]">
                              {idx + 1}
                            </span>
                            <span>{issue.title}</span>
                          </h5>
                          <span className={`px-2.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider border ${
                            issue.severity.toLowerCase() === 'critical' ? 'bg-red-50 text-red-700 border-red-200' :
                            issue.severity.toLowerCase() === 'major' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                            'bg-blue-50 text-blue-700 border-blue-200'
                          }`}>
                            {issue.severity}
                          </span>
                        </div>

                        <p className="text-xs text-gray-650 leading-relaxed pl-7">{issue.description}</p>
                        
                        <div className="pl-7 grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] pt-2">
                          <div className="bg-slate-50 p-3 rounded-lg space-y-1">
                            <p className="font-bold text-slate-500 uppercase tracking-wider text-[9px]">Research Evidence</p>
                            <p className="italic text-slate-700 font-sans">"{issue.evidence}"</p>
                          </div>
                          <div className="bg-indigo-50/30 p-3 rounded-lg space-y-1">
                            <p className="font-bold text-indigo-500 uppercase tracking-wider text-[9px]">Proposed Resolution</p>
                            <p className="text-indigo-900 font-sans font-medium">{issue.recommendation}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. Concrete Design Proposals before-after wireframes */}
                <div className="space-y-4 pt-4 border-t border-gray-100">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">4. UI Layout Redesign Suggestions</h4>
                  
                  <div className="grid grid-cols-1 gap-6">
                    {aiReport.designSuggestions.map((suggestion, idx) => (
                      <div key={idx} className="border border-gray-100 rounded-2xl bg-white shadow-xs overflow-hidden" id={`design-suggestion-${idx}`}>
                        <div className="bg-slate-50 border-b border-gray-100 px-5 py-3.5 flex items-center justify-between flex-wrap gap-2">
                          <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">Component: {suggestion.element}</span>
                          <span className="text-[10px] text-gray-400 font-mono tracking-tight">Suggestion Code DS-0{idx+1}</span>
                        </div>

                        <div className="p-5 space-y-4 text-xs">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Before layout column */}
                            <div className="p-3 bg-red-50/40 border border-red-200/40 rounded-xl space-y-1.5">
                              <span className="text-[9px] font-bold text-red-700 uppercase tracking-widest bg-red-50 px-1.5 py-0.5 rounded border border-red-200">Current Friction state (Before)</span>
                              <p className="text-[11px] text-gray-700 leading-relaxed pt-1">{suggestion.before}</p>
                            </div>

                            {/* Proposed layout column */}
                            <div className="p-3 bg-emerald-50/40 border border-emerald-200/40 rounded-xl space-y-1.5">
                              <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-widest bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Optimized blueprint state (Proposed After)</span>
                              <p className="text-[11px] text-gray-700 leading-relaxed pt-1">{suggestion.after}</p>
                            </div>
                          </div>

                          <div className="bg-indigo-50/20 px-4 py-3 rounded-xl flex items-start space-x-2 text-[11px]">
                            <HelpCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-indigo-900">Psychology & UI Principle Reasoning: </span>
                              <span className="text-indigo-950 font-sans">{suggestion.reasoning}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
