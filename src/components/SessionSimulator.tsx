import React, { useState, useEffect, useRef } from "react";
import { TestPlan, Session, TaskResult, Observation, ParticipantPersona } from "../types";
import { PARTICIPANT_PERSONAS } from "../personas";
import { Play, SkipForward, AlertCircle, Plus, CheckCircle, ShieldAlert, BadgeHelp, PlayCircle, Star, Sparkles, MessageCircle, Clock, Trash2, CheckCircle2, ChevronRight, Award } from "lucide-react";

interface SessionSimulatorProps {
  plan: TestPlan;
  onSaveSession: (session: Session) => void;
  existingSessions: Session[];
}

export default function SessionSimulator({ plan, onSaveSession, existingSessions }: SessionSimulatorProps) {
  // Step 1: Persona Recruitment / Selection
  const [selectedPersona, setSelectedPersona] = useState<ParticipantPersona>(PARTICIPANT_PERSONAS[0]);
  const [customName, setCustomName] = useState("");
  const [customAge, setCustomAge] = useState(30);
  const [customTech, setCustomTech] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [useCustomPersona, setUseCustomPersona] = useState(false);

  // Simulation State Machine
  const [sessionActive, setSessionActive] = useState(false);
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [tasksResults, setTasksResults] = useState<TaskResult[]>([]);
  const [currentTaskObservations, setCurrentTaskObservations] = useState<Observation[]>([]);
  
  // Active task simulation logs
  const [simulationLogs, setSimulationLogs] = useState<{ sender: 'participant' | 'moderator' | 'observer'; message: string; timestamp: string }[]>([]);
  const [isSimulatingStep, setIsSimulatingStep] = useState(false);
  const [taskDuration, setTaskDuration] = useState(0);
  const [taskCompleted, setTaskCompleted] = useState<boolean | null>(null);
  const [taskStatus, setTaskStatus] = useState<'success' | 'assisted' | 'failed'>('success');

  // Manual observation adding state
  const [manualNote, setManualNote] = useState("");
  const [manualType, setManualType] = useState<Observation['type']>("confusion");
  const [manualSeverity, setManualSeverity] = useState<Observation['severity']>("minor");

  // Post-session SUS (System Usability Scale) State
  const [activeTab, setActiveTab] = useState<'recruit' | 'active' | 'sus'>('recruit');
  const [susAnswers, setSusAnswers] = useState<number[]>([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]);
  const [overallNotes, setOverallNotes] = useState("");
  const [positivesList, setPositivesList] = useState<string[]>([""]);
  const [painPointsList, setPainPointsList] = useState<string[]>([""]);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const currentTask = plan.tasks[currentTaskIndex];

  // Tick timer
  useEffect(() => {
    if (sessionActive && activeTab === 'active') {
      timerRef.current = setInterval(() => {
        setTaskDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [sessionActive, activeTab]);

  const activePersona: ParticipantPersona = useCustomPersona ? {
    id: "persona-custom",
    name: customName || "Custom Participant",
    age: customAge,
    occupation: "Product Tester",
    techLevel: customTech,
    avatar: "👤",
    personality: "Standard user testing candidate",
    quote: "Let me check the main page first.",
    behaviors: ["Wants fast outcomes", "Skims text headers quick"]
  } : selectedPersona;

  // Start Session
  const handleStartSession = () => {
    setSessionActive(true);
    setCurrentTaskIndex(0);
    setTasksResults([]);
    setCurrentTaskObservations([]);
    setSimulationLogs([
      {
        sender: 'moderator',
        message: `Welcome, ${activePersona.name}! Thank you for participating. Today, we're looking to gather feedback on ${plan.title}. Please think out loud as you work through the tasks. We will record your interactions and questions. Ready? Let's start with Task 1.`,
        timestamp: "0:00"
      }
    ]);
    setTaskDuration(0);
    setTaskCompleted(null);
    setTaskStatus('success');
    setActiveTab('active');
  };

  const formatSecs = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // Run AI User Simulation Segment
  const handleSimulateUserStep = async () => {
    if (isSimulatingStep || !currentTask) return;
    setIsSimulatingStep(true);

    // Build the existing run summary
    const logsText = simulationLogs
      .map(log => `[${log.sender === 'participant' ? activePersona.name : 'Moderator'}]: ${log.message}`)
      .join("\n");

    try {
      const response = await fetch("/api/simulate-step", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: currentTask,
          persona: activePersona,
          currentTextLog: logsText
        })
      });

      if (!response.ok) {
        throw new Error("Failed to contact simulation backend.");
      }

      const data = await response.json();

      // Add feedback talk logs
      const updatedLogs = [
        ...simulationLogs,
        {
          sender: 'participant' as const,
          message: data.transcriptSegment,
          timestamp: formatSecs(taskDuration)
        },
        {
          sender: 'observer' as const,
          message: `ACTION: ${data.actionTaken}`,
          timestamp: formatSecs(taskDuration)
        }
      ];
      setSimulationLogs(updatedLogs);

      // Append returned observer nodes
      if (data.observations && data.observations.length > 0) {
        const addedObs: Observation[] = data.observations.map((o: any, idx: number) => ({
          id: `obs-${Date.now()}-${idx}`,
          timestamp: formatSecs(taskDuration),
          type: o.type,
          notes: o.notes,
          severity: o.severity
        }));
        setCurrentTaskObservations(prev => [...prev, ...addedObs]);
      }

      // Check task outcomes
      if (data.isTaskCompleted) {
        setTaskCompleted(true);
        setTaskStatus(data.completionStatus || 'success');
      }

    } catch (err) {
      console.error(err);
      // Fallback local observation
      setSimulationLogs(prev => [
        ...prev,
        {
          sender: 'participant',
          message: "(Fumbles around with screens, clicking on headers. Says: 'I can't quite tell if I triggered the right save button here...')",
          timestamp: formatSecs(taskDuration)
        }
      ]);
    } finally {
      setIsSimulatingStep(false);
    }
  };

  // Add observer observation manually
  const handleAddManualObservation = () => {
    if (!manualNote.trim()) return;

    const newObs: Observation = {
      id: `obs-manual-${Date.now()}`,
      timestamp: formatSecs(taskDuration),
      type: manualType,
      notes: manualNote,
      severity: manualSeverity
    };

    setCurrentTaskObservations(prev => [...prev, newObs]);
    setSimulationLogs(prev => [
      ...prev,
      {
        sender: 'observer',
        message: `OBSERVATION [${manualType.toUpperCase()} - ${manualSeverity.toUpperCase()}]: ${manualNote}`,
        timestamp: formatSecs(taskDuration)
      }
    ]);
    setManualNote("");
  };

  const handleRemoveObservation = (id: string) => {
    setCurrentTaskObservations(prev => prev.filter(o => o.id !== id));
  };

  // Commit current task results & advance
  const handleSaveAndNextTask = () => {
    const result: TaskResult = {
      taskId: currentTask.id,
      status: taskStatus,
      durationSeconds: taskDuration,
      observations: currentTaskObservations
    };

    const nextResults = [...tasksResults, result];
    setTasksResults(nextResults);

    if (currentTaskIndex + 1 < plan.tasks.length) {
      // Advance to next task
      const nextIdx = currentTaskIndex + 1;
      setCurrentTaskIndex(nextIdx);
      setCurrentTaskObservations([]);
      setTaskDuration(0);
      setTaskCompleted(null);
      setTaskStatus('success');
      
      const nextScenarioDesc = plan.tasks[nextIdx].description;
      setSimulationLogs([
        {
          sender: 'moderator',
          message: `Great. Let's move on to Task Case #${nextIdx + 1}: "${plan.tasks[nextIdx].title}".\nScenario Details: ${nextScenarioDesc}. When you are ready, begin researching the controls.`,
          timestamp: "0:00"
        }
      ]);
    } else {
      // Completed all tasks. Transition to post-test SUS scale!
      setActiveTab('sus');
      // Set reasonable defaults for SUS depending on tech level etc.
      if (activePersona.techLevel === 'Low') {
        setSusAnswers([2, 4, 3, 4, 2, 4, 2, 4, 1, 4]); // Harder
        setOverallNotes("User struggled with obscure settings navigation and required verbal hints to resolve core configurations.");
        setPositivesList(["Likes overall clean typography layouts", "Response loading feedback looks clean"]);
        setPainPointsList(["Icon-only settings are very hard to track", "Form text inputs are too compact without high-contrast borders"]);
      } else {
        setSusAnswers([4, 1, 4, 1, 4, 2, 5, 1, 4, 1]); // High SUS score
        setOverallNotes("User was rapid and completed the workflows confidently, appreciating real-time total updates.");
        setPositivesList(["Fast layout response", "Clean information density"]);
        setPainPointsList(["Omission of standard keyboard tab controls", "No auto-completion features in long selectors"]);
      }
    }
  };

  // Save the full Session log to state
  const handleSaveFullSession = () => {
    // SUS Score calculation:
    // Odd questions (Q1, 3, 5, 7, 9 - index 0, 2, 4, 6, 8) subtract 1: (val - 1)
    // Even questions (Q2, 4, 6, 8, 10 - index 1, 3, 5, 7, 9) subtract from 5: (5 - val)
    // Multiply sum by 2.5
    let oddSum = 0;
    let evenSum = 0;
    susAnswers.forEach((val, idx) => {
      if (idx % 2 === 0) {
        oddSum += (val - 1);
      } else {
        evenSum += (5 - val);
      }
    });

    const calculatedSusScore = (oddSum + evenSum) * 2.5;

    const completedSession: Session = {
      id: `session-${Date.now()}`,
      planId: plan.id,
      participantName: activePersona.name,
      participantPersona: `${activePersona.name} (${activePersona.techLevel} Tech, Age ${activePersona.age})`,
      date: new Date().toISOString().split('T')[0],
      status: 'Completed',
      taskResults: tasksResults,
      susAnswers,
      susScore: calculatedSusScore,
      overallNotes,
      positives: positivesList.filter(p => p.trim() !== ""),
      painPoints: painPointsList.filter(p => p.trim() !== "")
    };

    onSaveSession(completedSession);
    setSessionActive(false);
    setActiveTab('recruit');
  };

  const handleUpdateSus = (idx: number, newVal: number) => {
    const updated = [...susAnswers];
    updated[idx] = newVal;
    setSusAnswers(updated);
  };

  const handleListChange = (idx: number, val: string, type: 'pos' | 'pain') => {
    if (type === 'pos') {
      const up = [...positivesList];
      up[idx] = val;
      setPositivesList(up);
    } else {
      const up = [...painPointsList];
      up[idx] = val;
      setPainPointsList(up);
    }
  };

  const handleAddListItem = (type: 'pos' | 'pain') => {
    if (type === 'pos') {
      setPositivesList([...positivesList, ""]);
    } else {
      setPainPointsList([...painPointsList, ""]);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" id="simulator-main-panel">
      {/* Simulation Header */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-6 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4" id="simulation-hero">
        <div className="space-y-1">
          <div className="inline-flex items-center space-x-1 bg-indigo-500/10 border border-indigo-400/20 px-2 py-0.5 rounded-md text-xs font-semibold text-indigo-300">
            <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" />
            <span>Interactive Usability Lab</span>
          </div>
          <h2 className="text-xl font-bold font-sans tracking-tight text-white">{plan.title}</h2>
          <p className="text-xs text-slate-300 line-clamp-2">{plan.description}</p>
        </div>

        {sessionActive && (
          <div className="flex items-center space-x-4 bg-slate-800/80 p-3 rounded-xl border border-slate-700/50">
            <div className="flex items-center space-x-2">
              <span className="text-2xl">{activePersona.avatar}</span>
              <div>
                <p className="text-xs font-semibold text-slate-100">{activePersona.name}</p>
                <p className="text-[10px] text-slate-400">Moderating session...</p>
              </div>
            </div>
            <div className="border-l border-slate-700 h-8 pl-3 flex flex-col items-end">
              <span className="text-xs font-semibold text-slate-400">Total Run</span>
              <span className="text-sm font-bold text-emerald-400 font-mono tracking-wider flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatSecs(taskDuration)}</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Progress Stepper (Only active when in moderation phase) */}
      {sessionActive && (
        <div className="bg-slate-50 border-b border-gray-100 px-6 py-3 flex items-center overflow-x-auto gap-4 scrollbar-none" id="session-stepper">
          <div className="flex items-center space-x-1 text-xs shrink-0 font-medium">
            <span className="text-gray-400 uppercase">Interactive Tasks:</span>
          </div>
          {plan.tasks.map((task, idx) => {
            const isCompleted = idx < currentTaskIndex;
            const isActive = idx === currentTaskIndex;

            return (
              <div key={task.id} className="flex items-center space-x-2 shrink-0">
                <div className={`flex items-center space-x-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${
                  isActive 
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : isCompleted
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-gray-400 border-gray-200'
                }`}>
                  <span>{idx + 1}. {task.title}</span>
                  <span className={`text-[10px] px-1.5 py-0.25 rounded-md ${
                    task.difficulty === 'Easy' ? 'bg-emerald-100 text-emerald-800' :
                    task.difficulty === 'Medium' ? 'bg-amber-100 text-amber-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {task.difficulty}
                  </span>
                </div>
                {idx < plan.tasks.length - 1 && <ChevronRight className="w-3.5 h-3.5 text-gray-300" />}
              </div>
            );
          })}
        </div>
      )}

      {/* WORKSPACE AREA */}
      <div className="p-6 md:p-8">
        
        {/* ================== TAB 1: RECRUIT & START ================== */}
        {activeTab === 'recruit' && (
          <div className="space-y-8 animate-fade-in" id="recruit-workspace">
            <div className="max-w-2xl">
              <h3 className="text-lg font-bold text-gray-900 tracking-tight">1. Recruit or Select Testing Representative</h3>
              <p className="text-sm text-gray-500 mt-1">
                To collect authentic feedback, select a persona representing candidate segments, or configure custom developer parameters. Under the hood, Gemini generates unique UX failures, hesitation verbalisms, and think-aloud dialogs depending on the persona parameters.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {PARTICIPANT_PERSONAS.map(p => {
                const isSelected = selectedPersona.id === p.id && !useCustomPersona;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSelectedPersona(p);
                      setUseCustomPersona(false);
                    }}
                    className={`cursor-pointer border rounded-2xl p-5 flex flex-col justify-between transition h-full ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/20 ring-2 ring-indigo-500/10 shadow-xs'
                        : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-3xl">{p.avatar}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          p.techLevel === 'High' ? 'bg-purple-100 text-purple-700' :
                          p.techLevel === 'Medium' ? 'bg-indigo-100 text-indigo-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {p.techLevel} Tech Literacy
                        </span>
                      </div>
                      <h4 className="font-bold text-gray-900">{p.name}</h4>
                      <p className="text-xs text-gray-400">{p.occupation} • Age {p.age}</p>
                      <p className="text-xs text-gray-600 italic mt-3 line-clamp-3">"{p.quote}"</p>
                      
                      <div className="mt-4 border-t border-gray-100 pt-3 space-y-1">
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Observed Behaviors</p>
                        {p.behaviors.slice(0, 2).map((b, idx) => (
                          <div key={idx} className="flex items-start space-x-1 text-xs text-gray-500">
                            <span className="text-indigo-400 mt-0.5">•</span>
                            <span className="line-clamp-1">{b}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Config Custom Persona Row */}
            <div className="pt-4 border-t border-gray-100">
              <label className="flex items-center space-x-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCustomPersona}
                  onChange={(e) => setUseCustomPersona(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded-sm border-gray-300 focus:ring-indigo-500"
                />
                <span className="text-sm font-semibold text-gray-700">Recruit Custom Participant manually</span>
              </label>

              {useCustomPersona && (
                <div className="mt-4 p-5 rounded-2xl border border-gray-100 bg-gray-50 grid grid-cols-1 md:grid-cols-3 gap-4 animate-fade-in" id="custom-persona-inputs">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g. Jane Doe"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Age</label>
                    <input
                      type="number"
                      value={customAge}
                      onChange={(e) => setCustomAge(parseInt(e.target.value) || 30)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white text-xs font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Technical Benchmark</label>
                    <div className="flex space-x-2">
                      {(['Low', 'Medium', 'High'] as const).map(lev => (
                        <button
                          key={lev}
                          type="button"
                          onClick={() => setCustomTech(lev)}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold border transition ${
                            customTech === lev
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {lev}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Launch Call-To-Action */}
            <div className="pt-6 border-t border-gray-100 flex justify-end">
              <button
                type="button"
                onClick={handleStartSession}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl inline-flex items-center space-x-2 transition shadow-xs"
                id="btn-launch-moderation"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Begin Moderated Session</span>
              </button>
            </div>
          </div>
        )}

        {/* ================== TAB 2: ACTIVE SESSION MODERATOR ================== */}
        {activeTab === 'active' && currentTask && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in" id="active-moderator-workspace">
            
            {/* LEFT AREA: Live Feed Monitor */}
            <div className="lg:col-span-7 space-y-6">
              <div className="border border-gray-100 rounded-2xl bg-slate-950 text-slate-100 p-5 shadow-inner flex flex-col justify-between h-[480px]">
                {/* Visual Monitor Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs uppercase tracking-wider font-extrabold text-slate-400 font-mono">Live Think-Aloud Console feed</span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-[11px] text-slate-400 font-mono bg-slate-900 border border-slate-800 px-2 py-0.5 rounded">
                    <span>Task Duration:</span>
                    <span className="font-bold text-slate-200">{formatSecs(taskDuration)}</span>
                  </div>
                </div>

                {/* Console Log Stream */}
                <div className="flex-1 my-4 space-y-4 overflow-y-auto pr-2 scrollbar-thin" id="console-stream-box">
                  {simulationLogs.map((log, idx) => {
                    const isParticipant = log.sender === 'participant';
                    const isModerator = log.sender === 'moderator';

                    if (log.sender === 'observer') {
                      return (
                        <div key={idx} className="flex justify-center my-2 text-[11px]">
                          <span className="bg-amber-950/40 text-amber-300 border border-amber-900/40 font-mono rounded px-3 py-1 italic max-w-lg text-center leading-relaxed">
                            {log.message}
                          </span>
                        </div>
                      );
                    }

                    return (
                      <div key={idx} className={`flex ${isParticipant ? 'justify-start' : 'justify-end'}`}>
                        <div className={`max-w-md rounded-xl p-3.5 space-y-1 ${
                          isParticipant
                            ? 'bg-slate-900 border border-slate-800 text-slate-100'
                            : 'bg-indigo-950 border border-indigo-900 text-slate-100'
                        }`}>
                          <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                            <span className="font-extrabold flex items-center space-x-1">
                              {isParticipant ? <span className="text-xs mr-0.5">{activePersona.avatar}</span> : null}
                              <span>{isParticipant ? activePersona.name : "Researcher Mode"}</span>
                            </span>
                            <span>{log.timestamp}</span>
                          </div>
                          <p className="text-xs font-sans whitespace-pre-wrap leading-relaxed">{log.message}</p>
                        </div>
                      </div>
                    );
                  })}

                  {isSimulatingStep && (
                    <div className="flex justify-start items-center space-x-2 pl-4 py-2" id="sim-spinner">
                      <div className="flex space-x-1">
                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                      <span className="text-xs italic text-slate-500">{activePersona.name} is examining the UI elements...</span>
                    </div>
                  )}
                </div>

                {/* Simulation Control Bottom */}
                <div className="border-t border-slate-800 pt-3 flex items-center justify-between">
                  {taskCompleted ? (
                    <div className="text-xs text-slate-400 italic">
                      Task action logged. Make any adjustments before continuing.
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">
                      Generate think-aloud dialog of interactions.
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isSimulatingStep || taskCompleted === true}
                    onClick={handleSimulateUserStep}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-800 disabled:text-slate-500 hover:cursor-pointer text-white text-xs font-bold rounded-lg inline-flex items-center space-x-1.5 transition"
                    id="btn-trigger-action"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Run Think-Aloud Simulation Step</span>
                  </button>
                </div>
              </div>

              {/* Task Goal Guidelines Display */}
              <div className="border border-gray-100 rounded-xl p-5 bg-indigo-50/20">
                <h4 className="text-xs font-bold text-indigo-700 uppercase tracking-wider mb-2">Passive Target Scenario Parameters</h4>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-gray-800">{currentTask.title}</p>
                  <p className="text-xs text-gray-600 leading-relaxed">{currentTask.description}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                    <span className="text-gray-500 font-medium">
                      Success Target: <span className="font-semibold text-gray-800 italic">"{currentTask.expectedSuccessCriteria}"</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT AREA: Observations Logger */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Task Severity State overrides */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs space-y-4">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Moderation Assessment Override</h4>
                
                <div className="space-y-4">
                  {/* Task Status */}
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Interactive Task Outcome</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { key: 'success', label: 'Completed (Clean)', col: 'bg-emerald-50 border-emerald-500 text-emerald-700' },
                        { key: 'assisted', label: 'Completed (Assisted)', col: 'bg-amber-50 border-amber-500 text-amber-700' },
                        { key: 'failed', label: 'Failed (Give Up)', col: 'bg-red-50 border-red-500 text-red-700' }
                      ].map(statusItem => {
                        const isSel = taskStatus === statusItem.key;
                        return (
                          <button
                            key={statusItem.key}
                            type="button"
                            onClick={() => {
                              setTaskStatus(statusItem.key as any);
                              setTaskCompleted(true);
                            }}
                            className={`p-2 rounded-xl text-[10px] font-extrabold border-2 text-center transition ${
                              isSel ? statusItem.col : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                            }`}
                          >
                            {statusItem.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">Override Seconds taken</label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="range"
                        min="10"
                        max="300"
                        value={taskDuration}
                        onChange={(e) => setTaskDuration(parseInt(e.target.value))}
                        className="flex-1 accent-indigo-600"
                      />
                      <span className="text-xs font-bold font-mono bg-gray-50 border border-gray-100 px-2 py-1 rounded">
                        {formatSecs(taskDuration)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Observer Logs Logger */}
              <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-gray-50 pb-2">
                  <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Observer Notes ({currentTaskObservations.length})</h4>
                  <p className="text-[10px] text-gray-400">Captured in real-time</p>
                </div>

                {/* Manual logging inline */}
                <div className="space-y-3 p-3.5 bg-gray-50/50 rounded-xl" id="obs-manual-inputs">
                  <div>
                    <input
                      type="text"
                      value={manualNote}
                      onChange={(e) => setManualNote(e.target.value)}
                      placeholder="Add real-time UX observation notes..."
                      className="w-full px-3 py-2 border border-gray-200-bg-white rounded-lg text-xs"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddManualObservation();
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 mb-1">Issue Typology</label>
                      <select
                        value={manualType}
                        onChange={(e: any) => setManualType(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded-lg text-xs bg-white"
                      >
                        <option value="confusion">Confusion (Getting Lost)</option>
                        <option value="verbal">Verbal Quote / Reaction</option>
                        <option value="success_marker">Success Milestone</option>
                        <option value="error_marker">User Failure/Error</option>
                        <option value="general">General Behavior</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 mb-1">Observation Severity</label>
                      <select
                        value={manualSeverity}
                        onChange={(e: any) => setManualSeverity(e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-200 rounded-lg text-xs bg-white"
                      >
                        <option value="positive">Positive Observation</option>
                        <option value="minor">Minor Friction</option>
                        <option value="major">Major Frustration</option>
                        <option value="critical">Critical Block</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddManualObservation}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition"
                    id="btn-add-manual-obs"
                  >
                    Log Observation Point
                  </button>
                </div>

                {/* Observations list */}
                <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1" id="session-obs-list">
                  {currentTaskObservations.length === 0 ? (
                    <div className="text-center py-6 text-xs text-gray-400 italic">
                      No observations logged yet for this task scenario. Click 'Simulation Step' or type a note manually above.
                    </div>
                  ) : (
                    currentTaskObservations.map((o) => {
                      const badgeColors = 
                        o.severity === 'critical' ? 'bg-red-100 text-red-800' :
                        o.severity === 'major' ? 'bg-amber-100 text-amber-800' :
                        o.severity === 'minor' ? 'bg-blue-100 text-blue-800' :
                        'bg-emerald-100 text-emerald-800';

                      return (
                        <div key={o.id} className="p-3 border border-gray-100 rounded-xl flex items-start justify-between gap-2 bg-white text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center space-x-1.5 flex-wrap">
                              <span className="font-mono text-[10px] text-gray-400">[{o.timestamp}]</span>
                              <span className="capitalize font-bold text-gray-500 font-mono text-[9px]">({o.type})</span>
                              <span className={`px-1.5 py-0.25 rounded-md text-[9px] font-extrabold uppercase tracking-wide shrink-0 ${badgeColors}`}>
                                {o.severity}
                              </span>
                            </div>
                            <p className="text-gray-700 text-[11px] leading-relaxed">{o.notes}</p>
                          </div>
                          <button
                            onClick={() => handleRemoveObservation(o.id)}
                            className="p-1 text-gray-300 hover:text-red-500 transition shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Advance Button Control */}
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleSaveAndNextTask}
                  className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl inline-flex items-center space-x-2 transition shadow-xs"
                  id="btn-save-task-advance"
                >
                  <span>Save Task & Proceed</span>
                  <SkipForward className="w-4 h-4 fill-current" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================== TAB 3: SESSION POST-MORTEM (SUS & QUAL) ================== */}
        {activeTab === 'sus' && (
          <div className="space-y-8 animate-fade-in" id="sus-qualitative-surveys">
            <div className="max-w-2xl">
              <h3 className="text-lg font-extrabold text-gray-900 tracking-tight flex items-center space-x-2">
                <Award className="w-5 h-5 text-indigo-500" />
                <span>Usability Feedback & SUS Scale Questionnaire</span>
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                Conclude the testing session. System Usability Scale (SUS) is the core industry-standard 10-statement model to index overall tool reliability out of 100 benchmark points.
              </p>
            </div>

            {/* Part 1: Standard SUS Grid */}
            <div className="border border-gray-100 rounded-2xl bg-white p-6 shadow-xs space-y-6">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">System Usability Scale Questionnaire (SUS)</h4>
              
              <div className="space-y-5">
                {[
                  "I think that I would like to use this system frequently.",
                  "I found the system unnecessarily complex.",
                  "I thought the system was easy to use.",
                  "I think that I would need the support of a technical person to be able to use this system.",
                  "I found the various functions in this system were well integrated.",
                  "I thought there was too much inconsistency in this system.",
                  "I would imagine that most people would learn to use this system very quickly.",
                  "I found the system very cumbersome to use.",
                  "I felt very confident using the system.",
                  "I needed to learn a lot of things before I could get going with this system."
                ].map((statement, idx) => (
                  <div key={idx} className="pb-4 border-b border-gray-50 text-xs grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                    <span className="md:col-span-6 font-medium text-gray-800 leading-snug">
                      <span className="text-gray-400 font-mono mr-1.5">{idx + 1}.</span> {statement}
                    </span>
                    
                    <div className="md:col-span-6 flex items-center justify-between sm:justify-start sm:space-x-4">
                      <span className="text-[10px] text-gray-400 font-semibold uppercase">Disagree</span>
                      <div className="flex space-x-1.5">
                        {[1, 2, 3, 4, 5].map(score => {
                          const isSel = susAnswers[idx] === score;
                          return (
                            <button
                              key={score}
                              type="button"
                              onClick={() => handleUpdateSus(idx, score)}
                              className={`w-8 h-8 rounded-full border text-xs font-bold transition flex items-center justify-center ${
                                isSel
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-100'
                              }`}
                            >
                              {score}
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-[10px] text-gray-400 font-semibold uppercase">Agree</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Qualitative Positives and Pain Points */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Positives */}
              <div className="border border-gray-100 rounded-2xl bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Qualitative Highlights</h4>
                  <button
                    onClick={() => handleAddListItem('pos')}
                    className="text-xs text-emerald-600 hover:text-emerald-800 font-bold"
                  >
                    + Add Highlight
                  </button>
                </div>
                <div className="space-y-3">
                  {positivesList.map((pi, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={pi}
                      onChange={(e) => handleListChange(idx, e.target.value, 'pos')}
                      placeholder="e.g. Navigation felt snappy"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    />
                  ))}
                </div>
              </div>

              {/* Pain Points */}
              <div className="border border-gray-100 rounded-2xl bg-white p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-red-700 uppercase tracking-wider">Observed Pain Points</h4>
                  <button
                    onClick={() => handleAddListItem('pain')}
                    className="text-xs text-red-600 hover:text-red-800 font-bold"
                  >
                    + Add Pain Point
                  </button>
                </div>
                <div className="space-y-3">
                  {painPointsList.map((p, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={p}
                      onChange={(e) => handleListChange(idx, e.target.value, 'pain')}
                      placeholder="e.g. Ignored advanced discount options"
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* General Synthesis Notes */}
            <div className="border border-gray-100 rounded-2xl bg-white p-6 shadow-xs space-y-3">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">Overall Session Summary & Executive Notes</label>
              <textarea
                rows={4}
                value={overallNotes}
                onChange={(e) => setOverallNotes(e.target.value)}
                placeholder="Write down the key qualitative UX evaluation points, overall participant feedback, or behavior takeaways."
                className="w-full p-4 border border-gray-200 rounded-xl text-xs resize-none"
              />
            </div>

            {/* Save Session Log Card Submit */}
            <div className="pt-6 border-t border-gray-100 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => {
                  setSessionActive(false);
                  setActiveTab('recruit');
                }}
                className="px-5 py-3 hover:bg-gray-100 text-gray-500 font-bold text-sm rounded-xl transition"
              >
                Abort Session
              </button>
              <button
                type="button"
                onClick={handleSaveFullSession}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl transition shadow-xs"
                id="btn-save-interactive-session"
              >
                Lock Session and Save Results
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
