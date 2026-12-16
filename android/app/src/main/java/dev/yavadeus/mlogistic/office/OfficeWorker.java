package dev.yavadeus.mlogistic.office;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import dev.yavadeus.mlogistic.MainActivity;
import dev.yavadeus.mlogistic.R;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;
import java.util.Locale;

/**
 * Every 15 minutes or so (Android decides), on weekdays from 8 to 19: is the
 * phone on the office network? Noted for the morning (before 13) or the
 * afternoon. Then, from today's presence as the app last told it (same rules
 * as features/presence/officeSuggestion.ts): seen in a half not set to
 * Présentiel, a notification; from 18, an afternoon set to Présentiel but
 * never seen there, or an empty day never seen there, another (Télétravail).
 * Each at most once a day. Nothing is written to
 * the sheet from here: tapping opens the app, where the user confirms.
 */
public class OfficeWorker extends Worker {

    static final String CHANNEL = "office";
    static final String TAG = "office";
    static final int NOTIFICATION_ID = 1;
    /** Same as lib/officeWatch.ts. */
    private static final String ACCEPT_URL = "mlogistic://office/accept";
    private static final int FIRST_HOUR = 8;
    private static final int LAST_HOUR = 18; // until 18:59
    /** Same as the app's AFTERNOON_HOUR and END_OF_DAY_HOUR. */
    private static final int AFTERNOON_HOUR = 13;
    private static final int END_OF_DAY_HOUR = 18;

    public OfficeWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context context = getApplicationContext();
        OfficePrefs prefs = new OfficePrefs(context);
        if (!isWorkingHours() || prefs.ips().isEmpty()) return Result.success();
        int hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
        boolean afternoon = hour >= AFTERNOON_HOUR;
        String morningCode = prefs.code(false);
        String afternoonCode = prefs.code(true);
        if ("?".equals(morningCode) || "?".equals(afternoonCode)) return Result.success();

        boolean here;
        try {
            here = isOffice(publicIp(), prefs);
        } catch (Exception offline) {
            here = false; // The next run tries again.
        }
        if (here) prefs.markSeen(afternoon);

        String code = afternoon ? afternoonCode : morningCode;
        String notified = afternoon ? OfficePrefs.NOTIFIED_AFTERNOON : OfficePrefs.NOTIFIED_MORNING;
        if (here && !"P".equals(code) && !prefs.isToday(notified)) {
            String title = afternoon ? "Au bureau cet après-midi ?" : code == null ? "Au bureau aujourd'hui ?" : "Au bureau ce matin ?";
            String text = code == null
                ? "Ton téléphone est sur le réseau du bureau : touche pour saisir ta présence."
                : "Ton téléphone est sur le réseau du bureau : touche pour passer en Présentiel.";
            // An empty afternoon leaves the morning to pick: no one-tap answer then.
            String action = code == null ? (afternoon ? null : "Saisir Présentiel") : "Passer en Présentiel";
            String to = afternoon ? cell(morningCode, "P") : cell("P", code == null ? "P" : afternoonCode);
            if (notify(context, title, text, action, cell(morningCode, afternoonCode), to)) prefs.markToday(notified);
        } else if (hour >= END_OF_DAY_HOUR && !prefs.isToday(OfficePrefs.NOTIFIED_EVENING)) {
            String from = cell(morningCode, afternoonCode);
            boolean notifiedNow = false;
            if ("P".equals(afternoonCode) && !prefs.seenThisAfternoon()) {
                notifiedNow = notify(context, "Pas vu au bureau cet après-midi", "Télétravail cet après-midi ? Touche pour corriger ta présence.", "Télétravail l'après-midi", from, cell(morningCode, "T"));
            } else if (prefs.knowsToday() && morningCode == null && afternoonCode == null
                    && !prefs.seenThisMorning() && !prefs.seenThisAfternoon()) {
                // Only a day the app read as empty: one it never told may well be filled in.
                notifiedNow = notify(context, "Pas vu au bureau aujourd'hui", "Télétravail aujourd'hui ? Touche pour saisir ta présence.", "Saisir Télétravail", from, "T");
            }
            if (notifiedNow) prefs.markToday(OfficePrefs.NOTIFIED_EVENING);
        }
        return Result.success();
    }

    private static boolean isWorkingHours() {
        Calendar now = Calendar.getInstance();
        int day = now.get(Calendar.DAY_OF_WEEK);
        int hour = now.get(Calendar.HOUR_OF_DAY);
        return day != Calendar.SATURDAY && day != Calendar.SUNDAY && hour >= FIRST_HOUR && hour <= LAST_HOUR;
    }

    /** Same rule as the app's isOfficeIp (lib/publicIp.ts). */
    private static boolean isOffice(String ip, OfficePrefs prefs) {
        String wanted = ip.trim().toLowerCase(Locale.ROOT);
        for (String office : prefs.ips()) {
            if (office.trim().toLowerCase(Locale.ROOT).equals(wanted)) return true;
        }
        return false;
    }

    private static String publicIp() throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL("https://api.ipify.org").openConnection();
        connection.setConnectTimeout(10_000);
        connection.setReadTimeout(10_000);
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8))) {
            return reader.readLine();
        } finally {
            connection.disconnect();
        }
    }

    /** A day as the sheet's cell reads: "P", "T/P", "" when unset. */
    private static String cell(String morning, String afternoon) {
        if (morning == null && afternoon == null) return "";
        if (morning != null && morning.equals(afternoon)) return morning;
        return (morning == null ? "" : morning) + "/" + (afternoon == null ? "" : afternoon);
    }

    /**
     * False when notifications are off for the app: tried again on the next run.
     * The app opens on a tap; on the action button, it opens and writes `to`
     * at once, if today is still `from` (mlogistic://office/accept, read by
     * lib/officeWatch.ts): the proposal travels with the button, since by the
     * time it is tapped the app's own suggestion may differ (the morning over).
     * Its one-time key tells it from a link made by another app.
     */
    private static boolean notify(Context context, String title, String text, String action, String from, String to) {
        NotificationManagerCompat manager = NotificationManagerCompat.from(context);
        if (!manager.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "Arrivée au bureau", NotificationManager.IMPORTANCE_DEFAULT);
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        PendingIntent tap = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder notification = new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_mlogistic)
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(tap)
            .setAutoCancel(true);
        if (action != null) {
            Intent accept = new Intent(context, MainActivity.class)
                .setAction(Intent.ACTION_VIEW)
                .setData(Uri.parse(ACCEPT_URL).buildUpon()
                    .appendQueryParameter("date", OfficePrefs.today())
                    .appendQueryParameter("from", from)
                    .appendQueryParameter("to", to)
                    .appendQueryParameter("key", new OfficePrefs(context).newAcceptKey())
                    .build())
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent acceptTap = PendingIntent.getActivity(context, 1, accept, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            notification.addAction(R.drawable.ic_stat_mlogistic, action, acceptTap);
        }
        try {
            manager.notify(TAG, NOTIFICATION_ID, notification.build());
            return true;
        } catch (SecurityException denied) {
            return false;
        }
    }
}
