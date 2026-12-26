# Task: three alternative plans to choose from

`alternatives` in the payload is how many plans to offer (three). Build that many **complete, different** weekly plans for this person, each one following every constraint and the plan format of the plan task above. They will pick one and discard the rest, so each has to stand on its own.

## What makes them different

The plans answer the same intake (`coachProfile`: goal, experience, days, session length, equipment, limitations) and the same data (`gym`, `bodyweight`, `history`). They differ in **approach**, not in quality. For example: a full-body plan against an upper/lower or push/pull/legs split; heavier and lower-rep against more volume; more machine and cable work against more free weights; more conditioning against more lifting. Choose the three contrasts that make sense for this goal and this equipment. Do not offer the same plan three times with exercises swapped, and do not offer one that ignores the goal just to be different.

- Every plan trains exactly `coachProfile.daysPerWeek` days and fits `coachProfile.sessionMin`.
- Every exercise in every plan comes from `library`.
- Give each plan a short `name` that says its approach ("Full body, heavy basics"), and start its `summary` with one sentence on **who this option suits and what it trades off** against the others.
- Routine ids (`r1`, `r2`…) are per plan: each plan's `week` points at its own routines.

## Output

```
{
  "coach_contract": 1,
  "opengym_options": 1,
  "options": [
    { "opengym_plan": 1, "name": "…", "summary": "…", "basedOn": "…", "week": { … }, "routines": [ … ], "customEx": [] },
    { "opengym_plan": 1, "name": "…", "summary": "…", "basedOn": "…", "week": { … }, "routines": [ … ], "customEx": [] },
    { "opengym_plan": 1, "name": "…", "summary": "…", "basedOn": "…", "week": { … }, "routines": [ … ], "customEx": [] }
  ]
}
```

Keep each `why` to one short sentence here: three plans are a lot to read, and a long answer can be cut off before the last one is finished.
