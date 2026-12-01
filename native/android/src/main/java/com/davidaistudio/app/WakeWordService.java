package com.davidaistudio.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.tts.TextToSpeech;

import androidx.core.app.NotificationCompat;

import org.vosk.Model;
import org.vosk.Recognizer;
import org.vosk.android.RecognitionListener;
import org.vosk.android.SpeechService;
import org.vosk.android.StorageService;

import java.io.IOException;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Foreground microphone service. Listens on-device (Vosk, restricted grammar) for the wake words, then:
 * speaks the acknowledgement, releases the microphone, and opens the app so the conversation can start.
 * After that the person does NOT need to say the wake word again; the app's voice session stays open until
 * Stop or the inactivity timeout, and then the app calls resume().
 *
 * NOT COMPILED OR RUN IN THE BUILD ENVIRONMENT. Must be tested on a real device.
 */
public class WakeWordService extends Service implements RecognitionListener {
    public static final String ACTION_START = "com.davidaistudio.app.WAKE_START";
    public static final String ACTION_STOP = "com.davidaistudio.app.WAKE_STOP";
    public static final String ACTION_PAUSE = "com.davidaistudio.app.WAKE_PAUSE";
    public static final String ACTION_RESUME = "com.davidaistudio.app.WAKE_RESUME";
    public static final String EXTRA_WORDS = "words";
    public static final String EXTRA_ACK = "ack";
    public static final String EXTRA_WAKE_WORD = "wake_word";

    private static final String CHANNEL_ONGOING = "wake_ongoing";
    private static final String CHANNEL_WAKE = "wake_alert";
    private static final int NOTIF_ONGOING = 4101;
    private static final int NOTIF_WAKE = 4102;
    private static final double MIN_CONFIDENCE = 0.75;
    private static final long AUTO_RESUME_MS = 45_000;
    private static final long COOLDOWN_MS = 3_000;

    public interface WakeListener { void onWake(String word); }
    private static volatile WakeListener listener;
    private static volatile boolean running = false;
    private static volatile boolean paused = false;
    public static void setListener(WakeListener l) { listener = l; }
    public static boolean isRunning() { return running; }
    public static boolean isPaused() { return paused; }

    private final Handler main = new Handler(Looper.getMainLooper());
    private final Set<String> words = new HashSet<>();
    private String ack = "Yes?";
    private Model model;
    private SpeechService speech;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private long lastWake = 0;
    private final Runnable autoResume = this::resumeListening;

    @Override public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? ACTION_START : intent.getAction();
        if (action == null) action = ACTION_START;
        switch (action) {
            case ACTION_STOP:
                shutdownEverything();
                return START_NOT_STICKY;
            case ACTION_PAUSE:
                main.removeCallbacks(autoResume); // the app is taking over the mic; it will resume() later
                stopListening();
                paused = true;
                return START_NOT_STICKY;
            case ACTION_RESUME:
                main.removeCallbacks(autoResume);
                resumeListening();
                return START_NOT_STICKY;
            default:
                if (intent != null) {
                    String[] w = intent.getStringArrayExtra(EXTRA_WORDS);
                    words.clear();
                    if (w != null) for (String s : w) if (s != null && s.matches("[A-Za-z]{2,20}")) words.add(s.toLowerCase(Locale.ROOT));
                    String a = intent.getStringExtra(EXTRA_ACK);
                    if (a != null && !a.trim().isEmpty()) ack = a.trim();
                }
                if (words.isEmpty()) { shutdownEverything(); return START_NOT_STICKY; }
                startAsForeground();
                running = true;
                paused = false;
                initTts();
                loadModelThenListen();
                return START_NOT_STICKY; // never auto-restart with the mic on after the system kills us
        }
    }

    private void startAsForeground() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CHANNEL_ONGOING, "Wake word listening", NotificationManager.IMPORTANCE_LOW));
            nm.createNotificationChannel(new NotificationChannel(CHANNEL_WAKE, "Wake word heard", NotificationManager.IMPORTANCE_HIGH));
        }
        Intent stop = new Intent(this, WakeWordService.class).setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 1, stop, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        PendingIntent openPi = PendingIntent.getActivity(this, 2, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new NotificationCompat.Builder(this, CHANNEL_ONGOING)
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle("DAVID AI is listening for its name")
                .setContentText("Say \"David\" or \"Ali\" to start. Audio stays on this device.")
                .setContentIntent(openPi)
                .addAction(0, "Stop listening", stopPi)
                .setOngoing(true)
                .build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ONGOING, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
        else startForeground(NOTIF_ONGOING, n);
    }

    private void initTts() {
        if (tts != null) return;
        tts = new TextToSpeech(getApplicationContext(), status -> {
            ttsReady = status == TextToSpeech.SUCCESS;
            if (ttsReady) tts.setLanguage(Locale.getDefault());
        });
    }

    private void loadModelThenListen() {
        if (model != null) { startListening(); return; }
        // Model folder "model-en-us" must be in app assets (see scripts/fetch-vosk-model.sh).
        StorageService.unpack(this, "model-en-us", "model",
                m -> { model = m; if (running && !paused) startListening(); },
                e -> { running = false; notifyError("Wake-word model missing or failed to load: " + e.getMessage()); shutdownEverything(); });
    }

    private void startListening() {
        if (speech != null || model == null || !running) return;
        try {
            StringBuilder grammar = new StringBuilder("[");
            for (String w : words) grammar.append('"').append(w).append("\",");
            grammar.append("\"[unk]\"]");
            Recognizer r = new Recognizer(model, 16000.0f, grammar.toString());
            r.setWords(true);
            speech = new SpeechService(r, 16000.0f);
            speech.startListening(this);
            paused = false;
        } catch (IOException | RuntimeException e) {
            speech = null;
            notifyError("Could not start the microphone: " + e.getMessage());
            shutdownEverything();
        }
    }

    private void stopListening() {
        if (speech != null) {
            try { speech.stop(); } catch (RuntimeException ignored) {}
            try { speech.shutdown(); } catch (RuntimeException ignored) {}
            speech = null;
        }
    }

    private void resumeListening() {
        if (!running) return;
        paused = false;
        startListening();
    }

    private void shutdownEverything() {
        main.removeCallbacks(autoResume);
        stopListening();
        if (tts != null) { try { tts.shutdown(); } catch (RuntimeException ignored) {} tts = null; ttsReady = false; }
        if (model != null) { try { model.close(); } catch (RuntimeException ignored) {} model = null; }
        running = false;
        paused = false;
        stopForeground(true);
        stopSelf();
    }

    /* ---- Vosk callbacks (final results only; partials are ignored to limit false triggers) ---- */
    @Override public void onPartialResult(String hypothesis) { }
    @Override public void onResult(String hypothesis) { handle(hypothesis); }
    @Override public void onFinalResult(String hypothesis) { handle(hypothesis); }
    @Override public void onError(Exception exception) { notifyError("Listening error: " + exception.getMessage()); }
    @Override public void onTimeout() { }

    private void handle(String json) {
        WakeMatcher.Hit hit = WakeMatcher.match(json, words, MIN_CONFIDENCE);
        if (hit == null) return;
        long now = System.currentTimeMillis();
        if (now - lastWake < COOLDOWN_MS) return;
        lastWake = now;
        main.post(() -> onWake(hit.word));
    }

    private void onWake(String word) {
        stopListening();           // release the microphone for the conversation
        paused = true;
        if (ttsReady && tts != null) tts.speak(ack, TextToSpeech.QUEUE_FLUSH, null, "wake-ack");
        WakeListener l = listener;
        if (l != null) l.onWake(word);   // app is alive: tell the web layer directly
        Intent open = new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
                .putExtra(EXTRA_WAKE_WORD, word);
        try { startActivity(open); } catch (RuntimeException ignored) { /* background launch may be blocked; notification below is the fallback */ }
        PendingIntent pi = PendingIntent.getActivity(this, 3, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification n = new NotificationCompat.Builder(this, CHANNEL_WAKE)
                .setSmallIcon(android.R.drawable.ic_btn_speak_now)
                .setContentTitle("DAVID AI heard \"" + word + "\"")
                .setContentText("Tap to talk")
                .setContentIntent(pi)
                .setFullScreenIntent(pi, true) // opens over the screen only if the user allowed full-screen alerts
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .build();
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(NOTIF_WAKE, n);
        // If the app never takes over the microphone (launch blocked), start listening again.
        main.removeCallbacks(autoResume);
        main.postDelayed(autoResume, AUTO_RESUME_MS);
    }

    private void notifyError(String message) {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        Notification n = new NotificationCompat.Builder(this, CHANNEL_WAKE)
                .setSmallIcon(android.R.drawable.stat_notify_error)
                .setContentTitle("DAVID AI wake word stopped")
                .setContentText(message)
                .setAutoCancel(true)
                .build();
        nm.notify(NOTIF_WAKE + 1, n);
    }

    @Override public void onDestroy() { shutdownEverything(); super.onDestroy(); }
}
