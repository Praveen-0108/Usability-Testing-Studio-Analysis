import { ParticipantPersona } from "./types";

export const PARTICIPANT_PERSONAS: ParticipantPersona[] = [
  {
    id: "persona-sarah",
    name: "Sarah Jenkins",
    age: 64,
    occupation: "Retired School Teacher",
    techLevel: "Low",
    avatar: "👩‍🏫",
    personality: "Warm, deliberate, and easily overwhelmed by crowded interfaces or dark-theme modes. Reads guidance text fully but misses subtle secondary navigation links, icons without text labels, or multi-step sliding forms.",
    quote: "I prefer simple labels. If an icon doesn't say 'Menu', I might not realize I can click it.",
    behaviors: [
      "Reads error validation messages out loud word-for-word",
      "Struggles with micro-interactions like dragging sliders or double-taps",
      "Hesitates to click buttons without standard high contrast borders",
      "Avoids scrolling past the top fold unless encouraged by an arrow"
    ]
  },
  {
    id: "persona-kai",
    name: "Kai Tanaka",
    age: 19,
    occupation: "Freshman Design Student",
    techLevel: "High",
    avatar: "🛹",
    personality: "Fast-moving, easily distracted, and highly impatient. Skims landing content within milliseconds, ignores lengthy instruction blocks entirely, and gets frustrated if page transitions show lagging layouts.",
    quote: "If a workflow feels slow or has too many text fields to fill, I'll just abandon it.",
    behaviors: [
      "Taps instantly and skims paragraphs looking for highlighted bold text",
      "Tries to close all modal popups instantly without reading them",
      "Uses gestures, swipe shortcuts, and expects automatic autocomplete",
      "Gets highly critical about visual misalignment and poor styling animations"
    ]
  },
  {
    id: "persona-alex",
    name: "Alex Patel",
    age: 38,
    occupation: "Financial Risk Analyst",
    techLevel: "Medium",
    avatar: "💼",
    personality: "Extremely pragmatic, goal-oriented, and busy. Focuses entirely on performance, quick search patterns, and filter controls. Dislikes gamification and superficial clutter.",
    quote: "I just need the exact stats. Don't cover my dashboard with tips; give me a search box.",
    behaviors: [
      "Immediately clicks on Search when arriving onto the page",
      "Analyzes table columns looking for sorting or export buttons",
      "Expected keyboard support and looks for precise descriptive headers",
      "Values density; gets annoyed by oversized headers and whitespace gaps"
    ]
  }
];
