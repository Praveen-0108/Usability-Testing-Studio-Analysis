import React, { useState } from "react";
import { SAMPLE_TEST_PLANS, SAMPLE_SESSIONS } from "./sampleData";
import { TestPlan, Session } from "./types";
import SummaryStats from "./components/SummaryStats";
import TestPlanBuilder from "./components/TestPlanBuilder";
import SessionSimulator from "./components/SessionSimulator";
import ReportViewer from "./components/ReportViewer";
import { Sparkles, BarChart3, FileSpreadsheet, PlayCircle, Star, BadgeCheck, FileText, Settings, Plus, BookOpen, AlertCircle, Trash2, Heart } from "lucide-react";

export default function App() {
  // Database States
  const [plans, setPlans] = useState<TestPlan[]>(SAMPLE_TEST_PLANS);
  const [sessions, setSessions] = useState<Session[]>(SAMPLE_SESSIONS);
  const [selectedPlanId, setSelectedPlanId] = useState<string>(SAMPLE_TEST_PLANS[0].id);

  // Active workspace tabs
  const [activeTab, setActiveTab] = useState<'dashboard' | 'plans' | 'run' | 'reports'>('dashboard');

  const selectedPlan = plans.find(p => p.id === selectedPlanId) || plans[0];
  const planSessions = sessions.filter(s => s.planId === selectedPlan.id);

  // Add plan handler
  const handleAddPlan = (newPlan: TestPlan) => {
    setPlans(prev => [newPlan, ...prev]);
  };

  // Add session handler
  const handleSaveSession = (newSession: Session) => {
    setSessions(prev => [newSession, ...prev]);
    // Redirect to reports automatically so they see results!
    setActiveTab('reports');
  };

  // Delete plan handler
  const handleDeletePlan = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (plans.length <= 1) {
      alert("At least one test plan must remain in the database workspace.");
      return;
    }
    const filtered = plans.filter(p => p.id !== id);
    setPlans(filtered);
    if (selectedPlanId === id) {
      setSelectedPlanId(filtered[0].id);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans antialiased text-gray-850" id="applet-viewport">
      
      {/* Top Banner Navigation Row */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center justify-between" id="applet-main-header">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-sm flex items-center justify-center">
            <BarChart3 className="w-5 h-5 font-bold" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <h1 className="font-sans font-extrabold text-base tracking-tight text-gray-900">Usability Testing Studio & Analysis</h1>
              <span className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-md font-bold">PRO v2.4</span>
            </div>
            <p className="text-xs text-gray-400">Evaluate user interfaces, run simulated test sessions, and generate AI insights</p>
          </div>
        </div>

        {/* Global Blueprint Selector drop */}
        <div className="flex items-center space-x-3">
          <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider hidden sm:inline">Active Testing Blueprint:</span>
          <select
            value={selectedPlanId}
            onChange={(e) => setSelectedPlanId(e.target.value)}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
            id="global-plan-selector"
          >
            {plans.map(p => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        </div>
      </header>

      {/* Primary Navigation Hub */}
      <div className="bg-white border-b border-gray-100" id="nav-hub-bar">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <nav className="flex space-x-1 overflow-x-auto scrollbar-none py-1.5">
            {[
              { id: 'dashboard', label: 'Overview Dashboard', icon: BarChart3 },
              { id: 'plans', label: 'UX Testing Blueprints', icon: FileSpreadsheet },
              { id: 'run', label: 'Run Live Sessions', icon: PlayCircle },
              { id: 'reports', label: 'Analysis & Reports', icon: FileText }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold tracking-tight transition ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 shadow-2xs'
                      : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50/50'
                  }`}
                  id={`tab-btn-${tab.id}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center space-x-3 text-xs text-gray-400 font-mono">
            <span>Server: <span className="text-emerald-500 font-bold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100/30">ONLINE</span></span>
            <span className="text-gray-300">|</span>
            <span>Sessions count: <span className="text-gray-700 font-bold">{sessions.length}</span></span>
          </div>
        </div>
      </div>

      {/* Main Container Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 space-y-8" id="applet-main-body">
        
        {/* ================== TAB: DASHBOARD ================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-fade-in" id="dashboard-tab-content">
            
            {/* Header section with quick welcome banner */}
            <div className="bg-gradient-to-r from-indigo-900 to-indigo-950 rounded-2xl p-6 text-white flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm" id="dashboard-welcome-banner">
              <div className="space-y-1.5 text-center md:text-left">
                <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest bg-indigo-500/10 border border-indigo-400/20 px-2 py-0.5 rounded font-mono">Usability Testing Hub</span>
                <h2 className="text-lg md:text-xl font-bold tracking-tight">Active Usability Studio Workspace</h2>
                <p className="text-xs text-indigo-200">You are evaluating <span className="font-bold underline text-white">"{selectedPlan.title}"</span>. Build scenarios, simulate sessions with various digital user personas, and generate reports.</p>
              </div>
              <div className="flex space-x-3.5 shrink-0">
                <button
                  onClick={() => setActiveTab('plans')}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 border border-indigo-500 text-white text-xs font-bold rounded-xl transition"
                >
                  Create Plan Scenarios
                </button>
                <button
                  onClick={() => setActiveTab('run')}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-indigo-900 text-xs font-bold rounded-xl transition shadow-xs flex items-center space-x-1"
                >
                  <PlayCircle className="w-3.5 h-3.5 font-bold text-indigo-600" />
                  <span>Moderate Session</span>
                </button>
              </div>
            </div>

            {/* General metrics view */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Aggregate Testing Core Metrics</h3>
              <SummaryStats sessions={planSessions} plansCount={plans.length} />
            </div>

            {/* Test Plans List Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Column: List existing plans */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Active System Testing Blueprints</h3>
                  <button
                    onClick={() => setActiveTab('plans')}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    + Add Blueprint
                  </button>
                </div>

                <div className="space-y-4" id="plans-grid">
                  {plans.map(p => {
                    const isSelected = p.id === selectedPlanId;
                    const pSessions = sessions.filter(s => s.planId === p.id);
                    return (
                      <div
                        key={p.id}
                        onClick={() => setSelectedPlanId(p.id)}
                        className={`cursor-pointer group p-5 border rounded-2xl bg-white hover:border-gray-300 transition-all ${
                          isSelected ? 'border-indigo-600 border-2 ring-3 ring-indigo-500/5' : 'border-gray-250'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <h4 className="font-bold text-gray-950 group-hover:text-indigo-600 transition text-sm">{p.title}</h4>
                            <p className="text-xs text-gray-500 leading-relaxed font-sans line-clamp-2">{p.description}</p>
                          </div>
                          
                          <button
                            onClick={(e) => handleDeletePlan(p.id, e)}
                            className="p-1 px-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded transition"
                            title="Delete this test plan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-4 pt-3 border-t border-gray-50 flex items-center justify-between text-[11px] text-gray-400">
                          <div className="flex items-center space-x-3">
                            <span>Tasks count: <span className="font-bold text-gray-700">{p.tasks.length}</span></span>
                            <span>•</span>
                            <span>Completed runs: <span className="font-bold text-gray-700">{pSessions.length} sessions</span></span>
                          </div>
                          <span className="text-[10px] text-gray-400 bg-gray-50 border border-gray-100 px-2 py-0.5 rounded font-mono">
                            Created: {p.createdAt}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Key Guidance info box */}
              <div className="lg:col-span-5 space-y-6">
                <div className="bg-white border border-gray-150 rounded-2xl p-6 shadow-xs space-y-5">
                  <h3 className="text-sm font-bold text-gray-900 border-b border-gray-50 pb-3 uppercase tracking-wide">UX Testing Best Practices</h3>
                  
                  <div className="space-y-4 text-xs text-gray-600 font-sans leading-relaxed">
                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center font-bold font-mono text-[10px] shrink-0 mt-0.5">1</div>
                      <div>
                        <p className="font-bold text-gray-800">Recruit 5 Active Users</p>
                        <p className="text-xs text-gray-500 mt-0.5">UX research pioneers (Nielsen Norman Group) suggest testing with 5 participants resolves up to 85% of usability and design concerns.</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center font-bold font-mono text-[10px] shrink-0 mt-0.5">2</div>
                      <div>
                        <p className="font-bold text-gray-800">Fulfill the Think-Aloud Mandate</p>
                        <p className="text-xs text-gray-500 mt-0.5">Encourage participants to verbally utter their mental state. Unfiltered questions like 'Where is the save button?' indicate visual errors.</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-3">
                      <div className="w-6 h-6 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center font-bold font-mono text-[10px] shrink-0 mt-0.5">3</div>
                      <div>
                        <p className="font-bold text-gray-800 font-sans">Leverage the System Usability Scale</p>
                        <p className="text-xs text-gray-500 mt-0.5">A score above 68 points represents acceptable average system usability. Anything lower requires immediate redesign focus.</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Active blueprint snapshot card */}
                <div className="border border-gray-100 bg-indigo-50/20 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
                    <h3 className="text-xs font-bold text-indigo-900 uppercase tracking-widest">Active Blueprint Scope</h3>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm font-bold text-gray-800">{selectedPlan.title}</p>
                    <p className="text-xs text-gray-600 leading-relaxed font-sans">{selectedPlan.description}</p>
                  </div>

                  <div className="border-t border-indigo-100/50 pt-3 space-y-2">
                    <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Scenarios included ({selectedPlan.tasks.length})</p>
                    <div className="space-y-1.5">
                      {selectedPlan.tasks.map((t, idx) => (
                        <div key={t.id} className="flex items-center justify-between text-xs text-gray-700 bg-white border border-indigo-100/30 p-2 rounded-lg">
                          <span className="font-semibold">{idx+1}. {t.title}</span>
                          <span className="text-[10px] rounded px-1.5 py-0.25 bg-indigo-50 text-indigo-700 font-bold">{t.difficulty}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ================== TAB: SCENARIOS / BUILD PLANS ================== */}
        {activeTab === 'plans' && (
          <div className="space-y-6 animate-fade-in" id="plans-tab-content">
            <div className="space-y-1 max-w-2xl">
              <h2 className="text-lg font-bold text-gray-900 tracking-tight">Usability Scenarios and Blueprints</h2>
              <p className="text-sm text-gray-500 font-sans">
                Draft clear script scenarios representing actual workflows (e.g. subscribing to newsletter, checking out, overriding custom tax settings). Or initiate Gemini to draft comprehensive scenarios automatically.
              </p>
            </div>

            <TestPlanBuilder
              existingPlans={plans}
              onAddPlan={handleAddPlan}
              onSelectPlan={(id) => {
                setSelectedPlanId(id);
                // After creating/tweaking, proceed to run sessions!
                setActiveTab('run');
              }}
            />
          </div>
        )}

        {/* ================== TAB: RUN LIVE SESSIONS / MODERATION ================== */}
        {activeTab === 'run' && (
          <div className="space-y-6 animate-fade-in" id="run-tab-content">
            <div className="space-y-1 max-w-2xl">
              <h2 className="text-lg font-bold text-gray-900 tracking-tight">Moderated Session Simulation Cockpit</h2>
              <p className="text-sm text-gray-500 font-sans">
                Setup candidate profiles representing typical target populations (such as seniors, distracted digital students, or speed-oriented risk coordinators), run real-time think-aloud simulations, log live researcher notes, and scale results.
              </p>
            </div>

            <SessionSimulator
              plan={selectedPlan}
              onSaveSession={handleSaveSession}
              existingSessions={sessions}
            />
          </div>
        )}

        {/* ================== TAB: SUMMARY REPORTS ================== */}
        {activeTab === 'reports' && (
          <div className="space-y-6 animate-fade-in" id="reports-tab-content">
            <div className="space-y-1 max-w-2xl">
              <h2 className="text-lg font-bold text-gray-900 tracking-tight">UX Evaluation Report and Findings</h2>
              <p className="text-sm text-gray-500 font-sans">
                Combine the scores across all recorded testing sessions on {selectedPlan.title}. Analyze the aggregate System Usability Scale (SUS) performance, task completion durations, and let Gemini compile high-value design suggestions with psychology-framed justifications.
              </p>
            </div>

            <ReportViewer
              plan={selectedPlan}
              sessions={sessions}
            />
          </div>
        )}

      </main>

      {/* Humble Footer */}
      <footer className="bg-white border-t border-gray-100 py-6 mt-auto text-center text-xs text-gray-400 font-sans" id="applet-humble-footer">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 Google AI Studio Usability testing Lab. All simulated findings, assessments, and suggestions compile via local researcher evaluation.</p>
          <div className="flex items-center space-x-1">
            <span>Powered by</span>
            <span className="font-extrabold text-blue-600">Gemini 3.5 Flash</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
