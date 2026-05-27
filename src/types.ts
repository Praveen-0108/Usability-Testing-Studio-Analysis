export interface Task {
  id: string;
  title: string;
  description: string;
  expectedSuccessCriteria: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface TestPlan {
  id: string;
  title: string;
  description: string;
  targetPersona: string;
  goals: string[];
  hypotheses: string[];
  tasks: Task[];
  createdAt: string;
}

export interface Observation {
  id: string;
  timestamp: string; // e.g. "0:45"
  type: 'confusion' | 'verbal' | 'success_marker' | 'error_marker' | 'general';
  notes: string;
  severity: 'critical' | 'major' | 'minor' | 'positive';
}

export interface TaskResult {
  taskId: string;
  status: 'success' | 'assisted' | 'failed';
  durationSeconds: number;
  observations: Observation[];
}

export interface Session {
  id: string;
  planId: string;
  participantName: string;
  participantPersona: string;
  date: string;
  status: 'Completed' | 'In-Progress';
  taskResults: TaskResult[]; // indexed or matched by taskId
  susAnswers: number[]; // 10 answers (1 to 5)
  susScore: number;
  overallNotes: string;
  positives: string[];
  painPoints: string[];
}

export interface ParticipantPersona {
  id: string;
  name: string;
  age: number;
  occupation: string;
  techLevel: 'Low' | 'Medium' | 'High';
  avatar: string;
  personality: string;
  quote: string;
  behaviors: string[]; // how they typically behave in a usability test
}

export interface AIReport {
  executiveSummary: string;
  susAnalysis: string;
  completionAnalysis: string;
  majorIssues: {
    title: string;
    description: string;
    severity: 'Critical' | 'Major' | 'Minor';
    evidence: string;
    recommendation: string;
  }[];
  designSuggestions: {
    element: string;
    before: string;
    after: string;
    reasoning: string;
  }[];
}
