# Wake words, user recognition and memory (Build 11)

## Memory — what it really does
- **Within a conversation:** the app now sends the last 40 messages with every request, so DAVID AI follows the whole conversation. (Before this build it sent only the latest message, so it had no context.) Very long conversations are trimmed to the most recent 40 messages.
- **Across conversations:** after each reply the Worker asks the model to pull out durable facts *you stated about yourself* (name, job, projects, preferences). Those are saved (max 200) and sent with later chats. Settings → Personal memory lets you view, add, delete or turn this off.
- **Cloud:** when signed in, memory syncs to the `memory_items` table (RLS-protected, `scope='preference'`). Signing out clears this device's copy.
- **Not stored on purpose:** passwords, keys, payment/ID numbers and sensitive data unless you ask. This is model-judged, so it is best effort, not a guarantee. Memory is sent to the AI provider with each chat; tell users that.
- It does **not** literally memorize everything forever or learn voices. It remembers what fits in the recent window plus the saved facts.

## "Knowing the user"
It addresses you by the name in Settings → Personal memory, or your account's name/email prefix. It does not identify people by voice; that needs voice biometrics and consent flows, which are not included.

## Wake words
- Settings → Wake words: enable "David" and/or "Ali", choose the reply ("Hmm?", "Yes?", "Yes, boss", "I'm listening", custom).
- Say the word at the **start** of a sentence ("David, remind me…", "Hey Ali"). Text after the word is sent as your question. Mid-sentence mentions and words like "Davidson" are ignored.
- **Say it once:** after the wake word the voice conversation stays open; you do not say David/Ali for each message. It ends with Stop or after the silence timeout (Settings → Wake words).
- **Browser limits:** works only while the app is open and visible (browser tab or the APK in the foreground). It uses the device speech recognizer, so audio goes to that speech service and the mic stays on while enabled. Screen-off / background wake-up is provided by the native Android service in the APK (Vosk, offline; see `ANDROID_SETUP.md`). It is written but untested on a device.
- "Ali" is a common name and will sometimes false-trigger.

## Verification status
44 automated tests pass (wake detection, memory logic, prompt building, extraction endpoint, history forwarding). Real microphone/native speech/real model extraction quality are **not tested** here.
