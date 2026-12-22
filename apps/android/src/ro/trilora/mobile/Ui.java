package ro.trilora.mobile;

import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Locale;

/** Small UI and JSON helpers shared by all screens. */
public final class Ui {
    private Ui() {
    }

    public static int dp(Context c, float value) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, value, c.getResources().getDisplayMetrics());
    }

    public static String s(JSONObject o, String key) {
        if (o == null || !o.has(key) || o.isNull(key)) return "";
        String v = o.optString(key, "");
        return "null".equals(v) ? "" : v;
    }

    public static JSONArray arr(JSONObject o, String key) {
        if (o == null) return new JSONArray();
        JSONArray a = o.optJSONArray(key);
        return a == null ? new JSONArray() : a;
    }

    /** Reads a bilingual {en, ro} value, or a plain string value when the object is not bilingual. */
    public static String L(JSONObject o, String lang) {
        if (o == null) return "";
        if (o.has("en") || o.has("ro")) {
            String v = o.optString(lang, "");
            if (v.length() == 0) v = o.optString("en", o.optString("ro", ""));
            return v;
        }
        return o.optString("value", "");
    }

    public static String L(JSONObject o, Context c) {
        return L(o, Prefs.lang(c));
    }

    public static String clock(int seconds) {
        if (seconds < 0) seconds = 0;
        int m = seconds / 60;
        int s = seconds % 60;
        return m + ":" + (s < 10 ? "0" : "") + s;
    }

    public static String number(long n, Context c) {
        String raw = String.format(Locale.US, "%,d", n);
        return "ro".equals(Prefs.lang(c)) ? raw.replace(',', '.') : raw;
    }

    public static String initials(String name) {
        if (name == null) return "?";
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 0 || parts[0].length() == 0) return "?";
        if (parts.length > 1 && parts[parts.length - 1].length() > 0) {
            return (parts[0].substring(0, 1) + parts[parts.length - 1].substring(0, 1)).toUpperCase(Locale.US);
        }
        return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase(Locale.US);
    }

    /** Paints a round avatar with initials on a TextView. */
    public static void avatar(TextView tv, String name, String color) {
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        int fill = 0xff54758a;
        try {
            fill = Color.parseColor(color);
        } catch (Exception ignored) {
        }
        g.setColor(fill);
        g.setStroke(dp(tv.getContext(), 1), 0x55ffffff);
        tv.setBackgroundDrawable(g);
        tv.setText(initials(name));
    }

    public static String typeLabel(Context c, String type) {
        boolean ro = "ro".equals(Prefs.lang(c));
        if ("video".equals(type)) return "Video";
        if ("music".equals(type)) return ro ? "Muzică" : "Music";
        if ("image".equals(type)) return ro ? "Imagine" : "Image";
        return type == null ? "" : type;
    }

    public static String typeLabelUpper(Context c, String type) {
        return typeLabel(c, type).toUpperCase(Locale.US);
    }

    public static String extension(String mime, String fileName) {
        String ext = "bin";
        if (fileName != null) {
            int dot = fileName.lastIndexOf('.');
            if (dot >= 0 && dot < fileName.length() - 1) ext = fileName.substring(dot + 1).toLowerCase(Locale.US);
        }
        if ("bin".equals(ext)) {
            if ("image/jpeg".equals(mime)) ext = "jpg";
            else if ("image/png".equals(mime)) ext = "png";
            else if ("image/gif".equals(mime)) ext = "gif";
            else if ("audio/mpeg".equals(mime)) ext = "mp3";
            else if ("audio/mp4".equals(mime)) ext = "m4a";
            else if ("audio/ogg".equals(mime)) ext = "ogg";
            else if ("video/mp4".equals(mime)) ext = "mp4";
            else if ("video/3gpp".equals(mime)) ext = "3gp";
            else if ("video/webm".equals(mime)) ext = "webm";
        }
        return ext;
    }
}
