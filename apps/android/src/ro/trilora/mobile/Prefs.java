package ro.trilora.mobile;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONObject;

/** Small persistent store for the Supabase URL, publishable key, token, language and the last signed-in user. */
public final class Prefs {
    /** TRILORA Supabase project URL. The REST, Auth and Storage APIs live under this URL. */
    public static final String DEFAULT_SERVER = "https://gsgtjmlaaegvapowklgz.supabase.co";
    /** Public client key. Row Level Security protects every row. Never put a secret/service key here. */
    public static final String PUBLISHABLE_KEY = "sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0";

    private static final String FILE = "trilora_prefs";

    private Prefs() {
    }

    private static SharedPreferences sp(Context c) {
        return c.getApplicationContext().getSharedPreferences(FILE, Context.MODE_PRIVATE);
    }

    public static String token(Context c) {
        return sp(c).getString("token", "");
    }

    public static void setToken(Context c, String value) {
        sp(c).edit().putString("token", value == null ? "" : value).commit();
    }

    public static String serverUrl(Context c) {
        String value = sp(c).getString("server_url", DEFAULT_SERVER);
        if (value == null || value.trim().length() == 0) return DEFAULT_SERVER;
        return value.trim();
    }

    public static void setServerUrl(Context c, String value) {
        String v = value == null ? "" : value.trim();
        while (v.endsWith("/")) v = v.substring(0, v.length() - 1);
        sp(c).edit().putString("server_url", v).commit();
    }

    public static String publishableKey(Context c) {
        String value = sp(c).getString("api_key", PUBLISHABLE_KEY);
        if (value == null || value.trim().length() == 0) return PUBLISHABLE_KEY;
        return value.trim();
    }

    public static void setPublishableKey(Context c, String value) {
        String v = value == null ? "" : value.trim();
        if (v.length() == 0) v = PUBLISHABLE_KEY;
        sp(c).edit().putString("api_key", v).commit();
    }

    public static String lang(Context c) {
        return sp(c).getString("lang", "en");
    }

    public static void setLang(Context c, String value) {
        sp(c).edit().putString("lang", "ro".equals(value) ? "ro" : "en").commit();
    }

    public static void saveUser(Context c, JSONObject user) {
        if (user == null) return;
        sp(c).edit()
            .putString("user_id", Ui.s(user, "id"))
            .putString("user_username", Ui.s(user, "username"))
            .putString("user_name", Ui.s(user, "name"))
            .putString("user_color", Ui.s(user, "color"))
            .commit();
    }

    public static String userId(Context c) {
        return sp(c).getString("user_id", "");
    }

    public static String username(Context c) {
        return sp(c).getString("user_username", "");
    }

    public static String userName(Context c) {
        return sp(c).getString("user_name", "");
    }

    public static void logout(Context c) {
        sp(c).edit()
            .remove("token")
            .remove("user_id")
            .remove("user_username")
            .remove("user_name")
            .remove("user_color")
            .commit();
    }
}
