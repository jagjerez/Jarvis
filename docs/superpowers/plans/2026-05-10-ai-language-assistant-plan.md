# AI Voice Assistant and Language Teacher Implementation Plan

Source design: `docs/superpowers/specs/2026-05-10-ai-language-assistant-design.md`

## Objective

Build the MVP as a responsive Next.js PWA that validates the core experience: one coherent voice-first assistant, automatic visible memory, and a guided language-teacher mode for English and German.

The plan intentionally starts with text-first orchestration before adding voice. This reduces risk: if the assistant logic, memory, and teacher behavior are weak, better audio will not save the product.

## Assumptions

- The repository is effectively empty except for docs, so the first step is project scaffolding.
- The MVP is a web product first, not a native mobile app.
- Login is required before persistent sessions, memory, or learning history.
- OpenAI is the first AI provider. Do not add a broad provider abstraction until a second provider is real.
- Push-to-talk is the stable voice path. Continuous mode is explicitly experimental and should be built last.
- Payment, community, gamification, and full course structures stay out of scope.

## Recommended Stack

- **Framework**: Next.js App Router with TypeScript.
- **UI**: Tailwind CSS plus small local components. Avoid introducing a large UI kit before the product language is clear.
- **Auth and database**: Supabase Auth + Postgres for fastest MVP path with real persistence.
- **Validation**: Zod for request validation and AI output parsing.
- **AI boundary**: A small server-only OpenAI service module.
- **Testing**: Vitest for domain/application logic, Playwright only for critical flows once the UI stabilizes.

Rejected for MVP:

- Flutter Web: slower iteration for this product shape.
- Full autonomous multiagent framework: unnecessary latency, cost, and debugging overhead.
- Multi-provider AI layer: premature abstraction.
- Complex design system: premature until the orb experience is proven.

## Architecture Plan

Use a modular monolith inside Next.js. Keep the boundaries clear without overengineering the repo.

Suggested structure:

```text
src/
  app/
    (auth)/
    (app)/
    api/
  components/
    orb/
    conversation/
    teacher/
    ui/
  features/
    assistant/
      application/
      domain/
      infrastructure/
    memory/
      application/
      domain/
      infrastructure/
    teacher/
      application/
      domain/
      infrastructure/
  lib/
    auth/
    db/
    openai/
    validation/
```

Boundary rules:

- UI calls API routes or server actions; it does not call OpenAI directly.
- API routes validate input, enforce auth, and delegate to application services.
- Application services own orchestration decisions.
- Domain modules define stable types and rules.
- Infrastructure modules handle Supabase, OpenAI, and persistence.

## Implementation Phases

### Phase 1: Project Foundation

Goal: create a maintainable app skeleton.

Tasks:

- Scaffold Next.js with TypeScript, App Router, ESLint, Tailwind, and `src/` directory.
- Add base environment configuration for Supabase and OpenAI.
- Add Zod and Vitest.
- Create root layouts for authenticated app pages and auth pages.
- Add a minimal visual shell: centered app container, dark product background, and placeholder orb screen.
- Add README setup instructions for local development.

Acceptance criteria:

- `npm run lint` passes.
- `npm run build` passes.
- Home route renders a product-quality placeholder, not a generic scaffold page.

### Phase 2: Auth and Persistence

Goal: users can log in and own their data.

Tasks:

- Configure Supabase Auth.
- Create database schema for `user_profiles`, keyed by Supabase `auth.users.id`.
- Create `conversation_sessions`.
- Create `messages`.
- Create `memory_items`.
- Create `learning_signals`.
- Create `session_summaries`.
- Add server helpers to get the authenticated user.
- Enforce user scoping on every data access.
- Create a profile/settings seed path for first login.

Acceptance criteria:

- Anonymous users cannot access the assistant screen.
- A logged-in user can create a profile record.
- Data queries cannot read another user's rows.

### Phase 3: Text-First Assistant Orchestration

Goal: prove the assistant behavior before audio complexity.

Tasks:

- Define assistant modes: `general` and `teacher`.
- Implement `createConversationSession`.
- Implement `sendUserTurn` as the main application use case.
- Add server-only OpenAI client wrapper.
- Implement a controlled orchestrator that loads profile, session state, recent messages, and relevant memory.
- Make the orchestrator select the active behavior path.
- Make the orchestrator call the conversational role and, when needed, teacher or memory roles.
- Persist user and assistant messages.
- Add a simple chat-style fallback UI behind or below the orb.

Acceptance criteria:

- A logged-in user can start a general session.
- A user can send text and receive a persisted assistant response.
- The assistant tone follows the default personality: calm, direct mentor.
- Internal agent details are never shown to the user.

### Phase 4: Orb UI and Conversation Experience

Goal: make the core interaction feel like a real product.

Tasks:

- Build the orb component with states: idle, listening, thinking, speaking, error.
- Add current response/subtitle display.
- Add lightweight conversation history access that does not dominate the screen.
- Add mode switch between general assistant and language teacher.
- Add settings for assistant personality and subtitle preference.
- Add responsive behavior for mobile and desktop.

Acceptance criteria:

- The main interaction is visually centered on the orb.
- The UI clearly communicates current state.
- The app remains usable on mobile viewport sizes.
- History is accessible without turning the product into a standard chat UI.

### Phase 5: Memory System

Goal: save useful personal context automatically while keeping it observable and constrained.

Tasks:

- Define allowed memory categories: personal preference, learning goal, language level, repeated language error, interest/topic preference, and interaction preference.
- Implement memory extraction after user turns.
- Validate memory extraction with Zod.
- Persist memory with category, content, confidence, source message/session, active flag, and timestamps.
- Add relevance filtering before loading memory into assistant context.
- Show a short memory notice under the orb when memory is saved.

Acceptance criteria:

- Stable useful facts can be saved automatically.
- Sensitive or one-off ambiguous statements are ignored.
- The user sees a memory notice when something is saved.
- Memory failure does not break the conversation.

### Phase 6: Teacher Mode Session Setup

Goal: start useful language sessions without forcing the user to design lessons manually.

Tasks:

- Support English and German as MVP languages.
- Implement proposed session setup using profile, memory, previous learning signals, and recent summaries.
- Let the user accept or edit language, topic, and objectives.
- Persist teacher session metadata.
- Keep teacher sessions scoped to topic and objectives.

Acceptance criteria:

- User can start a teacher session from proposed language/topic/objectives.
- User can edit the proposal before starting.
- Teacher mode stays aligned with selected topic and objectives.

### Phase 7: Corrections and Session Summary

Goal: make teacher mode educational without killing fluency.

Tasks:

- Add correction policy to teacher prompts: important errors can be corrected live, minor errors are saved for final summary, and the assistant avoids interrupting every sentence.
- Extract learning signals from teacher sessions.
- Generate session summary with key corrections, useful vocabulary, progress notes, and recommended next topic/objectives.
- Persist `learning_signals` and `session_summaries`.

Acceptance criteria:

- Teacher mode corrects important errors live.
- Minor issues appear in the final summary.
- Summary produces clear next steps for the next session.

### Phase 8: Push-to-Talk Voice

Goal: deliver the voice-first MVP path with controlled reliability.

Tasks:

- Add browser microphone permission flow.
- Implement push-to-talk audio recording.
- Send audio to a server route for transcription.
- Feed transcript into the existing `sendUserTurn` use case.
- Generate speech audio for assistant response.
- Play assistant audio and update orb state.
- Keep text fallback available.

Acceptance criteria:

- User can hold/tap to speak and receive voice response.
- Transcription errors are visible and recoverable.
- Text fallback works when microphone or transcription fails.
- Orb state tracks recording, thinking, and speaking.

### Phase 9: Experimental Continuous Mode

Goal: test continuous conversation without making it the reliability baseline.

Tasks:

- Add explicit experimental toggle.
- Implement provider-supported realtime flow with basic voice activity detection; do not build a custom audio pipeline for the MVP.
- Add interruption handling only if the realtime provider supports it without custom audio infrastructure; otherwise document it as unsupported in the MVP.
- Provide clear fallback to push-to-talk.
- Log failures enough to decide whether to continue investing.

Acceptance criteria:

- Continuous mode is opt-in and labeled experimental.
- User can exit continuous mode easily.
- Push-to-talk remains unaffected by continuous mode failures.

### Phase 10: PWA, Polish, and Release Readiness

Goal: make the MVP installable, testable, and demo-ready.

Tasks:

- Add PWA manifest and app icons.
- Add basic offline shell behavior where practical.
- Add loading, empty, and error states across assistant flows.
- Add basic observability for AI latency, transcription failures, memory saves, and teacher sessions.
- Add privacy copy explaining memory behavior.
- Run usability pass on mobile and desktop.

Acceptance criteria:

- App can be installed as a PWA.
- Core flow works on desktop and mobile.
- Failures degrade gracefully.
- MVP is ready for a small user validation test.

## Testing Plan

Prioritize tests around behavior that can regress silently.

Automated tests:

- Orchestrator chooses general vs teacher path correctly.
- Teacher mode respects topic and objectives.
- Memory extraction saves only allowed, useful facts.
- Memory relevance filtering does not load unrelated memory.
- Authenticated data access is scoped to the current user.
- Session summary includes corrections and next-step recommendations.

Manual tests:

- Orb states feel responsive.
- Push-to-talk records and stops reliably.
- Assistant audio playback works after generated response.
- Subtitles toggle works.
- History is accessible but visually secondary.
- Continuous mode can be enabled, used, and disabled without breaking push-to-talk.

Verification commands once the project exists:

```bash
npm run lint
npm run test
npm run build
```

## AI Prompting Plan

Keep prompts small, explicit, and versioned in server-side modules.

Prompt groups:

- Conversational response prompt.
- Teacher session prompt.
- Memory extraction prompt.
- Learning signal extraction prompt.
- Session summary prompt.

Rules:

- Use structured outputs where persistence depends on model output.
- Keep user memory minimal and relevant.
- Do not expose internal prompts or subagent names to the frontend.
- Add prompt fixtures for tests instead of testing against live AI calls by default.

## Data and Privacy Requirements

- All persistent data is scoped to one authenticated user.
- Memory records store source and timestamp.
- Sensitive facts should not be saved as memory.
- Internal prompts and orchestration decisions stay server-side.
- The UI explains that memory is automatic and visible when updated.
- The data model must allow future memory edit/delete even if the MVP UI does not include it yet.

## Delivery Milestones

### Milestone 1: Text MVP

Includes phases 1 through 3.

Outcome: logged-in user can run persisted text conversations with coherent assistant behavior.

### Milestone 2: Product Shell and Memory

Includes phases 4 and 5.

Outcome: orb-led UI exists, memory is automatically saved, and memory notices are visible.

### Milestone 3: Teacher MVP

Includes phases 6 and 7.

Outcome: user can complete a guided English or German teacher session with corrections and summary.

### Milestone 4: Voice MVP

Includes phase 8.

Outcome: push-to-talk voice loop works end to end with text fallback.

### Milestone 5: Experimental and Release Polish

Includes phases 9 and 10.

Outcome: continuous mode is available as experimental, and the PWA is ready for small-scale validation.

## Key Risks

- **Voice latency**: if latency is poor, prioritize faster turn completion and clearer loading states before continuous mode.
- **Noisy memory**: strict categories and confidence thresholds are mandatory from the start.
- **Overcorrection in teacher mode**: correction policy must favor fluency unless the mistake blocks understanding or matches the session objective.
- **Cost creep from multiagent calls**: orchestrator should not invoke every role on every turn.
- **Scope creep**: dashboards, payments, gamification, and full courses should wait until the voice and teacher loop proves value.

## First Implementation Slice

Start with the smallest valuable vertical slice:

1. Scaffold the Next.js app.
2. Add Supabase Auth and profile persistence.
3. Create a general text conversation session.
4. Implement the orchestrator with one conversational response path.
5. Persist messages.
6. Render the orb shell plus text fallback.

Do not start with continuous voice, advanced memory UI, or a lesson system. Those are higher-risk and depend on the core assistant loop working first.
