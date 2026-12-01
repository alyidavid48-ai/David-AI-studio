package com.davidaistudio.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONException;

import java.util.ArrayList;
import java.util.List;

/** Bridge between the web app and WakeWordService. NOT COMPILED OR RUN in the build environment. */
@CapacitorPlugin(
        name = "WakeWord",
        permissions = {
                @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO }),
                @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
        })
public class WakeWordPlugin extends Plugin {
    private String pendingWake = null;
    private long lastEmit = 0;

    @Override
    public void load() {
        WakeWordService.setListener(word -> emit(word));
        if (getActivity() != null) captureIntent(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        captureIntent(intent);
    }

    private void captureIntent(Intent intent) {
        if (intent == null) return;
        String word = intent.getStringExtra(WakeWordService.EXTRA_WAKE_WORD);
        if (word != null) {
            intent.removeExtra(WakeWordService.EXTRA_WAKE_WORD);
            emit(word);
        }
    }

    private void emit(String word) {
        long now = System.currentTimeMillis();
        if (now - lastEmit < 5000) return; // the service callback and the launch intent both report one wake; send it once
        lastEmit = now;
        pendingWake = word;
        JSObject data = new JSObject();
        data.put("word", word);
        notifyListeners("wake", data, true);
    }

    @PluginMethod
    public void start(PluginCall call) {
        boolean needNotifications = Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED;
        if (getPermissionState("microphone") != PermissionState.GRANTED || needNotifications) {
            List<String> aliases = new ArrayList<>();
            aliases.add("microphone");
            if (Build.VERSION.SDK_INT >= 33) aliases.add("notifications");
            requestPermissionForAliases(aliases.toArray(new String[0]), call, "permissionsResult");
            return;
        }
        launch(call);
    }

    @PermissionCallback
    private void permissionsResult(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            call.reject("Microphone permission was denied.", "permission_denied");
            return;
        }
        launch(call); // notification permission is optional: the service still runs, the notification may be hidden
    }

    private void launch(PluginCall call) {
        JSArray words = call.getArray("words");
        ArrayList<String> list = new ArrayList<>();
        try { if (words != null) for (Object o : words.toList()) list.add(String.valueOf(o)); }
        catch (JSONException e) { call.reject("Invalid words."); return; }
        if (list.isEmpty()) { call.reject("At least one wake word is required."); return; }
        Context ctx = getContext();
        Intent i = new Intent(ctx, WakeWordService.class).setAction(WakeWordService.ACTION_START)
                .putExtra(WakeWordService.EXTRA_WORDS, list.toArray(new String[0]))
                .putExtra(WakeWordService.EXTRA_ACK, call.getString("ack", "Yes?"));
        try {
            if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i); else ctx.startService(i);
            call.resolve();
        } catch (RuntimeException e) {
            // Android 12+ refuses to start a microphone foreground service while the app is not visible.
            call.reject("Could not start the listening service. Open the app and try again: " + e.getMessage());
        }
    }

    private void send(String action) {
        Context ctx = getContext();
        ctx.startService(new Intent(ctx, WakeWordService.class).setAction(action));
    }

    @PluginMethod public void stop(PluginCall call) { send(WakeWordService.ACTION_STOP); call.resolve(); }

    // The web layer calls pause() when the conversation starts (releases the microphone) and resume() when it ends.
    @PluginMethod public void pause(PluginCall call) { if (WakeWordService.isRunning()) send(WakeWordService.ACTION_PAUSE); call.resolve(); }
    @PluginMethod public void resume(PluginCall call) { if (WakeWordService.isRunning()) send(WakeWordService.ACTION_RESUME); call.resolve(); }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("running", WakeWordService.isRunning());
        r.put("paused", WakeWordService.isPaused());
        call.resolve(r);
    }

    @PluginMethod
    public void getPendingWake(PluginCall call) {
        JSObject r = new JSObject();
        r.put("word", pendingWake == null ? JSObject.NULL : pendingWake);
        pendingWake = null;
        call.resolve(r);
    }
}
