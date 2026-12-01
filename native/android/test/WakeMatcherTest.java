import com.davidaistudio.app.WakeMatcher;
import java.util.Set;

public class WakeMatcherTest {
    static int failures = 0;
    static void check(boolean ok, String name) { System.out.println((ok ? "PASS " : "FAIL ") + name); if (!ok) failures++; }
    static String res(String text, String word, double conf) {
        return "{\"result\":[{\"conf\":" + conf + ",\"end\":1.0,\"start\":0.2,\"word\":\"" + word + "\"}],\"text\":\"" + text + "\"}";
    }
    public static void main(String[] a) {
        Set<String> both = Set.of("david", "ali");
        check(WakeMatcher.match(res("david", "david", 0.97), both, 0.75) != null, "david accepted");
        check(WakeMatcher.match(res("ali", "ali", 0.9), both, 0.75).word.equals("ali"), "ali accepted");
        check(WakeMatcher.match(res("david [unk] [unk]", "david", 0.9), both, 0.75) != null, "david followed by unknown speech accepted");
        check(WakeMatcher.match(res("[unk] david", "david", 0.99), both, 0.75) == null, "mid-sentence david rejected");
        check(WakeMatcher.match(res("david", "david", 0.4), both, 0.75) == null, "low confidence rejected");
        check(WakeMatcher.match(res("ali", "ali", 0.99), Set.of("david"), 0.75) == null, "disabled word rejected");
        check(WakeMatcher.match("{\"text\":\"david\"}", both, 0.75) == null, "no confidence info rejected");
        check(WakeMatcher.match(res("[unk]", "[unk]", 0.99), both, 0.75) == null, "unknown only rejected");
        check(WakeMatcher.match("{\"text\":\"\"}", both, 0.75) == null, "empty rejected");
        check(WakeMatcher.match(null, both, 0.75) == null, "null rejected");
        check(WakeMatcher.match(res("david", "david", 0.9), Set.of(), 0.75) == null, "no enabled words rejected");
        check(WakeMatcher.match("{\"result\":[{\"word\":\"david\",\"conf\":0.88}],\"text\":\"david\"}", both, 0.75) != null, "word-before-conf field order accepted");
        System.out.println(failures == 0 ? "ALL PASSED" : failures + " FAILED");
        System.exit(failures == 0 ? 0 : 1);
    }
}
