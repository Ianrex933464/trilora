package ro.trilora.mobile;

import android.content.Context;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** In-memory copy of the last TRILORA bootstrap payload (users, media, posts, comments, messages). */
public final class AppData {
    public static JSONObject state = new JSONObject();
    public static JSONObject currentUser = null;
    public static String currentUserId = "";
    public static boolean loaded = false;

    private AppData() {
    }

    public static void clearAll() {
        state = new JSONObject();
        currentUser = null;
        currentUserId = "";
        loaded = false;
    }

    public static void clearSession(Context c) {
        currentUser = null;
        currentUserId = "";
        Prefs.logout(c);
    }

    public static JSONArray users() {
        return Ui.arr(state, "users");
    }

    public static JSONArray media() {
        return Ui.arr(state, "media");
    }

    public static JSONArray posts() {
        return Ui.arr(state, "posts");
    }

    public static JSONArray comments() {
        return Ui.arr(state, "comments");
    }

    public static JSONArray messages() {
        return Ui.arr(state, "messages");
    }

    /** Applies a bootstrap or mutation response to memory and to the saved session. */
    public static void apply(JSONObject payload, Context c) {
        if (payload == null) return;
        JSONObject st = payload.optJSONObject("state");
        if (st != null) state = st;
        JSONObject user = payload.optJSONObject("user");
        String uid = Ui.s(payload, "currentUserId");
        String token = Ui.s(payload, "token");
        if (token.length() > 0) Prefs.setToken(c, token);
        if (user != null && user.length() > 0) {
            currentUser = user;
            currentUserId = Ui.s(user, "id");
            Prefs.saveUser(c, user);
        } else if (uid.length() > 0) {
            currentUserId = uid;
            currentUser = findUser(uid);
        } else {
            // Guest bootstrap or sign-out response.
            currentUser = null;
            currentUserId = "";
        }
        loaded = true;
    }

    public static JSONObject findUser(String id) {
        if (id == null || id.length() == 0) return null;
        JSONArray a = users();
        for (int i = 0; i < a.length(); i++) {
            JSONObject u = a.optJSONObject(i);
            if (u != null && id.equals(Ui.s(u, "id"))) return u;
        }
        return null;
    }

    public static JSONObject findUserByUsername(String username) {
        if (username == null) return null;
        JSONArray a = users();
        for (int i = 0; i < a.length(); i++) {
            JSONObject u = a.optJSONObject(i);
            if (u != null && username.equalsIgnoreCase(Ui.s(u, "username"))) return u;
        }
        return null;
    }

    public static JSONObject findMedia(String id) {
        if (id == null || id.length() == 0) return null;
        JSONArray a = media();
        for (int i = 0; i < a.length(); i++) {
            JSONObject m = a.optJSONObject(i);
            if (m != null && id.equals(Ui.s(m, "id"))) return m;
        }
        return null;
    }

    public static JSONObject findPost(String id) {
        if (id == null || id.length() == 0) return null;
        JSONArray a = posts();
        for (int i = 0; i < a.length(); i++) {
            JSONObject p = a.optJSONObject(i);
            if (p != null && id.equals(Ui.s(p, "id"))) return p;
        }
        return null;
    }

    public static int countUploads(String userId) {
        int n = 0;
        JSONArray a = media();
        for (int i = 0; i < a.length(); i++) {
            JSONObject m = a.optJSONObject(i);
            if (m != null && userId != null && userId.equals(Ui.s(m, "userId"))) n++;
        }
        return n;
    }

    public static boolean isFollowing(JSONObject user, String targetId) {
        if (user == null || targetId == null) return false;
        JSONArray a = Ui.arr(user, "following");
        for (int i = 0; i < a.length(); i++) {
            if (targetId.equals(a.optString(i, ""))) return true;
        }
        return false;
    }

    public static boolean isLiked(JSONObject media, String userId) {
        if (media == null || userId == null || userId.length() == 0) return false;
        JSONArray a = Ui.arr(media, "likes");
        for (int i = 0; i < a.length(); i++) {
            Object v = a.opt(i);
            if (v instanceof JSONObject && userId.equals(Ui.s((JSONObject) v, "userId"))) return true;
            if (v instanceof String && userId.equals(v)) return true;
        }
        return false;
    }

    /** Filters media by type, user and a free-text query (title, description, author, tags). */
    public static List<JSONObject> filterMedia(String type, String query, String userId) {
        List<JSONObject> out = new ArrayList<JSONObject>();
        String q = query == null ? "" : query.trim().toLowerCase(Locale.US);
        JSONArray a = media();
        for (int i = 0; i < a.length(); i++) {
            JSONObject m = a.optJSONObject(i);
            if (m == null) continue;
            if (userId != null && !userId.equals(Ui.s(m, "userId"))) continue;
            if (type != null && type.length() > 0 && !"all".equals(type) && !type.equals(Ui.s(m, "type"))) continue;
            if (q.length() > 0) {
                JSONObject owner = findUser(Ui.s(m, "userId"));
                StringBuilder sb = new StringBuilder();
                sb.append(Ui.L(m.optJSONObject("title"), "en")).append(' ');
                sb.append(Ui.L(m.optJSONObject("title"), "ro")).append(' ');
                sb.append(Ui.L(m.optJSONObject("description"), "en")).append(' ');
                sb.append(Ui.L(m.optJSONObject("description"), "ro")).append(' ');
                if (owner != null) {
                    sb.append(Ui.s(owner, "name")).append(' ');
                    sb.append(Ui.s(owner, "username")).append(' ');
                }
                JSONArray tags = Ui.arr(m, "tags");
                for (int t = 0; t < tags.length(); t++) sb.append(tags.optString(t, "")).append(' ');
                if (sb.toString().toLowerCase(Locale.US).indexOf(q) < 0) continue;
            }
            out.add(m);
        }
        return out;
    }

    public static List<JSONObject> commentsFor(String mediaId) {
        List<JSONObject> out = new ArrayList<JSONObject>();
        JSONArray a = comments();
        for (int i = 0; i < a.length(); i++) {
            JSONObject cm = a.optJSONObject(i);
            if (cm != null && mediaId != null && mediaId.equals(Ui.s(cm, "mediaId"))) out.add(cm);
        }
        return out;
    }

    /** Similar clips: same type first, then other types; highest view count first. */
    public static List<JSONObject> similarMedia(JSONObject media, int limit) {
        List<JSONObject> out = new ArrayList<JSONObject>();
        if (media == null) return out;
        final String type = Ui.s(media, "type");
        JSONArray a = media();
        for (int i = 0; i < a.length(); i++) {
            JSONObject m = a.optJSONObject(i);
            if (m == null) continue;
            if (Ui.s(media, "id").equals(Ui.s(m, "id"))) continue;
            out.add(m);
        }
        Collections.sort(out, new Comparator<JSONObject>() {
            public int compare(JSONObject a, JSONObject b) {
                boolean at = type.equals(Ui.s(a, "type"));
                boolean bt = type.equals(Ui.s(b, "type"));
                if (at != bt) return at ? -1 : 1;
                int av = a.optInt("views", 0);
                int bv = b.optInt("views", 0);
                return av == bv ? 0 : (av < bv ? 1 : -1);
            }
        });
        if (out.size() > limit) return out.subList(0, limit);
        return out;
    }
}
