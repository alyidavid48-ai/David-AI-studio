package com.davidaistudio.app;

import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Decides whether a Vosk FINAL result is a wake word. No Android dependencies, so it can be unit-tested on a plain JVM.
 * Vosk is run with a restricted grammar ["david","ali","[unk]"], so everything else the person says comes back as [unk].
 * Rules: the utterance must START with an enabled wake word whose confidence is high enough; only [unk] may follow.
 */
public final class WakeMatcher {
    public static final class Hit {
        public final String word;
        public final double confidence;
        Hit(String word, double confidence) { this.word = word; this.confidence = confidence; }
    }

    private static final Pattern TEXT = Pattern.compile("\"text\"\\s*:\\s*\"([^\"]*)\"");
    private static final Pattern ENTRY = Pattern.compile("\\{[^{}]*?\"conf\"\\s*:\\s*([0-9.eE+-]+)[^{}]*?\"word\"\\s*:\\s*\"([^\"]*)\"[^{}]*?\\}|\\{[^{}]*?\"word\"\\s*:\\s*\"([^\"]*)\"[^{}]*?\"conf\"\\s*:\\s*([0-9.eE+-]+)[^{}]*?\\}");

    private WakeMatcher() {}

    public static Hit match(String json, Set<String> enabledWords, double minConfidence) {
        if (json == null || enabledWords == null || enabledWords.isEmpty()) return null;
        Matcher t = TEXT.matcher(json);
        if (!t.find()) return null;
        String[] tokens = t.group(1).trim().toLowerCase(Locale.ROOT).split("\\s+");
        if (tokens.length == 0 || tokens[0].isEmpty()) return null;
        String first = tokens[0];
        if (!enabledWords.contains(first)) return null;
        for (int i = 1; i < tokens.length; i++) if (!"[unk]".equals(tokens[i])) return null;

        double conf = -1;
        Matcher e = ENTRY.matcher(json);
        while (e.find()) {
            String word = e.group(2) != null ? e.group(2) : e.group(3);
            String c = e.group(1) != null ? e.group(1) : e.group(4);
            if (first.equalsIgnoreCase(word)) { try { conf = Double.parseDouble(c); } catch (NumberFormatException ignored) { conf = -1; } break; }
        }
        if (conf < minConfidence) return null; // also rejects results with no per-word confidence
        return new Hit(first, conf);
    }
}
