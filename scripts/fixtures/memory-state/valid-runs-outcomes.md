---
schema: 1
runs:
  - id: r-0001
    steps:
      - n: 1
        skill: discover-interview-synthesis
        result: FAILED
        step_status: STOP
        artifact: null
      - n: 2
        skill: deliver-prd
        result: SKIPPED-MANUAL
        step_status: OK
        artifact: null
      - n: 3
        skill: deliver-user-stories
        result: EMPTY
        step_status: WAITING-FOR-CONFIRMATION
        artifact: null
---
