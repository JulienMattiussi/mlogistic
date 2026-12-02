package dev.yavadeus.mlogistic;

import android.app.ActivityManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/**
 * What the phone allows the background office check (lib/phoneSettings.ts):
 * notifications, battery optimisation, background restriction, and the
 * screens to change them. Xiaomi's own restrictions cannot be read: only the
 * brand is told, for the app to give its advice.
 */
@CapacitorPlugin(name = "PhoneSettings")
public class PhoneSettingsPlugin extends Plugin {

    @PluginMethod
    public void status(PluginCall call) {
        Context context = getContext();
        String packageName = context.getPackageName();
        PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        boolean batteryExempt = Build.VERSION.SDK_INT < Build.VERSION_CODES.M
            || (power != null && power.isIgnoringBatteryOptimizations(packageName));
        boolean backgroundRestricted = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            ActivityManager activities = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
            backgroundRestricted = activities != null && activities.isBackgroundRestricted();
        }
        String brand = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase(Locale.ROOT);
        JSObject result = new JSObject();
        result.put("notifications", NotificationManagerCompat.from(context).areNotificationsEnabled());
        result.put("batteryExempt", batteryExempt);
        result.put("backgroundRestricted", backgroundRestricted);
        result.put("xiaomi", brand.contains("xiaomi") || brand.contains("redmi") || brand.contains("poco"));
        call.resolve(result);
    }

    /** Android's own dialog: « let mLogistic run in the background? », one tap. */
    @PluginMethod
    public void openBatteryExemption(PluginCall call) {
        String packageName = getContext().getPackageName();
        Intent ask = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + packageName));
        if (!start(ask)) start(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
        call.resolve();
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        if (!start(intent)) start(appDetails());
        call.resolve();
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        start(appDetails());
        call.resolve();
    }

    private Intent appDetails() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
    }

    private boolean start(Intent intent) {
        try {
            getActivity().startActivity(intent);
            return true;
        } catch (ActivityNotFoundException missing) {
            return false;
        }
    }
}
