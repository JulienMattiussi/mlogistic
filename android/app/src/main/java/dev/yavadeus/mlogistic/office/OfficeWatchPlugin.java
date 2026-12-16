package dev.yavadeus.mlogistic.office;

import androidx.core.app.NotificationManagerCompat;
import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.TimeUnit;

/** The app's side of the background office check (lib/officeWatch.ts). */
@CapacitorPlugin(name = "OfficeWatch")
public class OfficeWatchPlugin extends Plugin {

    private static final String WORK = "office-watch";

    @PluginMethod
    public void configure(PluginCall call) {
        try {
            JSArray list = call.getArray("officeIps", new JSArray());
            Set<String> ips = new HashSet<>();
            for (int i = 0; i < list.length(); i++) ips.add(list.getString(i));
            new OfficePrefs(getContext()).setIps(ips);

            WorkManager work = WorkManager.getInstance(getContext());
            if (call.getBoolean("enabled", false) && !ips.isEmpty()) {
                Constraints online = new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
                PeriodicWorkRequest request = new PeriodicWorkRequest.Builder(OfficeWorker.class, 15, TimeUnit.MINUTES)
                    .setConstraints(online)
                    .build();
                work.enqueueUniquePeriodicWork(WORK, ExistingPeriodicWorkPolicy.KEEP, request);
            } else {
                work.cancelUniqueWork(WORK);
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("Détection du bureau impossible à régler : " + error.getMessage());
        }
    }

    @PluginMethod
    public void seenToday(PluginCall call) {
        OfficePrefs prefs = new OfficePrefs(getContext());
        JSObject result = new JSObject();
        result.put("morning", prefs.seenThisMorning());
        result.put("afternoon", prefs.seenThisAfternoon());
        call.resolve(result);
    }

    /** Whether the link the app was opened on comes from our notification (OfficePrefs.newAcceptKey). */
    @PluginMethod
    public void takeAcceptKey(PluginCall call) {
        JSObject result = new JSObject();
        result.put("valid", new OfficePrefs(getContext()).takeAcceptKey(call.getString("key")));
        call.resolve(result);
    }

    /** The month's presence from the app; the notification shown, if any, is settled by opening it. */
    @PluginMethod
    public void setDays(PluginCall call) {
        try {
            new OfficePrefs(getContext()).setDays(call.getArray("days", new JSArray()));
            NotificationManagerCompat.from(getContext()).cancel(OfficeWorker.TAG, OfficeWorker.NOTIFICATION_ID);
            call.resolve();
        } catch (Exception error) {
            call.reject("Présence impossible à transmettre : " + error.getMessage());
        }
    }
}
