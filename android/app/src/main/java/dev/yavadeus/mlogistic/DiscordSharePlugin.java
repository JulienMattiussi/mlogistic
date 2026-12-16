package dev.yavadeus.mlogistic;

import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

/**
 * Shares a text, with or without an image, straight to Discord, without Android's share
 * menu: Discord's own share screen opens, where the user picks the
 * conversation. Android's menu when Discord is not installed.
 */
@CapacitorPlugin(name = "DiscordShare")
public class DiscordSharePlugin extends Plugin {

    private static final String DISCORD = "com.discord";

    @PluginMethod
    public void share(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_SEND);
            intent.putExtra(Intent.EXTRA_TEXT, call.getString("text", ""));
            String image = call.getString("image");
            if (image == null) {
                intent.setType("text/plain");
            } else {
                File dir = new File(getContext().getCacheDir(), "share");
                if (!dir.exists() && !dir.mkdirs()) throw new Exception("Cache inaccessible.");
                File file = new File(dir, new File(call.getString("fileName", "image.png")).getName());
                try (FileOutputStream out = new FileOutputStream(file)) {
                    out.write(Base64.decode(image, Base64.DEFAULT));
                }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
                intent.setType("image/png");
                intent.putExtra(Intent.EXTRA_STREAM, uri);
                intent.setClipData(ClipData.newRawUri("", uri));
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            }

            JSObject result = new JSObject();
            try {
                getActivity().startActivity(new Intent(intent).setPackage(DISCORD));
                result.put("target", "discord");
            } catch (ActivityNotFoundException missing) {
                getActivity().startActivity(Intent.createChooser(intent, null));
                result.put("target", "chooser");
            }
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Partage impossible : " + error.getMessage());
        }
    }
}
