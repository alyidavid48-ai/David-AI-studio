# Build 06 — Horizontal composer correction

This build starts from Build 05 and changes only the composer layout.

Required left-to-right arrangement:
1. Attach (+)
2. Reply/message input
3. Voice dictation / record
4. Voice conversation
5. Send action appears when text is entered (or Stop while a request is active)

The composer is forced to a single non-wrapping horizontal row on narrow mobile screens. The message field flexes to use remaining width; icon controls retain compact fixed touch targets. Existing chat, history, voice UI 1.0/2.0, animations, and backend wiring are preserved from Build 05.

This is a source-level responsive CSS correction. A real-device visual check is still required; no production deployment is authorized or performed.
