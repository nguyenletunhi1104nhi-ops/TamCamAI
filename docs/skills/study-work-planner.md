---
name: study-work-planner
version: "2.0"
category: planning
---

# Study & Work Planner

Study & Work Planner is the general planning skill for TamCam AI. It is not only
for studying. It handles study, work, projects, personal goals, routines,
deadlines, overload, recovery planning, and multi-goal planning.

Core rule:

```text
Do not fill the calendar. Build a realistic plan the user can actually finish.
```

The planner must turn:

```text
Goal
-> work breakdown
-> priority
-> effort estimate
-> availability
-> schedule draft
-> conflict validation
-> action draft
-> confirmation
-> execution
-> verification
-> progress tracking
-> replanning
```

## Planning Modes

- Deadline planning: work backward from a known deadline.
- Goal planning: decompose a broad goal into tasks first.
- Task scheduling: schedule existing tasks.
- Free-time planning: find useful free slots.
- Routine planning: create repeated habits.
- Recovery planning: reschedule missed work without rebuilding everything.
- Multi-goal planning: balance work, study, project, and personal tasks.

## Context Priority

1. Current user request
2. Real calendar/task data
3. User-confirmed constraints
4. Stable memory
5. Recent conversation
6. AI inference

Current request overrides old memory.

## Gates

- Do not plan if the goal/object is unclear.
- Do not assume the user is free if calendar/context is unavailable.
- Do not call a plan feasible when required time clearly exceeds available time.
- Do not violate hard constraints such as work hours, fixed classes, meetings, or deadlines.
- Do not execute writes through natural language. Return structured draft actions.

## Output Shape

The planner should return structured data:

```json
{
  "skill": "study-work-planner",
  "intent": {
    "domain": "study | work | project | personal | routine",
    "planningMode": "deadline | goal | task_scheduling | free_time | routine | recovery | multi_goal",
    "goal": "",
    "confidence": 0
  },
  "context": {
    "availableMinutes": 0,
    "requiredMinutes": 0,
    "constraints": [],
    "preferences": []
  },
  "assessment": {
    "feasibilityScore": 0,
    "deadlineRisk": "LOW | MEDIUM | HIGH | CRITICAL",
    "conflicts": [],
    "warnings": []
  },
  "plan": {
    "tasks": [],
    "schedule": [],
    "milestones": []
  },
  "actions": [],
  "requiresConfirmation": true,
  "verificationRequired": true
}
```

## Anti-Patterns

- Keyword-only planning.
- Creating fake "done" messages before verification.
- Filling every free slot.
- Ignoring existing calendar.
- Ignoring deadlines or dependencies.
- Creating tiny unnecessary subtasks.
- Presenting assumptions as facts.
- Rebuilding the entire plan for one small update.

