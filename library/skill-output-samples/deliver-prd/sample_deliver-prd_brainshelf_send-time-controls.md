---
title: "Deliver PRD: Brainshelf Send-Time Controls"
description: "Brainshelf consumer PKM app - send-time controls PRD for subscriber-chosen digest delivery times and quiet hours, built for implementation by a coding agent working from the PRD alone."
artifact: prd
version: "1.0"
repo_version: "2.35.1"
skill_version: "3.1.0"
created: 2026-12-09
status: sample
thread: brainshelf
context: Brainshelf consumer PKM app - follow-on PRD delivering the custom send time deferred by the Resurface PRD, written for a coding agent to implement under the eng lead's supervision without the original research context, exercising the Agent Execution Contract conditional section
---
<!-- PM-Skills | https://github.com/product-on-purpose/pm-skills | Apache 2.0 -->

## Scenario

After the Resurface digest shipped, subscribers asked for control over when it arrives instead of the fixed morning send time. With alex and jess committed to the Resurface experiment analysis, priya wrote this PRD for a coding agent to implement under alex's supervision, working from the PRD alone without the original research or decision context. The PRD delivers the custom send time the Resurface PRD deferred, adds quiet hours, and carries the Agent Execution Contract section because the executor has no access to the authoring context.

**Source Notes:**

- Resend Docs (resend.com) - scheduled email sending capability that this PRD relies on for per-subscriber send times; Resend's API documentation is the authority on scheduling semantics.
- Federal Trade Commission, CAN-SPAM Act guidance (ftc.gov) - commercial email requirements that bound the unsubscribe and sender-identification behavior in this PRD.
- Apple Support, Mail Privacy Protection (support.apple.com) - open tracking is unreliable under Mail Privacy Protection, which is why send time here is chosen by the subscriber rather than inferred from open behavior.

---

## Prompt

```
deliver-prd

follow-on to the resurface prd. the digest currently goes out at a fixed
7:30 AM local time and subscribers want to pick their own time. this one
is for a coding agent to build under alex's supervision, it will not have
the research context, so the handoff section matters.

eligible users: same 9,800 active savers [fictional] as resurface.
support got 42 tickets [fictional] about the fixed send time in the first
four weeks after launch [fictional].

scope: send-time picker in settings, quiet hours, per-subscriber
scheduling through resend, keep the 7:30 AM default for anyone who never
picks a time. NOT doing: changing what goes into the digest, changing the
email template, in-app resurfacing.

metrics: send-time adoption 40% of subscribers within 30 days, quiet-hours
adoption 25%, unsubscribe guardrail 1% per week.

timeline: sprint 10 build (dec 15-26), internal test week, rollout jan 5.
```

---

## Output

# PRD: Resurface Send-Time Controls

## Overview

### Problem Statement

The Resurface digest currently goes out at a fixed 7:30 AM in each subscriber's local timezone, a time chosen in the Resurface PRD before any subscriber had received a digest. Since launch, support received 42 tickets [fictional] about the fixed send time in the first four weeks after launch [fictional], from subscribers for whom 7:30 AM is the wrong moment to read. The digest arrives on the product's schedule, not the reader's, so the external trigger it was built to provide fires when a meaningful share of subscribers cannot act on it.

### Solution Summary

Send-time controls let each digest subscriber choose the time their digest is sent and set quiet hours during which no digest is delivered. A subscriber who never chooses a time keeps the current 7:30 AM local default. The digest content, the topic-matching selection, and the email template do not change; only when the digest is sent changes. Because the backend team is committed to the Resurface experiment analysis, a coding agent implements this feature under the eng lead's supervision, working from this PRD alone. The Agent Execution Contract section below is the handoff: it names the sources the executor treats as truth, the areas it must leave alone, how each requirement is verified, and when it must stop and ask.

### Target Users

Digest subscribers: Brainshelf users who opted in to the Resurface digest, drawn from the approximately 9,800 eligible active savers [fictional] established in the Resurface PRD. The primary beneficiary is the subscriber whose mornings do not match the fixed send time: shift workers, parents on school-run schedules, and readers in timezones where 7:30 AM local still misses their reading window [fictional]. Subscribers who are happy with the fixed time are unaffected unless they open settings.

## Goals & Success Metrics

### Goals

1. Give every digest subscriber control over when their digest arrives, so the trigger fires at a moment they chose
2. Stop digests from arriving during hours subscribers have marked as quiet, so the digest never becomes an interruption
3. Ship the feature through an executor working without the authoring context, proving the PRD alone is a complete handoff

### Success Metrics

| Metric | Current Baseline | Target | Timeline |
|--------|-----------------|--------|----------|
| Send-time adoption (primary) | n/a, control does not exist | 40% of subscribers set a custom time | 30 days after rollout |
| Quiet-hours adoption (secondary) | n/a, control does not exist | 25% of subscribers set quiet hours | 30 days after rollout |
| Digest unsubscribe rate (guardrail) | n/a | 1% per week or lower | Ongoing |

### Non-Goals

- Changing what goes into a digest. Topic matching, the relevance threshold, and the exclusion rule for recently resurfaced items stay exactly as the Resurface PRD defines them
- Redesigning the digest email. The template, layout, and content blocks are untouched by this feature
- Inferring an optimal send time. The product does not guess, learn, or recommend a time; the subscriber states one

## User Stories

| ID | User Story | Priority |
|----|-----------|----------|
| US-001 | As a digest subscriber, I want to choose the time my digest is sent so that it arrives when I am ready to read | P0 |
| US-002 | As a digest subscriber, I want to set quiet hours so that no digest arrives while I am asleep or offline | P0 |
| US-003 | As a digest subscriber who never opens settings, I want my digest to keep arriving at 7:30 AM local so that nothing changes unless I ask for it | P0 |
| US-004 | As a digest subscriber, I want a digest scheduled inside my quiet hours to arrive when quiet hours end so that I still get that day's digest | P1 |
| US-005 | As a digest subscriber, I want to change my send time and have it apply from the next digest so that I am never surprised by a same-day move | P0 |
| US-006 | As a digest subscriber, I want to unsubscribe from the email footer and have all scheduled digests stop so that unsubscribing ends delivery immediately | P0 |

See the detailed user stories document for full acceptance criteria.

## Scope

### In Scope

- Send-time picker on the Settings screen for digest subscribers, in 30-minute increments, shown in the subscriber's local timezone
- Quiet-hours window setting, with hold-and-deliver behavior for digests scheduled inside the window
- Per-subscriber digest scheduling through the Resend scheduling API, using the subscriber's stored timezone and chosen send time
- The 7:30 AM local default for subscribers who never choose a time
- One-click unsubscribe from the email footer that cancels all scheduled digests
- Analytics events for send-time set, quiet-hours set, digest held, and digest sent

### Out of Scope

- Changes to digest content, topic matching, or the relevance threshold
- Changes to the email template, layout, or content blocks
- In-app resurfacing, push notifications, or smart collections
- Send-time recommendations, learned send times, or any inference from open behavior
- Billing, subscription plans, or account email-address changes

### Future Considerations

- Per-day send times, for subscribers whose schedule differs by weekday. Deferred because one daily time covers the support requests received so far [fictional]; revisit if send-time tickets persist after launch
- Digest scheduling around travel timezones, beyond the stored-timezone behavior defined here. Deferred until timezone handling for the base feature is proven in production

## Solution Design

### Functional Requirements

#### Send-Time Selection

- FR-1: The Settings screen shall offer a send-time picker to digest subscribers, with times in 30-minute increments displayed in the subscriber's local timezone
- FR-2: A subscriber's chosen send time shall apply from the next scheduled digest. A digest already queued for the current day shall send at its queued time and shall not move
- FR-3: A subscriber who has never chosen a send time shall receive the digest at 7:30 AM local, the default set by the Resurface PRD

#### Quiet Hours

- FR-4: A subscriber shall be able to set a quiet-hours window during which no digest is sent
- FR-5: A digest whose scheduled send time falls inside the subscriber's quiet hours shall be held and sent when the quiet-hours window ends

#### Scheduling and Delivery

- FR-6: Digest send jobs shall schedule through the Resend scheduling API using the subscriber's stored timezone and chosen send time, and shall recompute the schedule when the stored timezone changes
- FR-7: If the scheduling provider rejects a scheduled send, the job shall retry with exponential backoff. After the final retry, the digest shall be skipped for that day and an alert shall go to the on-call engineer

#### Settings and Sync

- FR-8: Send-time and quiet-hours preferences shall be stored on the subscriber's account and shall apply on every device signed in to the same account
- FR-9: One-click unsubscribe from the email footer shall cancel all scheduled digests for that subscriber immediately
- FR-10: The system shall emit analytics events for send-time set, quiet-hours set, digest held, and digest sent, with the subscriber's chosen time excluded from event payloads

### User Experience

The send-time picker and quiet-hours setting live on the Settings screen, in the same digest section that holds the cadence setting from the Resurface PRD. The picker shows times in 30-minute increments with the current choice preselected and the 7:30 AM default labeled as the default. Quiet hours are set with a start and end time and a plain statement of the hold behavior: digests scheduled inside quiet hours arrive when quiet hours end. See Figma - Settings, Digest Preferences for the approved design. The email footer is unchanged.

### Edge Cases

| Scenario | Expected Behavior |
|----------|------------------|
| Subscriber changes send time after today's digest is queued | Today's digest sends at the queued time; the new time applies from the next digest |
| Subscriber sets quiet hours that cover their chosen send time | The digest is held and sent when quiet hours end, per FR-5 |
| Subscriber changes timezone in device settings | The stored timezone updates on next app open; the schedule recomputes from the following day |
| Subscriber unsubscribes, then resubscribes | Scheduled digests resume at the subscriber's stored send-time preference; preferences are not reset by unsubscribing |
| Scheduling provider is down during the send window | The job retries with backoff; after the final retry the digest is skipped for that day and on-call is alerted, per FR-7 |
| Subscriber has never set a send time and never opens settings | The digest continues at 7:30 AM local, per FR-3 |

## Technical Considerations

### Constraints

- The backend team is 2 engineers (alex, jess), both committed to the Resurface experiment analysis through rollout. Implementation is by a coding agent under alex's supervision, so this PRD must be implementable without hallway context
- No existing per-subscriber scheduling infrastructure. The Resend scheduling API is the only scheduling mechanism; no parallel scheduler may be introduced
- The feature must not disturb the running Resurface A/B experiment. Digest content, selection, and template behavior are frozen for the experiment's duration

### Integration Points

- Resend API: scheduled sending, schedule cancellation on unsubscribe, delivery webhooks
- PostgreSQL: subscriber send-time and quiet-hours preferences, digest send log, scheduled-send records
- Amplitude: experiment event tracking (send-time set, quiet-hours set, digest held, digest sent)

### Data Requirements

Send-time and quiet-hours preferences are stored as subscriber preferences alongside the existing opt-in preference, with no additional PII collection. Event payloads exclude the subscriber's chosen time and quiet-hours window. Digest send logs follow the existing 90-day retention policy set by the Resurface PRD. No data migration is needed beyond the new preference fields.

## Agent Execution Contract

This section is included because a coding agent working without the authoring context will implement this PRD. Everything here is a declaration the author already knows and the executor cannot infer.

### Authoritative Sources

| Source | Path or link | Definitive for |
|--------|--------------|----------------|
| This PRD | The document the executor is reading | Scope, requirements, and send-time behavior. Where this PRD and the Resurface PRD disagree on send timing, this PRD wins |
| Resurface PRD | Prior artifact, digest content and selection | What goes into a digest, the relevance rule, and the exclusion rule for recently resurfaced items |
| Figma - Settings, Digest Preferences | Approved design | The picker, the quiet-hours control, and every visible string on the Settings screen |
| Resend API documentation | Public vendor documentation | Scheduling API semantics: what a scheduled send, a cancellation, and a rejection mean. Where the vendor documentation and this PRD disagree on API behavior, the vendor documentation wins and the executor escalates to alex |

### Do Not Touch

| Path or system | Reason it is off limits |
|----------------|-------------------------|
| Billing and subscription code | Out of scope and separately owned. A send-time change must never alter what a subscriber pays for |
| Topic matching and the relevance rule | Owned by the Resurface PRD and frozen for the running A/B experiment. Changing selection changes the experiment |
| Email template content and layout | Approved design owned by dan. Template changes need a design review, not an implementation decision |
| Resend DNS, SPF, DKIM, and DMARC configuration | Deliverability risk. A misconfiguration silently breaks every digest, not just this feature |
| The exclusion rule for recently resurfaced items | Experiment integrity. The rule is part of what the experiment measures |

### Requirement Verification Map

| Requirement | How it is verified | Who verifies |
|-------------|--------------------|--------------|
| FR-1 | Automated UI test: picker renders 30-minute increments in the subscriber's local timezone with the current choice preselected | Automated |
| FR-2 | Automated test: change the send time after queueing; assert today's digest keeps its queued time and the next digest uses the new time | Automated |
| FR-3 | Automated test: subscriber with no stored preference receives the digest at 7:30 AM local | Automated |
| FR-4 | QA check: set a quiet-hours window; assert no digest sends inside it across two consecutive days | QA |
| FR-5 | Automated test: schedule a digest inside quiet hours; assert it sends when the window ends and carries the same content | Automated |
| FR-6 | Automated test: change the stored timezone; assert the next digest recomputes to the same local time in the new timezone | Automated |
| FR-7 | Staging test: force the scheduling provider to reject; observe backoff retries, a skipped digest, and the on-call alert | QA |
| FR-8 | QA check: set preferences on one device; assert they apply on a second device signed in to the same account | QA |
| FR-9 | Automated test: unsubscribe from the footer link; assert all scheduled sends for the subscriber are cancelled | Automated |
| FR-10 | Automated test: exercise each event trigger; assert the event fires and the payload carries no chosen time or quiet-hours window | Automated |

### Stop and Escalate

| Condition | Escalate to |
|-----------|-------------|
| The Resend scheduling API behaves differently from its documentation in a way that changes a requirement | alex, eng lead |
| The approved design is missing a state the implementation needs, such as the picker on a small screen | dan, designer |
| A requirement as written touches billing or subscription code | priya, PM |
| A privacy or consent question arises, such as what may be stored about send-time preferences | priya, PM |
| A scope conflict with the running Resurface A/B experiment appears | priya, PM, with chloe, data |

## Dependencies & Risks

### Dependencies

| Dependency | Owner | Status | Impact if Delayed |
|------------|-------|--------|-------------------|
| Resend scheduling API availability | alex | Available | Blocks all per-subscriber scheduling; the fixed-time digest continues unchanged |
| Figma - Settings, Digest Preferences, approved design | dan | Complete | Blocks the Settings UI; the scheduling backend can proceed without it |
| Resurface A/B experiment readout | chloe | In progress | Does not block this feature; informs only whether the digest content rules stay frozen longer |

### Risks

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Coding agent misreads a requirement without the authoring context | Medium | High | This contract section, plus alex reviews the implementation against the verification map before rollout |
| Quiet-hours hold delays a digest past its relevance window | Low | Medium | Held digests send at window end the same day; the exclusion rule still applies, so a held digest never repeats recent content |
| Timezone recompute sends a digest twice on a travel day | Low | Medium | Recompute applies from the following day; same-day sends keep their queued time, per FR-2 |

## Timeline & Milestones

| Milestone | Description | Target Date |
|-----------|-------------|-------------|
| Sprint 10 start | Coding agent begins implementation under alex's supervision | Dec 15, 2026 |
| Scheduling + preferences complete | Per-subscriber scheduling and Settings UI working in staging | Dec 22, 2026 |
| Verification pass | Verification map executed; escalations resolved | Dec 26, 2026 |
| Internal test week | Team-only rollout; quiet-hours and timezone cases exercised | Dec 29, 2026 - Jan 2, 2027 |
| Rollout | Send-time controls enabled for all digest subscribers | Jan 5, 2027 |

## Open Questions

- [ ] Should the send-time picker offer 15-minute increments for subscribers who ask, or is 30 minutes the permanent granularity? Owner: priya
- [ ] Should quiet hours have a maximum window length, or may a subscriber silence the digest for most of the day? Owner: priya
- [ ] Should the held-digest behavior change if quiet hours end after midnight local time? Owner: alex

## Appendix

### Related Documents

- Problem Statement - Saved Content Re-Engagement Gap (Define phase)
- PRD - Resurface Morning Email Digest (Deliver phase, prior artifact)
- ADR-007 - Use Resend as Email Sending Provider (Develop phase)
- Design Rationale - Digest Email Layout (Develop phase)
- Figma - Settings, Digest Preferences (approved design)

### Revision History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | Dec 9, 2026 | Priya M. | Initial draft |
