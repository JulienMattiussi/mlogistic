package dev.yavadeus.mlogistic;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.GoogleAuthUtil;

/**
 * Google Play services keeps handing out an access token it cached, even once
 * Google revoked it (signing out of the web version revokes the grant): the
 * sign-in then succeeds with a dead token, again and again. Dropping it from
 * the cache makes the next sign-in fetch a fresh one (lib side: googleAuth.ts).
 */
@CapacitorPlugin(name = "GoogleToken")
public class GoogleTokenPlugin extends Plugin {

    @PluginMethod
    public void clear(PluginCall call) {
        String token = call.getString("token");
        if (token == null || token.isEmpty()) {
            call.reject("Jeton manquant.");
            return;
        }
        // Not on the main thread: Play services answers over IPC.
        new Thread(() -> {
            try {
                GoogleAuthUtil.clearToken(getContext(), token);
                call.resolve();
            } catch (Exception error) {
                call.reject("Jeton Google impossible à oublier : " + error.getMessage());
            }
        }).start();
    }
}
