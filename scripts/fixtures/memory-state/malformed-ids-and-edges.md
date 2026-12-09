---
schema: 1
artifacts:
  - id: a-0001
    skill: deliver-prd
    title: "Bare counter"
    produced: 2026-08-07
    provenance: decision
    derived_from: [a-20260807-aaaa, a-20260807-nope]
  - id: a-20260807-aaaa
    skill: deliver-prd
    title: "Cycle half"
    produced: 2026-08-07
    provenance: decision
    derived_from: [a-20260807-bbbb]
  - id: a-20260807-bbbb
    skill: deliver-prd
    title: "Cycle other half"
    produced: 2026-08-07
    provenance: decision
    derived_from: [a-20260807-aaaa]
  - id: a-20260807-bbbb
    skill: deliver-prd
    title: "Duplicate id, hash without path"
    produced: 2026-08-07
    provenance: decision
    hash: sha256:abc
---
