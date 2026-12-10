# PM Skills Sample Library

205 sample outputs across 63 PM skills of the current 68-skill catalog. The 5 sub-agent dispatch skills have their samples at `library/sub-agent-samples/` instead of here. v2.18.0 added 12 samples across the 4 new phase skills (discover-market-sizing, define-prioritization-framework, discover-journey-map, measure-survey-analysis). Organized into three narrative threads that follow fictional product teams through the full Triple Diamond lifecycle plus the v2.15.0 Foundation Sprint and Design Sprint families. Each sample is a complete, realistic artifact that shows what a PM team would produce when invoking a pm-skills slash command against a real product context. Utility skills have single-thread samples (storevine) demonstrating their meta-skill outputs. Meeting-family skills (foundation-meeting-*) have three samples per skill (one per thread) following the SAMPLE_CREATION.md thread standards. Sprint-family skills (tool-foundation-sprint-* and tool-design-sprint-*) also have three samples per skill, with each thread carrying a coherent end-to-end FS+DS arc.

## Table of Contents

- [What Is This?](#what-is-this)
- [The Three Narrative Threads](#the-three-narrative-threads)
- [Why Three Different Prompt Styles?](#why-three-different-prompt-styles)
- [How Each Sample Is Structured](#how-each-sample-is-structured)
- [Data Integrity Rules](#data-integrity-rules)
- [Sample Creation Standards](SAMPLE_CREATION.md)
- [Thread Profiles (machine-readable)](THREAD_PROFILES.md)
- [Browse by Skill](#browse-by-skill)
- [Browse by Company](#browse-by-company)
  - [Storevine (B2B Ecommerce)](#storevine--b2b-ecommerce-platform)
  - [Brainshelf (Consumer PKM)](#brainshelf--consumer-pkm-app)
  - [Workbench (Enterprise Collaboration)](#workbench--enterprise-collaboration-software)

---

## What Is This?

This folder contains 205 sample outputs, decomposing by release cohort as follows (115 pre-v2.15.0 + 45 v2.15.0 Sprint Skills additions + 12 v2.18.0 content-skill additions + 3 v2.23.0 foundation addition + 3 v2.26.0 workflow-builder addition + 18 v2.28.0 foundation addition + 3 v2.29.0 foundation addition + 2 v2.33.0 project-memory pair + 1 v2.33.0 Model Choice sample + 1 Model Trace Capture follow-on sample + 1 Agent Execution Contract follow-on sample + 1 v2.36.0 AI Behavior and Evaluation sample):

**Pre-v2.15.0 (115 samples):**

- **75 canonical-thread phase-skill samples** . 3 per thread (storevine / brainshelf / workbench) × 25 phase skills
- **12 foundation-persona samples** . 4 variants per thread (product brief, product detailed, marketing brief, marketing detailed) × 3 threads
- **3 foundation-lean-canvas samples** . 1 per thread (companion HTML rendering files exist alongside but are not counted as separate samples)
- **7 single-thread samples** . utility skills (mermaid-diagrams, pm-skill-builder, pm-skill-iterate, pm-skill-validate, slideshow-creator, update-pm-skills) and deliver-acceptance-criteria, all storevine-only
- **15 foundation-meeting-* family samples** . 3 per skill × 5 skills (agenda, brief, recap, synthesize, stakeholder-update), one per thread
- **3 foundation-okr-writer samples** . 1 per thread (storevine, brainshelf, workbench), introduced in v2.12.0 as the first half of the OKR Skills set

**v2.15.0 Sprint Skills additions (45 samples):**

- **21 tool-foundation-sprint-* samples** . 3 per skill x 7 skills (readiness, brief, basics, differentiation, approach-options, magic-lenses, founding-hypothesis); each thread tells an end-to-end Foundation Sprint arc
- **21 tool-design-sprint-* samples** . 3 per skill x 7 skills (readiness, brief, map-and-target, sketch, decide-and-storyboard, prototype-plan, test-and-score); each thread tells an end-to-end Design Sprint arc that continues from its Foundation Sprint
- **3 tool-note-and-vote samples** . 1 per thread; demonstrates the standalone group-decision mechanic shared across both sprint families

**v2.18.0 content-skill additions (12 samples):**

- **12 phase-skill samples** - 3 per thread (storevine / brainshelf / workbench) x 4 new skills (discover-market-sizing, define-prioritization-framework, discover-journey-map, measure-survey-analysis)

**v2.23.0 foundation addition (3 samples):**

- **3 foundation-prioritized-action-plan samples** - 1 per thread (storevine Campaigns second-send stall, brainshelf Resurface bimodal engagement, workbench Blueprints approval-gate stall); each shows the Theory of Constraints + Cynefin plan, with the brainshelf case classified Complex (probe-based, no High markers)

**v2.26.0 workflow-builder addition (3 samples):**

- **3 utility-pm-workflow-builder samples** - 1 per thread (storevine campaign-launch workflow, brainshelf digest-experiment loop, workbench enterprise-rollout review)

**v2.28.0 foundation addition (18 samples):**

- **6 per thread x foundation-stakeholder-briefings** - master document plus audience-tailored briefings, one per stakeholder lens, each a traceable projection of the master

**v2.29.0 foundation addition (3 samples):**

- **3 foundation-build-risk-review samples** - 1 per thread (storevine bulk price-update feature request, brainshelf AI auto-tagging idea, workbench enterprise knowledge-base bet); each a Build Risk Review with a single biggest risk, a graded evidence ledger, a verdict, and a no-code validation step

**AI conditional-section follow-on (2 samples):**

- **1 measure-instrumentation-spec sample** - Brainshelf Resurface explanation diagnostics, demonstrating Model Trace Capture and planned claim-level QA coverage

- **1 deliver-prd sample** - Brainshelf send-time controls, demonstrating the Agent Execution Contract section for an executor working without the authoring context

**v2.36.0 AI conditional-section addition (1 sample):**

- **1 deliver-prd AI Behavior and Evaluation sample** - a Workbench Blueprints Assist PRD, the AI Behavior and Evaluation variant of the original Workbench PRD sample. Refusal and abstention are written as evidenced release requirements, and the evaluation plan names its slices and floors instead of borrowing a case count

75 + 12 + 3 + 7 + 15 + 3 + 21 + 21 + 3 + 12 + 3 + 3 + 18 + 3 + 2 + 1 + 2 + 1 = 205 itemized, which matches the on-disk corpus exactly. If you add a sample, update the headline total, its release cohort, and this line together.

The samples serve two purposes:

1. **Browsability.** If you are evaluating pm-skills for the first time, you can open any sample and see the full artifact a skill produces, including the prompt that generated it.
2. **Contributor calibration.** If you are writing a new skill or modifying an existing one, these samples show the level of detail, structure, and tone that a well-executed skill output should achieve.

These are not training data, not MCP endpoints, and not API documentation. They are concrete, self-contained examples.

Authoring and maintenance rules for this library are defined in [SAMPLE_CREATION.md](SAMPLE_CREATION.md).

---

## The Three Narrative Threads

Every sample belongs to one of three fictional companies. Each company represents a different product type, team size, and stage of maturity. All three threads follow the same structure: a single feature arc that progresses from early discovery research through iteration and refinement, spanning all six Triple Diamond phases (Discover, Define, Develop, Deliver, Measure, Iterate).

The `foundation-persona` samples are a cross-cutting addition in `v2.5.0`: they sit outside the six phase lanes and provide story-first persona outputs for product and marketing modes.

Competitor names within samples are real. Storevine, Brainshelf, and Workbench are fictional.

| Thread | Product Type | Stage | Feature Arc | Real Competitors Referenced |
|--------|-------------|-------|-------------|---------------------------|
| **Storevine** | B2B all-in-one ecommerce platform | Series A, ~70 employees, ~15K merchants | Campaigns: built-in email/SMS re-engagement | Shopify, Squarespace, Wix, Klaviyo, Mailchimp |
| **Brainshelf** | Consumer PKM / read-later app | Post-seed, ~20 employees, ~85K registered users | Resurface: contextual morning email digest | Readwise, Raindrop.io, Omnivore, Instapaper |
| **Workbench** | Enterprise collaboration platform | Series B, ~200 employees, ~500 enterprise customers | Blueprints: doc templates with required sections and approval gates | Confluence, Notion, Coda, Monday.com |

---

## Why Three Different Prompt Styles?

PM teams do not all write prompts the same way. A PM at a 200-person enterprise company with a full stakeholder map and prior research artifacts writes a very different prompt than a PM at a 20-person startup who is moving fast with minimal formal documentation. The three threads deliberately model this variation so that the sample library shows realistic prompt quality across the spectrum, not just the idealized version.

**Storevine prompts are organized.** They reference prior work, include structured context, and provide clear scope boundaries. This reflects a PM who has time to prepare structured notes before invoking a skill. If you are the kind of PM who keeps a research repository and links to prior artifacts, Storevine prompts will feel familiar.

**Brainshelf prompts are rough and casual.** They provide enough context to produce a good artifact but skip the polish. Bullet points, shorthand, and incomplete sentences are common. This reflects a lean team moving fast where the PM wears multiple hats and does not have time for formal briefs. If you are shipping features in two-week sprints with a small team, Brainshelf prompts will feel familiar.

**Workbench prompts are the most complete and structured.** They include full stakeholder lists, quantified baselines, explicit metric definitions, and references to prior research. This reflects an enterprise PM who operates in a high-documentation environment where every artifact needs to withstand scrutiny from legal, compliance, and executive stakeholders. If you work in enterprise product management, Workbench prompts will feel familiar.

The skill outputs are equally thorough regardless of prompt style. The difference is in how much context the PM provides up front versus how much the skill infers or asks for.

---

## How Each Sample Is Structured

Every sample file follows a consistent three-section format:

**Scenario** (2-4 sentences) describes the company, team, and the specific PM problem that motivates the artifact. Fictional metrics carry a `[fictional]` marker. Real industry data is cited in Source Notes (3-5 bullets, public sources only).

**Prompt** contains the realistic slash command the PM typed to invoke the skill. Prompt quality varies by thread (see above). The prompt is always a fenced code block showing exactly what the PM entered.

**Output** is the complete artifact, following every section from the skill's `references/TEMPLATE.md` in order. No sections are skipped. No placeholder text remains. Every invented observation carries a `[fictional]` marker, as defined in [the `[fictional]` convention](#the-fictional-convention) below.

---

## Data Integrity Rules

### The `[fictional]` convention

A sample shows what a skill produces from its input. In real use a skill must never invent evidence, so anything a sample asserts beyond its input is marked as illustration with `[fictional]`. The convention applies to every library sample in this folder and to every skill's `references/EXAMPLE.md`.

**The test is provenance, not form.** In a sample's Output, a claim carries the marker unless one of two things supplies it: the sample's input, meaning the Scenario and Prompt sections before `## Output`, or a public source cited in the Source Notes. A claim the input supplies keeps whatever marking it carries there, so a figure marked in the Scenario stays marked wherever the Output repeats it. Ask "does the input or a cited source supply this?", not "is this a number?" or "is this on a list?". A closed list of what to mark has been wrong before, each time by omitting an item that sat in the sentence it annotated. A skill's `EXAMPLE.md` has no input section, so every observation in it is invented unless a cited public source supplies it.

**Mark observations, not decisions.** An observation claims the world is a certain way: something measured, found, reported, said or done. A decision is a choice the artifact itself makes, such as a target, a threshold, a limit, a rollout percentage or a scope cut. Mark observations and leave decisions unmarked. The test is not where a claim sits but whether it says the world is a certain way, so a scope justification such as "standard patterns cover most use cases" is an observation phrased as a decision, and it is marked.

**Numbers are the obvious case, not the only one.** The marker also covers:

- **Asserted method:** how evidence was gathered or checked, including the number and kind of participants, interview format, session length, delivery mode, field period, recruitment design, compensation, coding procedure, the order in which steps happened, and how an evaluation set was built, labeled or scored.
- **Asserted events and durations:** "spent eight months rebuilding sender reputation" claims something happened, even though it reads as narrative.
- **Quotes** attributed to a user, participant or stakeholder that the input does not supply.
- **Sources named as evidence:** a ticket export, an audit-log review, an analytics query, a survey.

Unmarked method is what makes an invented synthesis read as corroborated, and an artifact that consumes it inherits that false weight.

**Placement.** Put the marker directly after the claim it covers. One marker covers one claim, so a sentence that asserts three invented things carries three markers. A notice at the start of a wholly invented section, such as an evidence ledger, may be added, but it supplements the inline markers and never replaces them: a reader who lands mid-section reads the claim, not the notice.

**Edge cases, ruled 2026-10-16.** The first sweep of every skill's `EXAMPLE.md` showed five places the rules above left open.

- **Code fences.** Prose and plain-text fences, including ASCII charts, take inline markers like any other text. A JSON, YAML, diagram or code fence instead takes one line directly above it: "Values in the block below are [fictional]." This is the one place a notice replaces inline markers, because a marker inside the block would break its syntax.
- **Headings.** A claim inside a heading is marked like any other claim, as in "### Expert 2: Dr. Chen, 15 years observing reader behavior [fictional]". Only pure structure, such as "### Round 2", is scaffolding.
- **Real companies.** Stable public facts about a real company are not marked: its founding year, listing, ownership and documented product capabilities. Anything scenario-specific or date-sensitive is marked: pricing, funding, market share and feature ratings.
- **A thread team's own process.** The team's votes, polls and sign-offs, such as a dot count on a sketch, are the artifact's own decision record and are not marked.
- **Restated claims.** Every occurrence is marked, because a reader who lands mid-section reads the claim, not an earlier marker.

**Edge cases, ruled 2026-10-17.** The sweep of the library samples showed three more.

- **Positional charts.** An ASCII chart whose invented content is where items sit, such as a positioning map or a 2x2, takes the code-fence notice line instead of inline markers, because no marker can attach to a position. An ASCII chart that shows numbers or claims as text still takes inline markers.
- **Persona narrative.** A persona's archetype narrative, meaning its traits, routines, scenes, dialogue and objections, is the artifact's own construction and is not marked. Evidence inside a persona is marked: a statistic, a count, a research finding, a quote attributed to a research participant, or a named source.
- **A thread team's own attributes.** A team member's role, background or prior employer, and the thread company's funding stage or team size, are scenario setup like the names, and are not marked. The thread company's business metrics, such as customer counts, revenue, rates and usage, are observations and are marked.

**Never marked:** the three thread companies and their team members, which are fictional by definition, along with the team's roles, backgrounds and size, and its own votes, polls and sign-offs; a persona's archetype narrative; real competitor and vendor names, and stable public facts about them; decisions the artifact makes; and the artifact's own scaffolding, such as structural headings, requirement IDs and its own date.

**What the check covers.** `scripts/check-sample-no-fabricated-metrics.mjs` is an advisory heuristic that flags only percentages. It scans both places the convention applies: library samples, where the input is the region before `## Output`, and every skill's `references/EXAMPLE.md`, where the input is empty. It cannot tell a decision from an invented observation, so it also flags targets and thresholds that are correctly left unmarked. Passing it does not mean a file follows this convention, and a finding does not mean the file breaks it.

**Source Notes** cite real, public sources when industry context or market data anchors the scenario. All URLs are publicly accessible with no paywalls and no internal links.

**Competitor names** are real throughout. Shopify, Readwise, Confluence, Klaviyo, and their peers are named directly. Only the three thread companies (Storevine, Brainshelf, Workbench) are fictional.

---

## Sample Creation Standards

For naming, content quality, frontmatter, and README update workflow standards, use [SAMPLE_CREATION.md](SAMPLE_CREATION.md).

---

## Thread Profiles

For machine-readable per-thread metadata (identity, stage, prompt style, character naming convention, sample-suffix patterns, scenario archetypes), use [THREAD_PROFILES.md](THREAD_PROFILES.md). It is the structured contract that tooling reads from; this README is the human-readable counterpart.

---

## Browse by Skill

Each row links to three sample outputs for the same skill, one per thread, with additional variants described below. The foundation-persona skill has expanded coverage: 4 samples per thread (product brief, product detailed, marketing brief, marketing detailed) to demonstrate both modes at both depth levels. And `discover-interview-synthesis` and `deliver-prd` each carry a second Storevine sample, suffixed `_sms-optin`, which together demonstrate the project-memory handoff: the synthesis records its personas, and the PRD written afterward reads them instead of having them pasted in. Read the two Prompt blocks side by side; that contrast is the point of the pair. The Brainshelf instrumentation spec also has a model-trace variant covering diagnostic capture for generated Resurface explanations. The Brainshelf `deliver-prd` sample also has a second sample, suffixed `_send-time-controls`, covering send-time controls and quiet hours and demonstrating the Agent Execution Contract section.

| Phase | Skill | What It Produces | Storevine | Brainshelf | Workbench |
|-------|-------|-----------------|-----------|------------|-----------|
| Foundation | lean-canvas | One-page business thesis across nine interlocking blocks (problem, customer, UVP, solution, channels, revenue, cost, metrics, unfair advantage) | [storevine](foundation-lean-canvas/sample_foundation-lean-canvas_storevine_campaigns.md) | [brainshelf](foundation-lean-canvas/sample_foundation-lean-canvas_brainshelf_resurface.md) | [workbench](foundation-lean-canvas/sample_foundation-lean-canvas_workbench_blueprints.md) |
| Foundation | persona (product) | Story-first product persona dossier with evidence and confidence | [brief](foundation-persona/sample_foundation-persona_storevine_product-brief-campaigns.md) / [detailed](foundation-persona/sample_foundation-persona_storevine_product-detailed-campaigns.md) | [brief](foundation-persona/sample_foundation-persona_brainshelf_product-brief-resurface.md) / [detailed](foundation-persona/sample_foundation-persona_brainshelf_product-detailed-resurface.md) | [brief](foundation-persona/sample_foundation-persona_workbench_product-brief-blueprints.md) / [detailed](foundation-persona/sample_foundation-persona_workbench_product-detailed-blueprints.md) |
| Foundation | persona (marketing) | Story-first marketing persona dossier with evidence and confidence | [brief](foundation-persona/sample_foundation-persona_storevine_marketing-brief-campaigns.md) / [detailed](foundation-persona/sample_foundation-persona_storevine_marketing-detailed-campaigns.md) | [brief](foundation-persona/sample_foundation-persona_brainshelf_marketing-brief-resurface.md) / [detailed](foundation-persona/sample_foundation-persona_brainshelf_marketing-detailed-resurface.md) | [brief](foundation-persona/sample_foundation-persona_workbench_marketing-brief-blueprints.md) / [detailed](foundation-persona/sample_foundation-persona_workbench_marketing-detailed-blueprints.md) |
| Foundation | meeting-agenda | Attendee-facing agenda with time-boxed topics, type tags, and attendee prep | [storevine](foundation-meeting-agenda/sample_foundation-meeting-agenda_storevine_campaigns-kickoff.md) | [brainshelf](foundation-meeting-agenda/sample_foundation-meeting-agenda_brainshelf_resurface-algo-review.md) | [workbench](foundation-meeting-agenda/sample_foundation-meeting-agenda_workbench_blueprints-approval-design.md) |
| Foundation | meeting-brief | Private strategic prep with stakeholder reads, ranked outcomes, and anticipated Q&A | [storevine](foundation-meeting-brief/sample_foundation-meeting-brief_storevine_campaigns-exec-briefing.md) | [brainshelf](foundation-meeting-brief/sample_foundation-meeting-brief_brainshelf_curator-tier-pitch.md) | [workbench](foundation-meeting-brief/sample_foundation-meeting-brief_workbench_vp-ops-roi-briefing.md) |
| Foundation | meeting-recap | Topic-segmented post-meeting summary with decisions highlighted and actions inline | [storevine](foundation-meeting-recap/sample_foundation-meeting-recap_storevine_campaigns-pricing-decision.md) | [brainshelf](foundation-meeting-recap/sample_foundation-meeting-recap_brainshelf_resurface-scope-cut.md) | [workbench](foundation-meeting-recap/sample_foundation-meeting-recap_workbench_blueprints-customer-feedback.md) |
| Foundation | meeting-synthesize | Cross-meeting archaeology surfacing patterns and contradictions | [storevine](foundation-meeting-synthesize/sample_foundation-meeting-synthesize_storevine_q1-campaigns-retro.md) | [brainshelf](foundation-meeting-synthesize/sample_foundation-meeting-synthesize_brainshelf_resurface-design-iteration.md) | [workbench](foundation-meeting-synthesize/sample_foundation-meeting-synthesize_workbench_blueprints-board-prep.md) |
| Foundation | stakeholder-update | Async comms from a meeting recap with channel and audience variants | [storevine](foundation-stakeholder-update/sample_foundation-stakeholder-update_storevine_campaigns-slack-support.md) | [brainshelf](foundation-stakeholder-update/sample_foundation-stakeholder-update_brainshelf_resurface-email-beta-users.md) | [workbench](foundation-stakeholder-update/sample_foundation-stakeholder-update_workbench_blueprints-notion-enterprise-cs.md) |
| Foundation | okr-writer | Drafts, reviews, rewrites, or coaches outcome-based OKR sets with empowered-team diagnostic, anti-pattern catalog, and Quality Audit Rubric | [storevine](foundation-okr-writer/sample_foundation-okr-writer_storevine_campaigns-q3.md) | [brainshelf](foundation-okr-writer/sample_foundation-okr-writer_brainshelf_resurface-q3.md) | [workbench](foundation-okr-writer/sample_foundation-okr-writer_workbench_blueprints-q3.md) |
| Foundation | prioritized-action-plan | Evidence-grounded prioritized action plan (Theory of Constraints + Cynefin) from any PM input; refuses High-confidence plans for Complex or Chaotic situations | [storevine](foundation-prioritized-action-plan/sample_foundation-prioritized-action-plan_storevine_campaigns.md) | [brainshelf](foundation-prioritized-action-plan/sample_foundation-prioritized-action-plan_brainshelf_resurface.md) | [workbench](foundation-prioritized-action-plan/sample_foundation-prioritized-action-plan_workbench_blueprints.md) |
| Foundation | stakeholder-briefings | Master document plus audience-tailored briefings, one per stakeholder lens, each a traceable projection of the master | [prd](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-prd.md), [launch](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-launch.md), [experiment](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-experiment.md), [strategy](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-strategy.md), [retro](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-retro.md), [discovery](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-discovery.md) | [prd](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-prd.md), [experiment](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-experiment.md), [launch](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-launch.md), [discovery](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-discovery.md), [pivot](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-pivot.md), [rawnotes](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-rawnotes.md) | [prd](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-prd.md), [strategy](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-strategy.md), [experiment](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-experiment.md), [compliance](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-compliance.md), [launch](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-launch.md), [discovery](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-discovery.md) |
| Foundation | build-risk-review | Fast pre-build or feature-scope risk gate: the single biggest risk, a graded evidence ledger, a verdict (build small / validate first / pivot first / don't build yet), and a no-code next step | [storevine](foundation-build-risk-review/sample_foundation-build-risk-review_storevine_bulk-price-update.md) | [brainshelf](foundation-build-risk-review/sample_foundation-build-risk-review_brainshelf_ai-auto-tagging.md) | [workbench](foundation-build-risk-review/sample_foundation-build-risk-review_workbench_enterprise-knowledge-base.md) |
| Discover | competitive-analysis | Structured competitor landscape with feature matrix and positioning map | [storevine](discover-competitive-analysis/sample_discover-competitive-analysis_storevine_campaigns.md) | [brainshelf](discover-competitive-analysis/sample_discover-competitive-analysis_brainshelf_resurface.md) | [workbench](discover-competitive-analysis/sample_discover-competitive-analysis_workbench_blueprints.md) |
| Discover | interview-synthesis | Thematic synthesis of user research interviews with quotes and recommendations | [storevine](discover-interview-synthesis/sample_discover-interview-synthesis_storevine_campaigns.md) | [brainshelf](discover-interview-synthesis/sample_discover-interview-synthesis_brainshelf_resurface.md) | [workbench](discover-interview-synthesis/sample_discover-interview-synthesis_workbench_blueprints.md) |
| Discover | stakeholder-summary | Influence/interest map with detailed profiles and communication plan | [storevine](discover-stakeholder-summary/sample_discover-stakeholder-summary_storevine_campaigns.md) | [brainshelf](discover-stakeholder-summary/sample_discover-stakeholder-summary_brainshelf_resurface.md) | [workbench](discover-stakeholder-summary/sample_discover-stakeholder-summary_workbench_blueprints.md) |
| Discover | journey-map | Customer journey map with stages, touchpoints, emotional curve, pain points, and moments of truth | [storevine](discover-journey-map/sample_discover-journey-map_storevine_procure-to-renew.md) | [brainshelf](discover-journey-map/sample_discover-journey-map_brainshelf_first-subscription.md) | [workbench](discover-journey-map/sample_discover-journey-map_workbench_dev-onboarding.md) |
| Discover | market-sizing | Multi-framework market sizing (TAM/SAM/SOM) with convergence/divergence synthesis and confidence labels | [storevine](discover-market-sizing/sample_discover-market-sizing_storevine_inventory-forecasting.md) | [brainshelf](discover-market-sizing/sample_discover-market-sizing_brainshelf_book-curation.md) | [workbench](discover-market-sizing/sample_discover-market-sizing_workbench_devex-tooling.md) |
| Define | problem-statement | Clear problem definition with user impact, business context, and success criteria | [storevine](define-problem-statement/sample_define-problem-statement_storevine_campaigns.md) | [brainshelf](define-problem-statement/sample_define-problem-statement_brainshelf_resurface.md) | [workbench](define-problem-statement/sample_define-problem-statement_workbench_blueprints.md) |
| Define | hypothesis | Testable hypothesis with metrics, validation plan, and pass/fail criteria | [storevine](define-hypothesis/sample_define-hypothesis_storevine_campaigns.md) | [brainshelf](define-hypothesis/sample_define-hypothesis_brainshelf_resurface.md) | [workbench](define-hypothesis/sample_define-hypothesis_workbench_blueprints.md) |
| Define | opportunity-tree | Outcome-driven tree mapping opportunities to solutions to assumption tests | [storevine](define-opportunity-tree/sample_define-opportunity-tree_storevine_campaigns.md) | [brainshelf](define-opportunity-tree/sample_define-opportunity-tree_brainshelf_resurface.md) | [workbench](define-opportunity-tree/sample_define-opportunity-tree_workbench_blueprints.md) |
| Define | jtbd-canvas | Jobs to be Done canvas with functional, emotional, and social dimensions | [storevine](define-jtbd-canvas/sample_define-jtbd-canvas_storevine_campaigns.md) | [brainshelf](define-jtbd-canvas/sample_define-jtbd-canvas_brainshelf_resurface.md) | [workbench](define-jtbd-canvas/sample_define-jtbd-canvas_workbench_blueprints.md) |
| Define | prioritization-framework | Multi-framework prioritization (RICE/ICE/MoSCoW/Weighted/Kano) with cross-framework comparison and recommendation | [storevine](define-prioritization-framework/sample_define-prioritization-framework_storevine_mvp-scope.md) | [brainshelf](define-prioritization-framework/sample_define-prioritization-framework_brainshelf_q3-features.md) | [workbench](define-prioritization-framework/sample_define-prioritization-framework_workbench_hypothesis-triage.md) |
| Develop | solution-brief | One-page solution overview with features, metrics, trade-offs, and risks | [storevine](develop-solution-brief/sample_develop-solution-brief_storevine_campaigns.md) | [brainshelf](develop-solution-brief/sample_develop-solution-brief_brainshelf_resurface.md) | [workbench](develop-solution-brief/sample_develop-solution-brief_workbench_blueprints.md) |
| Develop | spike-summary | Technical or design spike findings with recommendation and follow-up items | [storevine](develop-spike-summary/sample_develop-spike-summary_storevine_campaigns.md) | [brainshelf](develop-spike-summary/sample_develop-spike-summary_brainshelf_resurface.md) | [workbench](develop-spike-summary/sample_develop-spike-summary_workbench_blueprints.md) |
| Develop | adr | Architecture Decision Record with context, decision, alternatives, and consequences | [storevine](develop-adr/sample_develop-adr_storevine_campaigns.md) | [brainshelf](develop-adr/sample_develop-adr_brainshelf_resurface.md) | [workbench](develop-adr/sample_develop-adr_workbench_blueprints.md) |
| Develop | design-rationale | Decision rationale with options evaluated, trade-offs, and supporting research | [storevine](develop-design-rationale/sample_develop-design-rationale_storevine_campaigns.md) | [brainshelf](develop-design-rationale/sample_develop-design-rationale_brainshelf_resurface.md) | [workbench](develop-design-rationale/sample_develop-design-rationale_workbench_blueprints.md) |
| Deliver | prd | Full Product Requirements Document with goals, scope, stories, and timeline | [storevine](deliver-prd/sample_deliver-prd_storevine_campaigns.md) | [brainshelf](deliver-prd/sample_deliver-prd_brainshelf_resurface.md) | [workbench](deliver-prd/sample_deliver-prd_workbench_blueprints.md) |
| Deliver | user-stories | User stories with Given/When/Then acceptance criteria and technical notes | [storevine](deliver-user-stories/sample_deliver-user-stories_storevine_campaigns.md) | [brainshelf](deliver-user-stories/sample_deliver-user-stories_brainshelf_resurface.md) | [workbench](deliver-user-stories/sample_deliver-user-stories_workbench_blueprints.md) |
| Deliver | edge-cases | Edge cases and error states organized by category with test scenarios | [storevine](deliver-edge-cases/sample_deliver-edge-cases_storevine_campaigns.md) | [brainshelf](deliver-edge-cases/sample_deliver-edge-cases_brainshelf_resurface.md) | [workbench](deliver-edge-cases/sample_deliver-edge-cases_workbench_blueprints.md) |
| Deliver | acceptance-criteria | Given/When/Then acceptance criteria with happy path, edge cases, error states | [storevine](deliver-acceptance-criteria/sample_deliver-acceptance-criteria_storevine_campaigns-email-builder.md) | . | . |
| Deliver | launch-checklist | Pre-launch readiness checklist across engineering, QA, marketing, legal, and ops | [storevine](deliver-launch-checklist/sample_deliver-launch-checklist_storevine_campaigns.md) | [brainshelf](deliver-launch-checklist/sample_deliver-launch-checklist_brainshelf_resurface.md) | [workbench](deliver-launch-checklist/sample_deliver-launch-checklist_workbench_blueprints.md) |
| Deliver | release-notes | User-facing release notes with highlights, new features, and known issues | [storevine](deliver-release-notes/sample_deliver-release-notes_storevine_campaigns.md) | [brainshelf](deliver-release-notes/sample_deliver-release-notes_brainshelf_resurface.md) | [workbench](deliver-release-notes/sample_deliver-release-notes_workbench_blueprints.md) |
| Measure | experiment-design | A/B test or experiment design with hypothesis, variants, metrics, and success criteria | [storevine](measure-experiment-design/sample_measure-experiment-design_storevine_campaigns.md) | [brainshelf](measure-experiment-design/sample_measure-experiment-design_brainshelf_resurface.md) | [workbench](measure-experiment-design/sample_measure-experiment-design_workbench_blueprints.md) |
| Measure | instrumentation-spec | Event tracking specification with event inventory, properties, and PII handling | [storevine](measure-instrumentation-spec/sample_measure-instrumentation-spec_storevine_campaigns.md) | [brainshelf](measure-instrumentation-spec/sample_measure-instrumentation-spec_brainshelf_resurface.md), [model traces](measure-instrumentation-spec/sample_measure-instrumentation-spec_brainshelf_resurface-model-traces.md) | [workbench](measure-instrumentation-spec/sample_measure-instrumentation-spec_workbench_blueprints.md) |
| Measure | dashboard-requirements | Analytics dashboard requirements with charts, filters, alerts, and acceptance criteria | [storevine](measure-dashboard-requirements/sample_measure-dashboard-requirements_storevine_campaigns.md) | [brainshelf](measure-dashboard-requirements/sample_measure-dashboard-requirements_brainshelf_resurface.md) | [workbench](measure-dashboard-requirements/sample_measure-dashboard-requirements_workbench_blueprints.md) |
| Measure | experiment-results | Experiment results with statistical analysis, segments, learnings, and ship decision | [storevine](measure-experiment-results/sample_measure-experiment-results_storevine_campaigns.md) | [brainshelf](measure-experiment-results/sample_measure-experiment-results_brainshelf_resurface.md) | [workbench](measure-experiment-results/sample_measure-experiment-results_workbench_blueprints.md) |
| Measure | okr-grader | Cycle-close OKR scoring per the canonical type enum with evidence quality, learning synthesis, and next-cycle recommendations | [storevine](measure-okr-grader/sample_measure-okr-grader_storevine_campaigns-q3.md) | [brainshelf](measure-okr-grader/sample_measure-okr-grader_brainshelf_resurface-q3.md) | [workbench](measure-okr-grader/sample_measure-okr-grader_workbench_blueprints-q3.md) |
| Measure | survey-analysis | Survey analysis with persona segmentation, hypothesis validation, thematic clustering, and limitation warnings | [storevine](measure-survey-analysis/sample_measure-survey-analysis_storevine_feature-validation.md) | [brainshelf](measure-survey-analysis/sample_measure-survey-analysis_brainshelf_nps-pulse.md) | [workbench](measure-survey-analysis/sample_measure-survey-analysis_workbench_devex-pulse.md) |
| Iterate | retrospective | Team retrospective with wins, improvements, and prioritized action items | [storevine](iterate-retrospective/sample_iterate-retrospective_storevine_campaigns.md) | [brainshelf](iterate-retrospective/sample_iterate-retrospective_brainshelf_resurface.md) | [workbench](iterate-retrospective/sample_iterate-retrospective_workbench_blueprints.md) |
| Iterate | lessons-log | Structured lesson learned with root cause, recommendations, and applicability | [storevine](iterate-lessons-log/sample_iterate-lessons-log_storevine_campaigns.md) | [brainshelf](iterate-lessons-log/sample_iterate-lessons-log_brainshelf_resurface.md) | [workbench](iterate-lessons-log/sample_iterate-lessons-log_workbench_blueprints.md) |
| Iterate | refinement-notes | Backlog refinement session notes with stories, decisions, and blockers | [storevine](iterate-refinement-notes/sample_iterate-refinement-notes_storevine_campaigns.md) | [brainshelf](iterate-refinement-notes/sample_iterate-refinement-notes_brainshelf_resurface.md) | [workbench](iterate-refinement-notes/sample_iterate-refinement-notes_workbench_blueprints.md) |
| Iterate | pivot-decision | Pivot or persevere decision with evidence, options analysis, and implementation plan | [storevine](iterate-pivot-decision/sample_iterate-pivot-decision_storevine_campaigns.md) | [brainshelf](iterate-pivot-decision/sample_iterate-pivot-decision_brainshelf_resurface.md) | [workbench](iterate-pivot-decision/sample_iterate-pivot-decision_workbench_blueprints.md) |
| Utility | mermaid-diagrams | Mermaid diagram planning worksheet with type selection and syntax validation | [storevine](utility-mermaid-diagrams/sample_utility-mermaid-diagrams_storevine_campaign-flow.md) | . | . |
| Utility | slideshow-creator | JSON deck specification for presentation generation | [storevine](utility-slideshow-creator/sample_utility-slideshow-creator_storevine_campaigns-launch-deck.md) | . | . |
| Utility | pm-skill-builder | Skill Implementation Packet for creating a new PM skill | [storevine](utility-pm-skill-builder/sample_utility-pm-skill-builder_storevine_campaign-analytics-skill.md) | . | . |
| Utility | pm-skill-validate | Validation report for a PM skill against conventions | [storevine](utility-pm-skill-validate/sample_utility-pm-skill-validate_storevine_validate-campaign-analytics.md) | . | . |
| Utility | pm-skill-iterate | Iteration change summary with before/after and version bump | [storevine](utility-pm-skill-iterate/sample_utility-pm-skill-iterate_storevine_iterate-campaign-analytics.md) | . | . |
| Utility | update-pm-skills | Update completion report with value delta and file manifest | [storevine](utility-update-pm-skills/sample_utility-update-pm-skills_storevine_update-report.md) | . | . |

---

## Browse by Company

### Storevine -- B2B Ecommerce Platform

Series A, ~70 employees, ~15,000 active merchants. Competes with Shopify, Squarespace, Wix, Klaviyo, and Mailchimp.

The Storevine thread follows the PM team building **Campaigns**, a built-in email and SMS re-engagement feature for merchants who currently depend on third-party tools like Klaviyo. The arc runs from merchant interviews through experiment results and a persevere decision, with prompts that reflect an organized PM who prepares structured context before invoking each skill.

| Phase | Skill | Description |
|-------|-------|-------------|
| Foundation | [lean-canvas](foundation-lean-canvas/sample_foundation-lean-canvas_storevine_campaigns.md) | One-page Campaigns business thesis: embedded re-engagement for SMB merchants tired of Klaviyo tool-juggling |
| Foundation | [persona - product brief](foundation-persona/sample_foundation-persona_storevine_product-brief-campaigns.md) | Solo merchant product persona for first-send onboarding and activation |
| Foundation | [persona - product detailed](foundation-persona/sample_foundation-persona_storevine_product-detailed-campaigns.md) | Multi-location merchant product persona for cross-store campaign management |
| Foundation | [persona - marketing brief](foundation-persona/sample_foundation-persona_storevine_marketing-brief-campaigns.md) | Self-serve SMB acquisition persona for competitive positioning against Shopify+Klaviyo |
| Foundation | [persona - marketing detailed](foundation-persona/sample_foundation-persona_storevine_marketing-detailed-campaigns.md) | Committee-buying marketing persona for Campaigns launch and enablement planning |
| Foundation | [okr-writer](foundation-okr-writer/sample_foundation-okr-writer_storevine_campaigns-q3.md) | Q3 2026 Campaigns OKR set: weekly active senders, 90-day retention, CTR guardrail; aspirational empowered-team |
| Foundation | [stakeholder-briefings - prd](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-prd.md) | Campaigns PRD fanned into a master plus per-lens briefings (eng, design, GTM, exec) |
| Foundation | [stakeholder-briefings - launch](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-launch.md) | Campaigns launch update fanned into audience-tailored briefings from one master |
| Foundation | [stakeholder-briefings - experiment](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-experiment.md) | Campaigns experiment readout projected into per-stakeholder briefings |
| Foundation | [stakeholder-briefings - strategy](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-strategy.md) | Campaigns strategy memo fanned into lens-specific briefings |
| Foundation | [stakeholder-briefings - retro](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-retro.md) | Campaigns retro source fanned into a master plus audience briefings |
| Foundation | [stakeholder-briefings - discovery](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_storevine_campaigns-discovery.md) | Campaigns discovery notes projected into per-stakeholder briefings |
| Foundation | [build-risk-review](foundation-build-risk-review/sample_foundation-build-risk-review_storevine_bulk-price-update.md) | Native bulk price-update tool for mid-market merchants (verdict: Build small) |
| Discover | [competitive-analysis](discover-competitive-analysis/sample_discover-competitive-analysis_storevine_campaigns.md) | Email/SMS campaign tool landscape for built-in vs. third-party positioning |
| Discover | [interview-synthesis](discover-interview-synthesis/sample_discover-interview-synthesis_storevine_campaigns.md) | 8 merchant interviews on email tool dependency and Klaviyo lock-in |
| Discover | [stakeholder-summary](discover-stakeholder-summary/sample_discover-stakeholder-summary_storevine_campaigns.md) | Power-user merchants, Klaviyo integration partner, merchant success team |
| Define | [problem-statement](define-problem-statement/sample_define-problem-statement_storevine_campaigns.md) | 68% of merchants use external email tools due to Storevine feature gaps [fictional] |
| Define | [hypothesis](define-hypothesis/sample_define-hypothesis_storevine_campaigns.md) | Pre-built templates increase first campaign send rate from 12% to 30% [fictional] |
| Define | [opportunity-tree](define-opportunity-tree/sample_define-opportunity-tree_storevine_campaigns.md) | Outcome: reduce annual merchant churn from 22% to 14% [fictional] |
| Define | [jtbd-canvas](define-jtbd-canvas/sample_define-jtbd-canvas_storevine_campaigns.md) | Merchants hiring Storevine to run their business without 8 external tools |
| Develop | [solution-brief](develop-solution-brief/sample_develop-solution-brief_storevine_campaigns.md) | Storevine Campaigns: email/SMS sequences with merchant audience segmentation |
| Develop | [spike-summary](develop-spike-summary/sample_develop-spike-summary_storevine_campaigns.md) | Email deliverability vendor evaluation: SendGrid vs. AWS SES vs. Postmark vs. Mailgun |
| Develop | [adr](develop-adr/sample_develop-adr_storevine_campaigns.md) | ADR: SendGrid selected for dedicated IP warm-up and deliverability tooling |
| Develop | [design-rationale](develop-design-rationale/sample_develop-design-rationale_storevine_campaigns.md) | Template-only campaign builder chosen over drag-and-drop for v1 |
| Deliver | [prd](deliver-prd/sample_deliver-prd_storevine_campaigns.md) | PRD: Storevine Campaigns with CAN-SPAM compliance and merchant segmentation |
| Deliver | [user-stories](deliver-user-stories/sample_deliver-user-stories_storevine_campaigns.md) | Fashion boutique merchant and merchant success manager personas |
| Deliver | [edge-cases](deliver-edge-cases/sample_deliver-edge-cases_storevine_campaigns.md) | Zero valid emails, unsubscribed recipient, CAN-SPAM one-click unsubscribe |
| Deliver | [launch-checklist](deliver-launch-checklist/sample_deliver-launch-checklist_storevine_campaigns.md) | GA launch with CAN-SPAM/GDPR compliance, dedicated IP warm-up, merchant opt-in |
| Deliver | [release-notes](deliver-release-notes/sample_deliver-release-notes_storevine_campaigns.md) | Storevine 4.2: Campaigns beta, analytics improvements, 3 bug fixes |
| Measure | [experiment-design](measure-experiment-design/sample_measure-experiment-design_storevine_campaigns.md) | A/B: template suggestions vs. blank canvas; metric: first campaign sent in 14 days |
| Measure | [instrumentation-spec](measure-instrumentation-spec/sample_measure-instrumentation-spec_storevine_campaigns.md) | campaign_created, template_selected, send_scheduled, email_opened, link_clicked |
| Measure | [dashboard-requirements](measure-dashboard-requirements/sample_measure-dashboard-requirements_storevine_campaigns.md) | Merchant adoption, first-send rate, open/click/unsubscribe, revenue attribution |
| Measure | [experiment-results](measure-experiment-results/sample_measure-experiment-results_storevine_campaigns.md) | Template treatment: +22% first-send rate [fictional], p=0.01, shipping |
| Measure | [okr-grader](measure-okr-grader/sample_measure-okr-grader_storevine_campaigns-q3.md) | Q3 cycle close: KR1 0.86 aspirational hit; KR2 deferred (90-day window past close); Templates v2 thesis invalidated |
| Iterate | [retrospective](iterate-retrospective/sample_iterate-retrospective_storevine_campaigns.md) | Q2 Sprint 12: deliverability delay, 3 wins, 4 action items |
| Iterate | [lessons-log](iterate-lessons-log/sample_iterate-lessons-log_storevine_campaigns.md) | Email list validation must happen at import, not at send time |
| Iterate | [refinement-notes](iterate-refinement-notes/sample_iterate-refinement-notes_storevine_campaigns.md) | 5 stories for Campaigns v1.1: A/B variants, purchase automations, unsubscribe page |
| Iterate | [pivot-decision](iterate-pivot-decision/sample_iterate-pivot-decision_storevine_campaigns.md) | Persevere: +18% merchant retention [fictional]; sub-pivot to template-only permanently |

---

### Brainshelf -- Consumer PKM App

Post-seed, ~20 employees, ~85,000 registered users, ~22,000 MAU. Competes with Readwise, Raindrop.io, Omnivore, and Instapaper.

The Brainshelf thread follows the PM team building **Resurface**, a contextual morning email digest that resurfaces saved content based on recent reading patterns rather than a fixed schedule. The arc runs from competitive analysis through a persevere decision and Sprint 9 refinement, with prompts that reflect a lean startup team moving fast with rough, casual briefs.

| Phase | Skill | Description |
|-------|-------|-------------|
| Foundation | [lean-canvas](foundation-lean-canvas/sample_foundation-lean-canvas_brainshelf_resurface.md) | One-page Resurface thesis: Monday-morning digest of saved items to lift long-tail retention |
| Foundation | [persona - product brief](foundation-persona/sample_foundation-persona_brainshelf_product-brief-resurface.md) | Brief product persona for Resurface activation and repeat-habit design decisions |
| Foundation | [persona - product detailed](foundation-persona/sample_foundation-persona_brainshelf_product-detailed-resurface.md) | Power-curator product persona for curation-aware resurfacing and topic filters |
| Foundation | [persona - marketing brief](foundation-persona/sample_foundation-persona_brainshelf_marketing-brief-resurface.md) | Newsletter-creator acquisition persona for curation positioning and Curator tier |
| Foundation | [persona - marketing detailed](foundation-persona/sample_foundation-persona_brainshelf_marketing-detailed-resurface.md) | Freemium-to-paid conversion persona for subscription messaging and trial design |
| Foundation | [okr-writer](foundation-okr-writer/sample_foundation-okr-writer_brainshelf_resurface-q3.md) | Q3 2026 Resurface OKR set: weekly Resurface-active members, 30-day retention, relevance guardrail; aspirational empowered-team |
| Foundation | [stakeholder-briefings - prd](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-prd.md) | Resurface PRD fanned into a master plus per-lens briefings from one source |
| Foundation | [stakeholder-briefings - experiment](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-experiment.md) | Resurface experiment readout projected into audience-tailored briefings |
| Foundation | [stakeholder-briefings - launch](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-launch.md) | Resurface launch update fanned into per-stakeholder briefings |
| Foundation | [stakeholder-briefings - discovery](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-discovery.md) | Resurface discovery notes fanned into lens-specific briefings |
| Foundation | [stakeholder-briefings - pivot](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-pivot.md) | Resurface pivot decision projected into audience briefings from one master |
| Foundation | [stakeholder-briefings - rawnotes](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_brainshelf_resurface-rawnotes.md) | Resurface raw notes fanned into a master plus per-lens briefings |
| Foundation | [build-risk-review](foundation-build-risk-review/sample_foundation-build-risk-review_brainshelf_ai-auto-tagging.md) | AI auto-tagging new bet, target user and willingness to pay unproven (verdict: Don't build yet) |
| Discover | [competitive-analysis](discover-competitive-analysis/sample_discover-competitive-analysis_brainshelf_resurface.md) | PKM/read-later landscape: resurfacing and curation positioning |
| Discover | [interview-synthesis](discover-interview-synthesis/sample_discover-interview-synthesis_brainshelf_resurface.md) | 7 user interviews on save-for-later behavior and the "guilt pile" problem |
| Discover | [stakeholder-summary](discover-stakeholder-summary/sample_discover-stakeholder-summary_brainshelf_resurface.md) | Power savers, open-source PKM community, newsletter curators |
| Define | [problem-statement](define-problem-statement/sample_define-problem-statement_brainshelf_resurface.md) | Users save 47 items/month but revisit fewer than 9% within 30 days [fictional] |
| Define | [hypothesis](define-hypothesis/sample_define-hypothesis_brainshelf_resurface.md) | Morning resurface email increases re-read rate from 8% to 20% within 30 days [fictional] |
| Define | [opportunity-tree](define-opportunity-tree/sample_define-opportunity-tree_brainshelf_resurface.md) | Outcome: increase 60-day retention from 31% to 50% [fictional] |
| Define | [jtbd-canvas](define-jtbd-canvas/sample_define-jtbd-canvas_brainshelf_resurface.md) | Knowledge workers hiring Brainshelf to feel smarter without managing a reading list |
| Develop | [solution-brief](develop-solution-brief/sample_develop-solution-brief_brainshelf_resurface.md) | Brainshelf Resurface: contextual daily brief based on recent reading patterns |
| Develop | [spike-summary](develop-spike-summary/sample_develop-spike-summary_brainshelf_resurface.md) | Article extraction quality: Diffbot vs. Mercury Parser vs. Readability.js vs. custom |
| Develop | [adr](develop-adr/sample_develop-adr_brainshelf_resurface.md) | ADR: Mercury Parser selected (open source, no API cost, sufficient fidelity) |
| Develop | [adr](develop-adr/sample_develop-adr_brainshelf_topic-matching-model.md) | ADR: OpenAI text-embedding-3-small selected for Resurface topic matching, with the reversal cost of the pgvector index recorded |
| Develop | [design-rationale](develop-design-rationale/sample_develop-design-rationale_brainshelf_resurface.md) | Email digest + in-app card chosen over push notification for resurface delivery |
| Deliver | [prd](deliver-prd/sample_deliver-prd_brainshelf_resurface.md) | PRD: Brainshelf Resurface with Apple Mail Privacy handling and privacy review |
| Deliver | [prd](deliver-prd/sample_deliver-prd_brainshelf_send-time-controls.md) | PRD: Brainshelf send-time controls with quiet hours and an Agent Execution Contract handoff |
| Deliver | [user-stories](deliver-user-stories/sample_deliver-user-stories_brainshelf_resurface.md) | PM who reads extensively but forgets to revisit saved research |
| Deliver | [edge-cases](deliver-edge-cases/sample_deliver-edge-cases_brainshelf_resurface.md) | No reading history, paywalled items, quiet hours, locale mismatch |
| Deliver | [launch-checklist](deliver-launch-checklist/sample_deliver-launch-checklist_brainshelf_resurface.md) | Email opt-in flow, Apple Mail Privacy handling, privacy policy update, App Store review |
| Deliver | [release-notes](deliver-release-notes/sample_deliver-release-notes_brainshelf_resurface.md) | Brainshelf 2.0: Resurface daily brief, import improvements, 2 fixes |
| Measure | [experiment-design](measure-experiment-design/sample_measure-experiment-design_brainshelf_resurface.md) | A/B: email digest vs. in-app notification; metric: resurface click-through rate at 7 days |
| Measure | [instrumentation-spec](measure-instrumentation-spec/sample_measure-instrumentation-spec_brainshelf_resurface.md) | item_resurfaced, resurface_clicked, item_read_time_logged, resurface_dismissed |
| Measure | [model traces](measure-instrumentation-spec/sample_measure-instrumentation-spec_brainshelf_resurface-model-traces.md) | Generated Resurface explanation diagnostics: minimization, fail-closed capture, and planned QA coverage |
| Measure | [dashboard-requirements](measure-dashboard-requirements/sample_measure-dashboard-requirements_brainshelf_resurface.md) | Resurface open rate, click-through, re-read completion, 30-day retention by cohort |
| Measure | [experiment-results](measure-experiment-results/sample_measure-experiment-results_brainshelf_resurface.md) | Email digest treatment: +15% click rate [fictional], p=0.04, shipping with monitoring |
| Measure | [okr-grader](measure-okr-grader/sample_measure-okr-grader_brainshelf_resurface-q3.md) | Q3 cycle close: KR1 0.74 aspirational hit; retention multiplier finding (1.6x at scale vs 3.4x in beta) invalidates strategy assumption |
| Iterate | [retrospective](iterate-retrospective/sample_iterate-retrospective_brainshelf_resurface.md) | Sprint 8: notification timing bug, 2 wins, 3 action items |
| Iterate | [lessons-log](iterate-lessons-log/sample_iterate-lessons-log_brainshelf_resurface.md) | Paywall detection must be explicit; silent failure destroys trust |
| Iterate | [refinement-notes](iterate-refinement-notes/sample_iterate-refinement-notes_brainshelf_resurface.md) | 4 stories for Resurface v1.1: quiet hours, source filtering, frequency controls, snooze |
| Iterate | [pivot-decision](iterate-pivot-decision/sample_iterate-pivot-decision_brainshelf_resurface.md) | Pivot: time-based digest to browser-extension-triggered contextual resurface |

---

### Workbench -- Enterprise Collaboration Software

Series B, ~200 employees, ~500 enterprise customers. Competes with Atlassian Confluence, Notion, Coda, Monday.com, and Basecamp.

The Workbench thread follows the PM team building **Blueprints**, reusable document templates with required sections and role-based approval gates for enterprise teams. The arc runs from team lead interviews on Confluence fatigue through a GA launch retrospective and a pivot decision to narrow focus to ops/compliance teams. A second deliver-prd sample continues past the pivot: Blueprints Assist, the first sample whose output comes from a model, carrying the AI Behavior and Evaluation section with refusal and abstention as evidenced release requirements. Prompts are the most complete and structured in the library, reflecting an enterprise PM who operates with a full stakeholder map and quantified baselines.

| Phase | Skill | Description |
|-------|-------|-------------|
| Foundation | [lean-canvas](foundation-lean-canvas/sample_foundation-lean-canvas_workbench_blueprints.md) | One-page Blueprints thesis: enforced-section templates with approval gates for regulated-industry expansion |
| Foundation | [persona - product brief](foundation-persona/sample_foundation-persona_workbench_product-brief-blueprints.md) | Document-author product persona for submission experience and completion visibility |
| Foundation | [persona - product detailed](foundation-persona/sample_foundation-persona_workbench_product-detailed-blueprints.md) | Approval-governance product persona for enterprise operations workflows |
| Foundation | [persona - marketing brief](foundation-persona/sample_foundation-persona_workbench_marketing-brief-blueprints.md) | Internal champion marketing persona for enterprise sales playbook and pilot-to-expansion |
| Foundation | [persona - marketing detailed](foundation-persona/sample_foundation-persona_workbench_marketing-detailed-blueprints.md) | Economic buyer marketing persona for ROI justification and enterprise proposal templates |
| Foundation | [okr-writer](foundation-okr-writer/sample_foundation-okr-writer_workbench_blueprints-q3.md) | Q3 2026 Blueprints OKR set: 12 contracted onboardings, execution-rate aspirational KR, HIPAA compliance, SLA guardrail; mixed-empowerment with Disclosure |
| Foundation | [stakeholder-briefings - prd](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-prd.md) | Blueprints PRD fanned into a master plus per-lens briefings (eng, legal, exec, CS) |
| Foundation | [stakeholder-briefings - strategy](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-strategy.md) | Blueprints strategy memo projected into audience-tailored briefings |
| Foundation | [stakeholder-briefings - experiment](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-experiment.md) | Blueprints experiment readout fanned into per-stakeholder briefings |
| Foundation | [stakeholder-briefings - compliance](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-compliance.md) | Blueprints compliance source fanned into lens-specific briefings |
| Foundation | [stakeholder-briefings - launch](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-launch.md) | Blueprints launch update projected into audience briefings from one master |
| Foundation | [stakeholder-briefings - discovery](foundation-stakeholder-briefings/sample_foundation-stakeholder-briefings_workbench_blueprints-discovery.md) | Blueprints discovery notes fanned into a master plus per-lens briefings |
| Foundation | [build-risk-review](foundation-build-risk-review/sample_foundation-build-risk-review_workbench_enterprise-knowledge-base.md) | Broad enterprise AI knowledge-base bet, wedge too crowded (verdict: Pivot first) |
| Discover | [competitive-analysis](discover-competitive-analysis/sample_discover-competitive-analysis_workbench_blueprints.md) | Enterprise docs/collaboration landscape: governance and template positioning |
| Discover | [interview-synthesis](discover-interview-synthesis/sample_discover-interview-synthesis_workbench_blueprints.md) | 6 enterprise team lead interviews on documentation consistency and Confluence fatigue |
| Discover | [stakeholder-summary](discover-stakeholder-summary/sample_discover-stakeholder-summary_workbench_blueprints.md) | IT security, legal/compliance, department heads, Confluence-migrant accounts |
| Define | [problem-statement](define-problem-statement/sample_define-problem-statement_workbench_blueprints.md) | 60% of enterprise projects lack an approved kickoff doc at handoff [fictional] |
| Define | [hypothesis](define-hypothesis/sample_define-hypothesis_workbench_blueprints.md) | Required-section Blueprints reduce time-to-approved-doc from 4 days to 1 day [fictional] |
| Define | [opportunity-tree](define-opportunity-tree/sample_define-opportunity-tree_workbench_blueprints.md) | Outcome: expand from SMB to enterprise via governance, SSO, Confluence migration |
| Define | [jtbd-canvas](define-jtbd-canvas/sample_define-jtbd-canvas_workbench_blueprints.md) | Ops managers hiring Workbench to enforce standards without becoming the "docs police" |
| Develop | [solution-brief](develop-solution-brief/sample_develop-solution-brief_workbench_blueprints.md) | Workbench Blueprints: doc templates with required sections and approval gates |
| Develop | [spike-summary](develop-spike-summary/sample_develop-spike-summary_workbench_blueprints.md) | CRDT library evaluation for co-editing: Yjs vs. Automerge vs. ShareDB |
| Develop | [adr](develop-adr/sample_develop-adr_workbench_blueprints.md) | ADR: Yjs CRDTs selected for offline-first support and performance |
| Develop | [design-rationale](develop-design-rationale/sample_develop-design-rationale_workbench_blueprints.md) | Guided wizard chosen over blank canvas for Blueprint creation flow |
| Deliver | [prd](deliver-prd/sample_deliver-prd_workbench_blueprints.md) | PRD: Workbench Blueprints with SSO provisioning and enterprise approval gates |
| Deliver | [prd - AI Behavior and Evaluation](deliver-prd/sample_deliver-prd_workbench_blueprints-ai-section-drafting.md) | PRD: Blueprints Assist AI section drafting, with refusal and abstention behavior tied to release evidence |
| Deliver | [user-stories](deliver-user-stories/sample_deliver-user-stories_workbench_blueprints.md) | Enterprise ops manager (creator) and department head (approver) personas |
| Deliver | [edge-cases](deliver-edge-cases/sample_deliver-edge-cases_workbench_blueprints.md) | Required section deleted post-approval, approver role revoked, version conflict |
| Deliver | [launch-checklist](deliver-launch-checklist/sample_deliver-launch-checklist_workbench_blueprints.md) | SSO tenant testing, IT admin provisioning guide, Confluence migration communication |
| Deliver | [release-notes](deliver-release-notes/sample_deliver-release-notes_workbench_blueprints.md) | Workbench 3.5: Blueprints GA, enhanced permissions, Jira sync integration |
| Measure | [experiment-design](measure-experiment-design/sample_measure-experiment-design_workbench_blueprints.md) | A/B: required vs. optional Blueprint sections; metric: time to first approved doc |
| Measure | [instrumentation-spec](measure-instrumentation-spec/sample_measure-instrumentation-spec_workbench_blueprints.md) | blueprint_created, section_completed, approval_requested, approval_granted, blueprint_published |
| Measure | [dashboard-requirements](measure-dashboard-requirements/sample_measure-dashboard-requirements_workbench_blueprints.md) | Blueprint adoption by department, time-to-approved, approval cycle, compliance rate |
| Measure | [experiment-results](measure-experiment-results/sample_measure-experiment-results_workbench_blueprints.md) | Required sections: -40% time-to-approved [fictional], p=0.001, shipping |
| Measure | [okr-grader](measure-okr-grader/sample_measure-okr-grader_workbench_blueprints-q3.md) | Q3 cycle close: committed KR1 fail (10/12 onboardings) not softened, compliance_or_safety KR3 not-yet-fully-observable on partial audit, KR4 SLA guardrail held |
| Iterate | [retrospective](iterate-retrospective/sample_iterate-retrospective_workbench_blueprints.md) | Post-GA retro: approval UX confusion, SSO incident day 2, 3 wins, 5 action items |
| Iterate | [lessons-log](iterate-lessons-log/sample_iterate-lessons-log_workbench_blueprints.md) | Required sections caused skip-and-submit; enforce at approval gate, not authoring time |
| Iterate | [refinement-notes](iterate-refinement-notes/sample_iterate-refinement-notes_workbench_blueprints.md) | 6 stories for Blueprints v1.1: version history, approval delegation, section commenting |
| Iterate | [pivot-decision](iterate-pivot-decision/sample_iterate-pivot-decision_workbench_blueprints.md) | Pivot: narrow to ops/compliance teams; engineering templates deferred to v2 |

---

*Part of pm-skills v2.12.0 -- [github.com/product-on-purpose/pm-skills](https://github.com/product-on-purpose/pm-skills)*



