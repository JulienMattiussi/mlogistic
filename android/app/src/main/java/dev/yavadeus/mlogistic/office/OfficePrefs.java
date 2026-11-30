package dev.yavadeus.mlogistic.office;

import android.content.Context;
import android.content.SharedPreferences;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * What the background check needs, kept by Android: the office IPs (handed
 * over by the app, whose own storage the job cannot read) and what happened
 * today (office seen in the morning, in the afternoon; today's presence as
 * the app last read it; what was already notified).
 */
final class OfficePrefs {

    private static final String FILE = "office_watch";
    private static final String IPS = "ips";
    private static final String SEEN_MORNING = "seenMorning";
    private static final String SEEN_AFTERNOON = "seenAfternoon";
    private static final String TODAY = "today";
    private static final String MORNING_CODE = "morningCode";
    private static final String AFTERNOON_CODE = "afternoonCode";
    static final String NOTIFIED_MORNING = "notifiedMorning";
    static final String NOTIFIED_AFTERNOON = "notifiedAfternoon";
    static final String NOTIFIED_EVENING = "notifiedEvening";

    private final SharedPreferences prefs;

    OfficePrefs(Context context) {
        prefs = context.getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }

    static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
    }

    Set<String> ips() {
        return new HashSet<>(prefs.getStringSet(IPS, new HashSet<>()));
    }

    void setIps(Set<String> ips) {
        prefs.edit().putStringSet(IPS, ips).apply();
    }

    boolean isToday(String key) {
        return today().equals(prefs.getString(key, ""));
    }

    void markToday(String key) {
        prefs.edit().putString(key, today()).apply();
    }

    boolean seenThisMorning() {
        return isToday(SEEN_MORNING);
    }

    boolean seenThisAfternoon() {
        return isToday(SEEN_AFTERNOON);
    }

    void markSeen(boolean afternoon) {
        markToday(afternoon ? SEEN_AFTERNOON : SEEN_MORNING);
    }

    /** Today's presence for a half (P, T...; "?" unreadable), null when unset or not told today. */
    String code(boolean afternoon) {
        if (!isToday(TODAY)) return null;
        return prefs.getString(afternoon ? AFTERNOON_CODE : MORNING_CODE, null);
    }

    void setToday(String morning, String afternoon) {
        prefs.edit().putString(TODAY, today()).putString(MORNING_CODE, morning).putString(AFTERNOON_CODE, afternoon).apply();
    }
}
