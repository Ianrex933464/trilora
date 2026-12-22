package ro.trilora.mobile;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import org.json.JSONObject;

/**
 * Central TRILORA API client. All requests use the configured base URL, versioned paths (/api/v1)
 * and optional Bearer tokens. Works with HttpURLConnection, which exists on Android 4.0+.
 */
public final class Api {
    private static boolean tlsPrepared = false;

    private Api() {
    }

    public static class ApiException extends Exception {
        public final int status;
        public final String code;

        public ApiException(int status, String code, String message) {
            super(message);
            this.status = status;
            this.code = code == null ? "" : code;
        }
    }

    /** Makes TLS 1.2 available on Android versions that support it but do not enable it by default. */
    private static synchronized void prepareTls() {
        if (tlsPrepared) return;
        tlsPrepared = true;
        try {
            SSLContext sc = SSLContext.getInstance("TLSv1.2");
            sc.init(null, null, null);
            HttpsURLConnection.setDefaultSSLSocketFactory(sc.getSocketFactory());
        } catch (Throwable ignored) {
            // Older Android releases keep their platform default (TLS 1.0).
        }
    }

    public static String base(Context c) {
        String s = Prefs.serverUrl(c).trim();
        while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
        return s;
    }

    public static String origin(Context c) {
        String b = base(c);
        int i = b.indexOf("/api/");
        return i > 0 ? b.substring(0, i) : b;
    }

    /** Turns a server path like /images/a.jpg into a full URL on the configured TRILORA server. */
    public static String resolve(Context c, String path) {
        if (path == null || path.length() == 0) return "";
        if (path.startsWith("http://") || path.startsWith("https://")) return path;
        if (path.startsWith("/")) return origin(c) + path;
        return origin(c) + "/" + path;
    }

    public static JSONObject get(Context c, String path) throws ApiException {
        return request(c, "GET", path, null, true);
    }

    public static JSONObject getPublic(Context c, String path) throws ApiException {
        return request(c, "GET", path, null, false);
    }

    public static JSONObject post(Context c, String path, JSONObject body) throws ApiException {
        return request(c, "POST", path, body, true);
    }

    public static JSONObject postPublic(Context c, String path, JSONObject body) throws ApiException {
        return request(c, "POST", path, body, false);
    }

    /** POST with an explicit token (used for signing out after the local session is already cleared). */
    public static JSONObject postWithToken(Context c, String token, String path, JSONObject body) throws ApiException {
        return requestWithToken(c, "POST", path, body, token, true);
    }

    private static JSONObject request(Context c, String method, String path, JSONObject body, boolean auth) throws ApiException {
        return requestWithToken(c, method, path, body, auth ? Prefs.token(c) : "", auth);
    }

    private static JSONObject requestWithToken(Context c, String method, String path, JSONObject body, String token, boolean auth) throws ApiException {
        prepareTls();
        HttpURLConnection conn = null;
        try {
            URL url = new URL(base(c) + path);
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(12000);
            conn.setReadTimeout(30000);
            conn.setRequestMethod(method);
            conn.setRequestProperty("Accept", "application/json");
            conn.setRequestProperty("User-Agent", "TRILORA-Android/1.0");
            if (auth && token != null && token.length() > 0) {
                conn.setRequestProperty("Authorization", "Bearer " + token);
            }
            if (body != null) {
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                byte[] out = body.toString().getBytes("UTF-8");
                conn.setFixedLengthStreamingMode(out.length);
                OutputStream os = conn.getOutputStream();
                os.write(out);
                os.flush();
                os.close();
            }
            int status = conn.getResponseCode();
            InputStream is = status >= 400 ? conn.getErrorStream() : conn.getInputStream();
            String text = readAll(is);
            if (is != null) {
                try {
                    is.close();
                } catch (Exception ignored) {
                }
            }
            JSONObject json = null;
            if (text != null && text.trim().length() > 0) {
                try {
                    json = new JSONObject(text);
                } catch (Exception ignored) {
                }
            }
            if (status >= 400) {
                String message = "";
                String code = "";
                if (json != null) {
                    Object err = json.opt("error");
                    if (err instanceof JSONObject) {
                        JSONObject eo = (JSONObject) err;
                        message = Ui.s(eo, "message");
                        code = Ui.s(eo, "code");
                    } else {
                        message = Ui.s(json, "error");
                        if (message.length() == 0) message = Ui.s(json, "message");
                        code = Ui.s(json, "code");
                    }
                }
                if (message.length() == 0) message = "Server error (" + status + ")";
                throw new ApiException(status, code, message);
            }
            return json == null ? new JSONObject() : json;
        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            String msg = e.getMessage();
            throw new ApiException(0, "network", msg == null || msg.length() == 0 ? "Network error" : msg);
        } finally {
            if (conn != null) conn.disconnect();
        }
    }

    private static String readAll(InputStream is) throws Exception {
        if (is == null) return "";
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = is.read(buf)) != -1) bos.write(buf, 0, n);
        return new String(bos.toByteArray(), "UTF-8");
    }
}
