---
schema: 1
updated: 2026-08-07
phase: deliver   # a Triple Diamond phase
active_initiative: "Onboarding revamp"
memory_auto_append: false
artifacts:
  - id: a-20260807-b17c
    skill: deliver-prd
    title: "Onboarding PRD"
    path: docs/prd/onboarding.md
    produced: 2026-08-07
    provenance: decision
    hash: sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
    hash_at_confirm: sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb
    derived_from: [a-20260805-3f9a]
  - id: a-20260805-3f9a
    skill: discover-interview-synthesis
    title: "Onboarding interviews synthesis"
    produced: 2026-08-05
    provenance: interpretation
    summary: "5 interviews; 3 personas emerged"
runs:
  - id: r-0003
    chain: [discover-interview-synthesis, deliver-prd]
    steps:
      - n: 1
        skill: discover-interview-synthesis
        result: EMPTY
        step_status: WAITING-FOR-CONFIRMATION
        artifact: null
      - n: 2
        skill: deliver-prd
        result: PRODUCED
        step_status: OK
        artifact: a-20260807-b17c
---

## Decisions

- 2026-08-07: ship onboarding v2 (deliver-prd)
