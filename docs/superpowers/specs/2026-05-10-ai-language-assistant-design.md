# AI Voice Assistant and Language Teacher Design

## Context

This project starts from an empty workspace. The first product should validate the core experience before building a larger platform: a voice-first AI assistant with memory, personality, and a language teacher mode.

The initial implementation target is a responsive **Next.js PWA**. Flutter Web was considered, but it is not the recommended first interface because this MVP needs fast iteration, strong web UX, auth, audio streaming, and easy integration with AI APIs. Mobile/native packaging can come later if the experience proves valuable.

## Product Goal

Build a voice-first AI assistant that feels like one coherent personality to the user while internally using specialized subagents. The assistant should support general conversation and guided language-learning sessions.

The MVP validates whether users value:

- A central orb-based voice interface.
- Automatic personal memory that is visible when updated.
- A language teacher mode based on topics and goals.
- Natural correction without constantly interrupting conversation.

## MVP Scope

Included in the MVP:

- Login required for persistent user memory and learning history.
- Responsive Next.js PWA.
- Central orb UI as the primary interaction model.
- Voice-first interaction.
- Push-to-talk as the stable default.
- Experimental continuous conversation mode.
- Optional subtitles.
- Scrollable conversation history that does not dominate the main screen.
- One visible assistant personality, configurable by the user.
- Default personality: calm, direct mentor.
- Internal multiagent orchestration.
- General assistant mode.
- Language teacher mode for English and German.
- Teacher sessions based on topic and objectives.
- System-proposed topics/objectives that the user can edit before starting.
- Non-intrusive correction: important errors in live conversation, minor errors in the final summary.
- Automatic memory with a brief notice under the orb when something is saved.

Explicitly out of scope for the MVP:

- Payments.
- Community features.
- Advanced gamification.
- Full Duolingo-style course structure.
- Complex learning dashboard.
- Multi-provider AI abstraction beyond a small OpenAI service boundary.
- Native mobile app.

## Recommended Approach

Use a controlled internal multiagent architecture. The user sees one assistant; the backend uses specialized roles behind an orchestrator.

Rejected alternatives:

- A single large prompt for everything: fastest initially, but harder to control as memory, teaching behavior, voice, and session objectives grow.
- A full autonomous multiagent system: too expensive, slower, less predictable, and unnecessary for the MVP.
- A complete educational platform from day one: too much scope before validating the core assistant experience.

## User Experience

The main screen centers on an animated orb. The orb communicates states such as idle, listening, thinking, speaking, and error. Text is secondary.

Primary UI elements:

- Central orb.
- Current assistant response or optional subtitle line.
- Push-to-talk control.
- Continuous mode toggle marked as experimental.
- Subtitle toggle.
- History access through scroll or a lightweight drawer.
- Memory notice below the orb, for example: `Guardado en memoria: prefieres correcciones breves`.

The user should not see internal agents. They should experience one coherent assistant.

## Modes

### General Assistant Mode

The assistant helps with normal conversation, personal support, planning, explanations, and general questions. It uses user memory and configured personality but should not overuse memory in every response.

### Language Teacher Mode

The teacher mode supports English and German in the MVP. It is not a formal course. It runs guided conversation sessions based on a topic and objectives.

Example session:

- Language: English.
- Topic: job interview.
- Objectives: practice past tense, professional vocabulary, and complete answers.

Before a session starts, the system proposes the language, topic, and objectives using profile, memory, previous mistakes, and progress. The user can accept or edit them.

During the conversation, the teacher keeps the user inside the topic and objectives. It corrects important errors in the moment and saves minor issues for the final summary. The goal is fluency plus learning, not constant interruption.

## Architecture

The system is modular but intentionally simple.

Components:

- **Next.js PWA frontend**: orb UI, voice controls, subtitles, history, session setup, settings.
- **Backend/API**: authentication, sessions, messages, memory, OpenAI calls, persistence.
- **Orchestrator**: receives each user turn, loads context, chooses which internal roles to invoke, and returns the final response.
- **Conversational subagent**: maintains personality, tone, continuity, and natural response style.
- **Teacher subagent**: manages language-learning behavior, topic adherence, corrections, objectives, and session summary.
- **Memory subagent**: extracts stable useful facts, stores them, and generates a short memory notice.
- **Database**: users, profiles, memory items, sessions, messages, learning signals, and summaries.
- **OpenAI service**: initial AI provider boundary for text, voice, and transcription/realtime capabilities.

The orchestrator controls the flow. Subagents are internal roles or service calls, not independent autonomous bots. This keeps latency, cost, and behavior predictable.

## Data Model

Minimum entities:

- **User**: identity and authentication link.
- **UserProfile**: display name, preferred personality, preferred languages, learning settings, estimated levels.
- **MemoryItem**: category, content, confidence, source message/session, active flag, timestamps.
- **ConversationSession**: mode, language, topic, objectives, status, started/ended timestamps.
- **Message**: session, role, text/transcript, audio metadata if available, timestamps.
- **LearningSignal**: repeated errors, vocabulary, grammar points, strengths, weaknesses.
- **SessionSummary**: key corrections, progress notes, next recommended topic/objectives.

Memory categories should start small:

- Personal preference.
- Learning goal.
- Language level.
- Repeated language error.
- Interest/topic preference.
- Interaction preference.

## Conversation Flow

1. User opens the app and logs in.
2. User lands on the orb screen.
3. In teacher mode, the system proposes language, topic, and objectives.
4. User accepts or edits the proposed session setup.
5. User speaks using push-to-talk or enables experimental continuous mode.
6. Backend receives audio or text and creates a user turn.
7. Orchestrator loads profile, relevant memory, session state, and objectives.
8. Orchestrator invokes the conversational role, teacher role, memory role, or a combination.
9. Assistant response is returned as text and voice.
10. If subtitles are enabled, the latest response appears under the orb.
11. If memory is saved, the UI shows a short notice under the orb.
12. On session end, the teacher produces a summary with important corrections, vocabulary, progress, and next steps.

## Memory Behavior

Memory is automatic and does not require approval before saving. To keep this safe and usable, it must be observable and constrained.

Rules:

- Save only information likely to be useful in future sessions.
- Prefer stable preferences, goals, repeated learning patterns, and explicit user facts.
- Do not save obvious sensitive data.
- Do not treat uncertain or one-off statements as permanent truth.
- Store source and timestamp for each memory item.
- Show a short notice whenever memory is saved.
- Load only relevant memory into each model call.

The MVP does not need an advanced memory-management UI, but the stored data must be structured so editing and deletion can be added later.

## Error Handling

Expected failures and behavior:

- **Voice/transcription failure**: show a clear state and allow text fallback.
- **OpenAI failure**: allow retrying the last turn.
- **Memory save failure**: continue the conversation and skip the memory notice.
- **Slow response**: orb enters a thinking state.
- **Continuous mode issue**: user can return to push-to-talk.
- **Session setup ambiguity**: ask the user to confirm topic/objectives before starting.

The conversation should degrade gracefully. Memory and voice failures should not destroy the session.

## Security and Privacy

- Login is required.
- Memory is scoped to one user.
- No global memory between users.
- Store source and date for memory records.
- Avoid storing sensitive information.
- Keep internal prompts and subagent decisions server-side.
- Load minimal relevant memory into model context.

## Testing Strategy

Prioritize tests that protect product behavior, not superficial UI details.

Automated tests:

- Orchestrator chooses the correct mode and subagent path.
- Teacher mode respects topic and objectives.
- Important errors are corrected live while minor errors go to summary.
- Memory subagent saves useful stable facts and ignores unsafe or ambiguous data.
- Memory notice is generated when memory is saved.
- API endpoints enforce authentication and user scoping.

Manual tests:

- Orb states feel responsive.
- Push-to-talk works reliably.
- Continuous mode handles interruptions acceptably for an experimental feature.
- Subtitles can be toggled.
- History is accessible without dominating the main interface.
- Language sessions feel useful for English and German.

## Success Criteria

The MVP is successful if:

- A user can log in and complete a voice session.
- The assistant feels like one coherent personality.
- The system can run a teacher session in English or German based on topic and objectives.
- Important corrections happen without breaking conversational flow.
- At least one useful memory can be saved automatically and shown to the user.
- Session summary gives clear next steps.
- The architecture can support a richer memory UI and additional languages later without rewriting the core flow.

## Key Product Risks

- Voice latency may make the experience feel worse than text.
- Automatic memory can become noisy if extraction rules are too loose.
- Continuous mode can be unreliable in noisy environments.
- Teacher mode may overcorrect and reduce fluency.
- Multiagent orchestration can become expensive if every turn invokes every role.

Mitigations:

- Push-to-talk is the stable default.
- Continuous mode is explicitly experimental.
- Memory is constrained by categories and source tracking.
- Orchestrator invokes only the roles needed for the current turn.
- Corrections are intentionally non-intrusive.
