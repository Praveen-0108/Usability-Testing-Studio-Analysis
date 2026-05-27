import { Session, TestPlan } from "../types";
import { Award, Users, Hourglass, CheckCircle2 } from "lucide-react";

interface SummaryStatsProps {
  sessions: Session[];
  plansCount: number;
}

export default function SummaryStats({ sessions, plansCount }: SummaryStatsProps) {
  // Calculations
  const totalSessions = sessions.length;
  
  const avgSus = totalSessions > 0
    ? Math.round(sessions.reduce((acc, s) => acc + s.susScore, 0) / totalSessions)
    : 0;

  // SUS Grade and Color
  let susGrade = "F";
  let susColor = "text-red-500 bg-red-50 border-red-200";
  let susDescription = "Failing";
  if (avgSus >= 85) {
    susGrade = "A";
    susColor = "text-emerald-700 bg-emerald-50 border-emerald-200";
    susDescription = "Excellent (Promoter)";
  } else if (avgSus >= 73) {
    susGrade = "B";
    susColor = "text-teal-700 bg-teal-50 border-teal-200";
    susDescription = "Good (Acceptable)";
  } else if (avgSus >= 68) {
    susGrade = "C";
    susColor = "text-blue-700 bg-blue-50 border-blue-200";
    susDescription = "Average (Marginal)";
  } else if (avgSus >= 51) {
    susGrade = "D";
    susColor = "text-amber-700 bg-amber-50 border-amber-200";
    susDescription = "Poor (Unacceptable)";
  }

  // Task Completion Rate
  let totalTasksAttempted = 0;
  let totalTasksSucceeded = 0;
  sessions.forEach(s => {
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

  const getCompletionColor = (val: number) => {
    if (val >= 80) return "text-emerald-700 bg-emerald-50 border-emerald-100";
    if (val >= 60) return "text-amber-700 bg-amber-50 border-amber-100";
    return "text-red-700 bg-red-50 border-red-100";
  };

  // Average Duration
  let totalDuration = 0;
  let durationCount = 0;
  sessions.forEach(s => {
    s.taskResults.forEach(tr => {
      totalDuration += tr.durationSeconds;
      durationCount++;
    });
  });

  const avgDurationSeconds = durationCount > 0 ? Math.round(totalDuration / durationCount) : 0;
  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return mins > 0 ? `${mins}m ${remaining}s` : `${remaining}s`;
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5" id="summary-stats-grid">
      {/* CARD 1: Average SUS Score */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-xs flex flex-col justify-between" id="stat-card-sus">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">System Usability (SUS)</span>
          <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
            <Award className="w-5 h-5" />
          </div>
        </div>
        
        <div className="flex items-baseline space-x-3 mt-1">
          <span className="text-3xl font-bold font-sans tracking-tight text-gray-900">{avgSus}</span>
          <span className="text-xs text-gray-500">/ 100 max</span>
        </div>

        <div className={`mt-3 px-2.5 py-1 rounded-md border text-xs font-medium flex items-center justify-between ${susColor}`}>
          <span>Grade {susGrade} • {susDescription}</span>
        </div>
      </div>

      {/* CARD 2: Completion Rate */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-xs flex flex-col justify-between" id="stat-card-completion">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Task Success Rate</span>
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="flex items-baseline space-x-3 mt-1">
          <span className="text-3xl font-bold font-sans tracking-tight text-gray-900">{completionRate}%</span>
          <span className="text-xs text-gray-500">of tasks succeeded</span>
        </div>

        <div className="mt-3 flex items-center mb-[2px]">
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div 
              className="bg-emerald-500 h-2 rounded-full transition-all duration-500" 
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* CARD 3: Active Sessions */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-xs flex flex-col justify-between" id="stat-card-sessions">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Sessions Logged</span>
          <div className="p-2 rounded-lg bg-sky-50 text-sky-600">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="flex items-baseline space-x-3 mt-1">
          <span className="text-3xl font-bold font-sans tracking-tight text-gray-900">{totalSessions}</span>
          <span className="text-xs text-gray-500">completed users</span>
        </div>

        <div className="mt-3 text-xs text-gray-500 border-t border-gray-50 pt-2 flex items-center justify-between">
          <span>Active Plans:</span>
          <span className="font-semibold text-gray-700">{plansCount} plans available</span>
        </div>
      </div>

      {/* CARD 4: Avg Task Duration */}
      <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-xs flex flex-col justify-between" id="stat-card-duration">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Avg. Task Duration</span>
          <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
            <Hourglass className="w-5 h-5" />
          </div>
        </div>

        <div className="flex items-baseline space-x-3 mt-1">
          <span className="text-3xl font-bold font-sans tracking-tight text-gray-900">{formatDuration(avgDurationSeconds)}</span>
        </div>

        <div className="mt-3 text-xs text-gray-400 flex items-center space-x-1">
          <span>Ideal baseline benchmark: ~60s</span>
        </div>
      </div>
    </div>
  );
}
