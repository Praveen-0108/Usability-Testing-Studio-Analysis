import React, { useState } from "react";
import { TestPlan, Task } from "../types";
import { Plus, Trash2, Sparkles, AlertCircle, FileText, CheckCircle } from "lucide-react";

interface TestPlanBuilderProps {
  onAddPlan: (plan: TestPlan) => void;
  onSelectPlan: (planId: string) => void;
  existingPlans: TestPlan[];
}

export default function TestPlanBuilder({ onAddPlan, onSelectPlan, existingPlans }: TestPlanBuilderProps) {
  // Manual plan entry form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [targetPersona, setTargetPersona] = useState("");
  
  const [goals, setGoals] = useState<string[]>([""]);
  const [hypotheses, setHypotheses] = useState<string[]>([""]);
  const [tasks, setTasks] = useState<Task[]>([
    { id: "task-init", title: "", description: "", expectedSuccessCriteria: "", difficulty: "Medium" }
  ]);

  // AI generation prompt params
  const [aiProductTitle, setAiProductTitle] = useState("");
  const [aiProductDesc, setAiProductDesc] = useState("");
  const [aiTargetAudience, setAiTargetAudience] = useState("");
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const [activeSubTab, setActiveSubTab] = useState<'manual' | 'ai'>('manual');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Helper functions for dynamic list edits
  const handleStringListChange = (index: number, val: string, type: 'goal' | 'hypothesis') => {
    if (type === 'goal') {
      const g = [...goals];
      g[index] = val;
      setGoals(g);
    } else {
      const h = [...hypotheses];
      h[index] = val;
      setHypotheses(h);
    }
  };

  const addStringRow = (type: 'goal' | 'hypothesis') => {
    if (type === 'goal') {
      setGoals([...goals, ""]);
    } else {
      setHypotheses([...hypotheses, ""]);
    }
  };

  const removeStringRow = (index: number, type: 'goal' | 'hypothesis') => {
    if (type === 'goal') {
      if (goals.length > 1) {
        setGoals(goals.filter((_, i) => i !== index));
      }
    } else {
      if (hypotheses.length > 1) {
        setHypotheses(hypotheses.filter((_, i) => i !== index));
      }
    }
  };

  // Task field changes
  const handleTaskChange = (index: number, field: keyof Task, val: any) => {
    const updated = [...tasks];
    updated[index] = { ...updated[index], [field]: val };
    setTasks(updated);
  };

  const addTaskRow = () => {
    setTasks([...tasks, {
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: "",
      description: "",
      expectedSuccessCriteria: "",
      difficulty: "Medium"
    }]);
  };

  const removeTaskRow = (index: number) => {
    if (tasks.length > 1) {
      setTasks(tasks.filter((_, i) => i !== index));
    }
  };

  // Run Gemini AI generation
  const handleAiGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiProductTitle || !aiProductDesc) {
      setAiError("Please fill out both the product name and description.");
      return;
    }

    setIsAiLoading(true);
    setAiError("");

    try {
      const response = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productTitle: aiProductTitle,
          productDescription: aiProductDesc,
          targetAudience: aiTargetAudience
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to generate usability plan from Gemini.");
      }

      const data = await response.json();

      // Populate manual input state with AI generated values to let them tweak it
      setTitle(aiProductTitle);
      setDescription(aiProductDesc);
      setTargetPersona(aiTargetAudience || "General digital consumers");
      setGoals(data.goals && data.goals.length > 0 ? data.goals : [""]);
      setHypotheses(data.hypotheses && data.hypotheses.length > 0 ? data.hypotheses : [""]);
      
      const parsedTasks = data.tasks.map((t: any, idx: number) => ({
        id: `task-${Date.now()}-${idx}`,
        title: t.title,
        description: t.description,
        expectedSuccessCriteria: t.expectedSuccessCriteria,
        difficulty: t.difficulty || "Medium"
      }));
      setTasks(parsedTasks);

      // Switch to manual mode so they see the result populated
      setActiveSubTab('manual');
      // Toast notice
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);

    } catch (err: any) {
      setAiError(err.message || "An unexpected error occurred while calling the AI model.");
    } finally {
      setIsAiLoading(false);
    }
  };

  // Submit manual plan to memory state
  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description) return;

    // Filter empty fields
    const finalGoals = goals.filter(g => g.trim() !== "");
    const finalHypotheses = hypotheses.filter(h => h.trim() !== "");
    const finalTasks = tasks.map((t, idx) => ({
      ...t,
      id: t.id === "task-init" ? `task-${Date.now()}-${idx}` : t.id
    })).filter(t => t.title.trim() !== "");

    if (finalTasks.length === 0) {
      alert("Please define at least one testing task scenario.");
      return;
    }

    const newPlan: TestPlan = {
      id: `plan-${Date.now()}`,
      title,
      description,
      targetPersona: targetPersona || "General Digital Audience",
      goals: finalGoals.length > 0 ? finalGoals : ["Measure overall UX friction"],
      hypotheses: finalHypotheses.length > 0 ? finalHypotheses : ["Users will find standard settings easy to find"],
      tasks: finalTasks,
      createdAt: new Date().toISOString().split('T')[0]
    };

    onAddPlan(newPlan);
    
    // Reset state & show success
    setTitle("");
    setDescription("");
    setTargetPersona("");
    setGoals([""]);
    setHypotheses([""]);
    setTasks([{ id: "task-init", title: "", description: "", expectedSuccessCriteria: "", difficulty: "Medium" }]);
    
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onSelectPlan(newPlan.id);
    }, 2000);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden" id="plan-builder-panel">
      {/* Tab Switcher: Manual vs AI */}
      <div className="flex border-b border-gray-100 bg-gray-50/50">
        <button
          onClick={() => setActiveSubTab('manual')}
          className={`flex-1 py-4 text-center text-sm font-semibold border-b-2 transition-all ${
            activeSubTab === 'manual'
              ? 'border-indigo-600 text-indigo-600 bg-white'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
          id="btn-subtab-manual"
        >
          <span className="flex items-center justify-center space-x-2">
            <FileText className="w-4 h-4" />
            <span>Plan Review & Build</span>
          </span>
        </button>
        <button
          onClick={() => setActiveSubTab('ai')}
          className={`flex-1 py-4 text-center text-sm font-semibold border-b-2 transition-all ${
            activeSubTab === 'ai'
              ? 'border-indigo-600 text-indigo-600 bg-white'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
          id="btn-subtab-ai"
        >
          <span className="flex items-center justify-center space-x-2">
            <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
            <span>AI Auto-Plan Generator</span>
          </span>
        </button>
      </div>

      <div className="p-6 md:p-8">
        {saveSuccess && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center space-x-3 text-sm animate-fade-in" id="success-toast">
            <CheckCircle className="w-5 h-5 text-emerald-500 leading-none shrink-0" />
            <div>
              <span className="font-semibold">Successfully customized!</span> Usability test parameters have been saved. Ready to run simulations or moderate sessions.
            </div>
          </div>
        )}

        {activeSubTab === 'ai' ? (
          /* ================== AI GENERATOR FORM ================== */
          <form onSubmit={handleAiGenerate} className="space-y-6" id="ai-planner-form">
            <div className="text-center max-w-xl mx-auto space-y-2 mb-6">
              <h3 className="text-lg font-bold text-gray-900 tracking-tight flex items-center justify-center space-x-1.5">
                <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
                <span>Gemini AI Task Scenario Synthesizer</span>
              </h3>
              <p className="text-sm text-gray-500">
                Let Gemini draft professional UX testing scenarios, baseline metrics, and test plan hypotheses. Fill in your product details below.
              </p>
            </div>

            {aiError && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start space-x-2 text-sm" id="ai-error-indicator">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Digital Product Name</label>
                  <input
                    type="text"
                    required
                    value={aiProductTitle}
                    onChange={(e) => setAiProductTitle(e.target.value)}
                    placeholder="e.g., GreenCart organic grocery app"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500"
                    id="ai-input-title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Primary Target Audience</label>
                  <input
                    type="text"
                    value={aiTargetAudience}
                    onChange={(e) => setAiTargetAudience(e.target.value)}
                    placeholder="e.g., Busy working parents, retirees with poor eyesight, designers"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500"
                    id="ai-input-audience"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Product Description & User Tasks</label>
                <textarea
                  required
                  rows={4}
                  value={aiProductDesc}
                  onChange={(e) => setAiProductDesc(e.target.value)}
                  placeholder="Describe the application. Mention the details of the checkout, invoicing, flight list, or any page structure you want users to test."
                  className="w-full h-[126px] px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 resize-none text-sm"
                  id="ai-input-desc"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-gray-50 flex items-center justify-end">
              <button
                type="submit"
                disabled={isAiLoading}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl inline-flex items-center justify-center space-x-2 transition disabled:bg-indigo-400 disabled:cursor-not-allowed"
                id="btn-ai-generate-submit"
              >
                {isAiLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Synthesizing Plan Parameters...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Complete Testing Blueprint</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* ================== MANUAL PLAN REVIEW & CONFIG ================== */
          <form onSubmit={handleSavePlan} className="space-y-6" id="manual-planner-form">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-4 md:col-span-1">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Product Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Invoicing Portal 2.0"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 text-sm"
                    id="manual-input-title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Target Persona Description</label>
                  <input
                    type="text"
                    value={targetPersona}
                    onChange={(e) => setTargetPersona(e.target.value)}
                    placeholder="e.g. Inpatient small merchants"
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 text-sm"
                    id="manual-input-persona"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Overview or Description</label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Briefly summarize what this plan covers..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 text-sm resize-none"
                    id="manual-input-desc"
                  />
                </div>
              </div>

              {/* Goals and Hypotheses */}
              <div className="space-y-6 md:col-span-2">
                {/* Usability Goals */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-gray-700">Usability Goals</label>
                    <button
                      type="button"
                      onClick={() => addStringRow('goal')}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-medium inline-flex items-center"
                      id="btn-add-goal-row"
                    >
                      <Plus className="w-3.5 h-3.5 mr-0.5" />
                      <span>Add Goal</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {goals.map((g, idx) => (
                      <div key={idx} className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={g}
                          onChange={(e) => handleStringListChange(idx, e.target.value, 'goal')}
                          placeholder={`Goal #${idx + 1}: e.g. Evaluate if billing form completion is intuitive`}
                          className="flex-1 px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-xs"
                          id={`input-goal-${idx}`}
                        />
                        <button
                          type="button"
                          onClick={() => removeStringRow(idx, 'goal')}
                          className="p-2 text-gray-400 hover:text-red-500 transition"
                          disabled={goals.length === 1}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Hypotheses */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-gray-700">Primary Hypotheses</label>
                    <button
                      type="button"
                      onClick={() => addStringRow('hypothesis')}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-medium inline-flex items-center"
                      id="btn-add-hypothesis-row"
                    >
                      <Plus className="w-3.5 h-3.5 mr-0.5" />
                      <span>Add Hypothesis</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {hypotheses.map((h, idx) => (
                      <div key={idx} className="flex items-center space-x-2">
                        <input
                          type="text"
                          value={h}
                          onChange={(e) => handleStringListChange(idx, e.target.value, 'hypothesis')}
                          placeholder={`Hypothesis #${idx + 1}: We assume users will struggle to locate tax rates`}
                          className="flex-1 px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 text-xs"
                          id={`input-hypothesis-${idx}`}
                        />
                        <button
                          type="button"
                          onClick={() => removeStringRow(idx, 'hypothesis')}
                          className="p-2 text-gray-400 hover:text-red-500 transition"
                          disabled={hypotheses.length === 1}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Test Scenarios/Tasks List */}
            <div className="pt-6 border-t border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Test Scenario Scenarios & Tasks</h4>
                <button
                  type="button"
                  onClick={addTaskRow}
                  className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-semibold text-xs rounded-lg inline-flex items-center transition"
                  id="btn-add-task-btn"
                >
                  <Plus className="w-3.5 h-3.5 mr-1" />
                  <span>Add Scenario Task</span>
                </button>
              </div>

              <div className="space-y-4">
                {tasks.map((task, idx) => (
                  <div key={task.id} className="p-4 rounded-xl border border-gray-100 bg-gray-50/40 relative space-y-3" id={`task-item-${idx}`}>
                    <div className="absolute top-4 right-4 flex items-center space-x-3">
                      <select
                        value={task.difficulty}
                        onChange={(e) => handleTaskChange(idx, "difficulty", e.target.value)}
                        className="px-2.5 py-1 text-xs font-semibold rounded-md border border-gray-200 bg-white"
                        id={`select-task-difficulty-${idx}`}
                      >
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeTaskRow(idx)}
                        className="p-1 text-gray-400 hover:text-red-500 transition"
                        disabled={tasks.length === 1}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Task Title</label>
                        <input
                          type="text"
                          required
                          value={task.title}
                          onChange={(e) => handleTaskChange(idx, "title", e.target.value)}
                          placeholder="e.g. Find and Apply coupon code"
                          className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white text-xs font-medium"
                          id={`input-task-title-${idx}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Expected Success Criteria</label>
                        <input
                          type="text"
                          required
                          value={task.expectedSuccessCriteria}
                          onChange={(e) => handleTaskChange(idx, "expectedSuccessCriteria", e.target.value)}
                          placeholder="e.g. Subtotal decreases and reads Discount 15%"
                          className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white text-xs font-medium"
                          id={`input-task-criteria-${idx}`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Detailed Scenario Description (User Script)</label>
                      <textarea
                        rows={2}
                        required
                        value={task.description}
                        onChange={(e) => handleTaskChange(idx, "description", e.target.value)}
                        placeholder="e.g. You have a promo code 'SAVE15'. Navigate to checkout, locate input box, apply, and verify updated price total."
                        className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white text-xs resize-none"
                        id={`textarea-task-desc-${idx}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Form Footer */}
            <div className="pt-6 border-t border-gray-100 flex justify-end space-x-3">
              <button
                type="submit"
                disabled={!title || !description}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
                id="btn-save-blueprint"
              >
                Save USABILITY Blueprint
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
