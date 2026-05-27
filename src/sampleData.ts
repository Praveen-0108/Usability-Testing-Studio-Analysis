import { TestPlan, Session } from "./types";

export const SAMPLE_TEST_PLANS: TestPlan[] = [
  {
    id: "plan-1",
    title: "SaaS Billing Dashboard Redesign",
    description: "Evaluating the updated merchant layout for invoice creation, layout search density, and tax settings customization under our new 2.0 design framework.",
    targetPersona: "Small-to-medium-sized business administrators, merchant operators, and cashflow analysts.",
    goals: [
      "Confirm task success rates for composing invoice line-items under 95 seconds.",
      "Verify visual hierarchy and search patterns on the main analytics dashboard.",
      "Confirm if users can successfully locate and apply custom tax exemptions."
    ],
    hypotheses: [
      "We believe users will overlook the 'Auto-remind' toggle because it is visual-only and has no supporting descriptive text.",
      "We anticipate low-tech participants will struggle with the table-cell active inputs, as they don't look like standard editable text fields."
    ],
    tasks: [
      {
        id: "task-1",
        title: "Create a Custom Invoice",
        description: "Navigate to the invoice compose form, add 'Acme Corp' as the recipient, and add one line item for 'Cloud Advisory Services' worth $1,500.",
        expectedSuccessCriteria: "User reaches the Invoice Summary Review dialog showing a total amount of $1,500.",
        difficulty: "Easy"
      },
      {
        id: "task-2",
        title: "Apply Partial Custom Exemption",
        description: "Configure tax regulations to override standard 8% rate with a 5% regional exemption code and verify the updated total.",
        expectedSuccessCriteria: "Invoice total updates to $1,575 and regional rate shows 'Exempt Code 5%'.",
        difficulty: "Medium"
      },
      {
        id: "task-3",
        title: "Export Quarterly Ledger Logs",
        description: "Find the granular payments table filter settings, filter the records list to include ONLY failed items from last year, and export it as CSV.",
        expectedSuccessCriteria: "Successfully applies date and status filters, and triggers the raw download prompt.",
        difficulty: "Hard"
      }
    ],
    createdAt: "2026-05-20"
  },
  {
    id: "plan-2",
    title: "Mobile Travel Booking Flow",
    description: "Usability investigation focused on the flight & hotel bundle checkout widget to identify sources of layout friction and checkout drop-offs.",
    targetPersona: "Casual vacation shoppers and frequent flyer business professionals looking for convenience.",
    goals: [
      "Assess cognitive friction during multi-step bundle selection.",
      "Identify clarity issues with extra seat upgrade selection terms."
    ],
    hypotheses: [
      "Active banner promotions on the checkout screen are mistreated as ads and ignored.",
      "A bundle item's price itemization layout is confusing, causing users to back out."
    ],
    tasks: [
      {
        id: "task-b1",
        title: "Select Flight & Hotel Bundle",
        description: "Search for a bundle trip to Seattle, pick the first recommended flight, and select the Queen Room package.",
        expectedSuccessCriteria: "Successfully appends both options to checkout kart with transparent pricing.",
        difficulty: "Easy"
      },
      {
        id: "task-b2",
        title: "Upgrade Cabin Seat",
        description: "Select extra-legroom seats on the return flight using the visual seat selector and opt-out of insurance.",
        expectedSuccessCriteria: "Adds upgrades to flight parameters and opts out of mandatory insurance popup.",
        difficulty: "Medium"
      }
    ],
    createdAt: "2026-05-24"
  }
];

export const SAMPLE_SESSIONS: Session[] = [
  {
    id: "session-1",
    planId: "plan-1",
    participantName: "Sarah Jenkins",
    participantPersona: "Retired School Teacher (Low Tech)",
    date: "2026-05-25",
    status: "Completed",
    taskResults: [
      {
        taskId: "task-1",
        status: "success",
        durationSeconds: 112,
        observations: [
          {
            id: "o-1",
            timestamp: "0:25",
            type: "general",
            notes: "Sarah read the entire layout script aloud carefully before making her initial click.",
            severity: "positive"
          },
          {
            id: "o-2",
            timestamp: "1:15",
            type: "confusion",
            notes: "Searched for a manual text box to type 'Acme Corp' rather than clicking 'Create recipient'.",
            severity: "minor"
          },
          {
            id: "o-3",
            timestamp: "1:45",
            type: "success_marker",
            notes: "Finished creating the invoice, but noted the success checkmark look was a bit small.",
            severity: "positive"
          }
        ]
      },
      {
        taskId: "task-2",
        status: "assisted",
        durationSeconds: 185,
        observations: [
          {
            id: "o-4",
            timestamp: "1:05",
            type: "confusion",
            notes: "Got completely lost on where to override tax values. Double-clicked the standard rate display thinking it would expand.",
            severity: "critical"
          },
          {
            id: "o-5",
            timestamp: "2:30",
            type: "verbal",
            notes: "Said out loud: 'Why are these controls hidden under advanced settings? I would have never looked there!'",
            severity: "major"
          },
          {
            id: "o-6",
            timestamp: "2:50",
            type: "general",
            notes: "Succeeded only after the moderator pointed out the small Cogwheel icon to edit standard settings details.",
            severity: "minor"
          }
        ]
      },
      {
        taskId: "task-3",
        status: "failed",
        durationSeconds: 240,
        observations: [
          {
            id: "o-7",
            timestamp: "1:30",
            type: "error_marker",
            notes: "Applied calendar filter but accidentally clicked 'Reset all' instead of the tiny 'Search database' button.",
            severity: "major"
          },
          {
            id: "o-8",
            timestamp: "3:40",
            type: "verbal",
            notes: "Expressed deep fatigue and said: 'I can't tell if this table has filtered things or not. The text is too light to read.'",
            severity: "critical"
          },
          {
            id: "o-9",
            timestamp: "4:00",
            type: "general",
            notes: "Requested to skip this task as navigation became impossible.",
            severity: "critical"
          }
        ]
      }
    ],
    susAnswers: [3, 4, 3, 4, 2, 4, 2, 4, 1, 4], // SUS Score calculated from raw scale: (total offset)*2.5 => sum of inputs is transformed
    // Calculation:
    // Odd inputs (1, 3, 5, 7, 9) contribute (x - 1)
    // Even inputs (2, 4, 6, 8, 10) contribute (5 - x)
    // Here:
    // Inputs: Q1=3, Q2=4, Q3=3, Q4=4, Q5=2, Q6=4, Q7=2, Q8=4, Q9=1, Q10=4
    // Odd: (3-1) + (3-1) + (2-1) + (2-1) + (1-1) = 2 + 2 + 1 + 1 + 0 = 6
    // Even: (5-4) + (5-4) + (5-4) + (5-4) + (5-4) = 1 + 1 + 1 + 1 + 1 = 5
    // Total = 11. 11 * 2.5 = 27.5
    susScore: 27.5,
    overallNotes: "Sarah struggled with multi-level nested interactive panels, finding the visual hierarchy ambiguous. Clearer text anchors and larger, explicitly labeled buttons are heavily recommended for older audiences.",
    positives: ["Understands traditional text receipts instantly", "Liked the warm color styling palette of the review dialog"],
    painPoints: ["Tiny trigger toggle controls are invisible", "Over-reliance on icon-only navigation elements causing severe mental traps"]
  },
  {
    id: "session-2",
    planId: "plan-1",
    participantName: "Alex Patel",
    participantPersona: "Financial Risk Analyst (Medium-High Tech)",
    date: "2026-05-26",
    status: "Completed",
    taskResults: [
      {
        taskId: "task-1",
        status: "success",
        durationSeconds: 43,
        observations: [
          {
            id: "o-10",
            timestamp: "0:10",
            type: "success_marker",
            notes: "Instantly spotted invoice command button and key inputs.",
            severity: "positive"
          },
          {
            id: "o-11",
            timestamp: "0:40",
            type: "general",
            notes: "Complained about being forced to use dropdowns rather than keyboard commands for input validation.",
            severity: "minor"
          }
        ]
      },
      {
        taskId: "task-2",
        status: "success",
        durationSeconds: 58,
        observations: [
          {
            id: "o-12",
            timestamp: "0:25",
            type: "general",
            notes: "Spotted the small Tax exemption cog easily but asked why it was not focusable by standard keyboard tabs.",
            severity: "minor"
          }
        ]
      },
      {
        taskId: "task-3",
        status: "success",
        durationSeconds: 95,
        observations: [
          {
            id: "o-13",
            timestamp: "0:30",
            type: "success_marker",
            notes: "Easily sorted payments columns and applied correct status filters.",
            severity: "positive"
          },
          {
            id: "o-14",
            timestamp: "1:20",
            type: "verbal",
            notes: "Remarked: 'The loading state before CSV trigger is extremely nice and confidence-inducing.'",
            severity: "positive"
          }
        ]
      }
    ],
    susAnswers: [5, 1, 4, 1, 5, 1, 5, 1, 4, 1],
    // Calculation:
    // Odd: (5-1)+(4-1)+(5-1)+(5-1)+(4-1) = 4 + 3 + 4 + 4 + 3 = 18
    // Even: (5-1)+(5-1)+(5-1)+(5-1)+(5-1) = 4 * 5 = 20
    // Total = 38 * 2.5 = 95
    susScore: 95,
    overallNotes: "Alex navigated tasks swiftly and had high confidence, expressing appreciation for clear feedback logs, but noted tab indices and keyboard shortcut omissions.",
    positives: ["Rapid transitions and responsive load feedbacks", "Table layouts are clean and high-density, perfect for power-use checks"],
    painPoints: ["Omission of native browser focus tabs", "Manual drop-downs slowing down billing input speeds"]
  }
];
