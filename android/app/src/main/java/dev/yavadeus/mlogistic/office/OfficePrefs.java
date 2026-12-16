package dev.yavadeus.mlogistic.office;

import android.content.Context;
import android.content.SharedPreferences;
import java.security.SecureRandom;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * What the background check needs, kept by Android: the office IPs (handed
 * over by the app, whose own storage the job cannot read) and what happened
 * today (office seen in the morning, in the afternoon; what was already
 * notified), and the month's presence as the app last read it.
 */
final class OfficePrefs {

    private static final String FILE = "office_watch";
    private static final String IPS = "ips";
    private static final String SEEN_MORNING = "seenMorning";
    private static final String SEEN_AFTERNOON = "seenAfternoon";
    /** {"2026-12-10": ["P", "T"], ...}: the presence by day, as the app last read it. */
    private static final String DAYS = "days";
    private static final String ACCEPT_KEY = "acceptKey";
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

    /**
     * A random key for the notification's button. Any app on the phone can
     * open ours on a link of its own making; only ours knows this key.
     */
    String newAcceptKey() {
        byte[] bytes = new byte[16];
        new SecureRandom().nextBytes(bytes);
        StringBuilder key = new StringBuilder();
        for (byte b : bytes) key.append(String.format(Locale.ROOT, "%02x", b));
        prefs.edit().putString(ACCEPT_KEY, key.toString()).apply();
        return key.toString();
    }

    /** Whether the key is the last notification's: true once only. */
    boolean takeAcceptKey(String key) {
        String expected = prefs.getString(ACCEPT_KEY, null);
        if (expected == null || !expected.equals(key)) return false;
        prefs.edit().remove(ACCEPT_KEY).apply();
        return true;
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

    private JSONObject days() {
        try {
            return new JSONObject(prefs.getString(DAYS, "{}"));
        } catch (JSONException broken) {
            return new JSONObject();
        }
    }

    /** Whether the app told today's presence (an unset day included). */
    boolean knowsToday() {
        return days().has(today());
    }

    /** Today's presence for a half (P, T...; "?" unreadable), null when unset or never told. */
    String code(boolean afternoon) {
        JSONArray halves = days().optJSONArray(today());
        if (halves == null || halves.isNull(afternoon ? 1 : 0)) return null;
        return halves.optString(afternoon ? 1 : 0, null);
    }

    /** The days the app read ({date, morning, afternoon}), over those it told before; past days dropped. */
    void setDays(JSONArray told) throws JSONException {
        JSONObject days = days();
        for (int i = 0; i < told.length(); i++) {
            JSONObject day = told.getJSONObject(i);
            JSONArray halves = new JSONArray();
            halves.put(day.isNull("morning") ? JSONObject.NULL : day.getString("morning"));
            halves.put(day.isNull("afternoon") ? JSONObject.NULL : day.getString("afternoon"));
            days.put(day.getString("date"), halves);
        }
        String today = today();
        for (Iterator<String> dates = days.keys(); dates.hasNext(); ) {
            if (dates.next().compareTo(today) < 0) dates.remove();
        }
        prefs.edit().putString(DAYS, days.toString()).apply();
    }
}
