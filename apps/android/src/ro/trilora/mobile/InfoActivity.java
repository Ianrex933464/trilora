package ro.trilora.mobile;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.AsyncTask;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Native FAQ, Downloads, Rules and Account screens. FAQ and Rules are local text;
 * Downloads reads /releases from the TRILORA API; Account shows the signed-in member.
 */
public class InfoActivity extends BaseActivity {
    private LinearLayout content;
    private ProgressBar progress;
    private String page = "faq";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_info);
        content = (LinearLayout) findViewById(R.id.info_content);
        progress = (ProgressBar) findViewById(R.id.info_progress);
        String p = getIntent().getStringExtra("page");
        if (p != null && p.length() > 0) page = p;
        findViewById(R.id.btn_back).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                finish();
            }
        });
        showPage();
    }

    private void showPage() {
        if ("downloads".equals(page)) {
            loadDownloads();
        } else if ("rules".equals(page)) {
            renderArticle(getString(R.string.info_rules_title), InfoTexts.rules(isRo()));
        } else if ("account".equals(page)) {
            renderAccount();
        } else {
            renderArticle(getString(R.string.info_faq_title), InfoTexts.faq(isRo()));
        }
    }

    @Override
    protected void onServerChanged() {
        showPage();
    }

    private LinearLayout newCard() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.WHITE);
        g.setStroke(Ui.dp(this, 1), 0xffd2d2d2);
        g.setCornerRadius(Ui.dp(this, 2));
        box.setBackgroundDrawable(g);
        int pad = Ui.dp(this, 14);
        box.setPadding(pad, pad, pad, pad);
        return box;
    }

    private void addCard(LinearLayout box) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.bottomMargin = Ui.dp(this, 10);
        content.addView(box, lp);
    }

    private TextView textView(String text, float sizeSp, int color, boolean bold) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextSize(sizeSp);
        tv.setTextColor(color);
        if (bold) tv.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        tv.setLineSpacing(Ui.dp(this, 2), 1f);
        return tv;
    }

    private void addLine(LinearLayout box, TextView tv, int topDp) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = Ui.dp(this, topDp);
        box.addView(tv, lp);
    }

    private Button makeButton(String label, int backgroundRes, boolean lightText) {
        Button b = new Button(this);
        b.setText(label);
        b.setBackgroundResource(backgroundRes);
        b.setTextColor(lightText ? Color.WHITE : 0xff2e2e2e);
        b.setTextSize(13);
        b.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        b.setPadding(Ui.dp(this, 10), Ui.dp(this, 8), Ui.dp(this, 10), Ui.dp(this, 8));
        return b;
    }

    private void renderArticle(String title, String[][] sections) {
        content.removeAllViews();
        progress.setVisibility(View.GONE);
        LinearLayout head = newCard();
        head.addView(textView(title, 21f, 0xff2e2e2e, true));
        head.addView(textView(tr("TRILORA help and community information.", "Informații TRILORA pentru membri și comunitate."), 12f, 0xff777777, false));
        addCard(head);
        for (int i = 0; i < sections.length; i++) {
            LinearLayout card = newCard();
            TextView h = textView(sections[i][0], 14f, 0xff6f9614, true);
            card.addView(h);
            TextView body = textView(sections[i][1], 13f, 0xff444444, false);
            addLine(card, body, 6);
            addCard(card);
        }
    }

    private void loadDownloads() {
        content.removeAllViews();
        progress.setVisibility(View.VISIBLE);
        LinearLayout loading = newCard();
        loading.addView(textView(getString(R.string.info_loading), 13f, 0xff777777, false));
        addCard(loading);
        new AsyncTask<Void, Void, Object[]>() {
            protected Object[] doInBackground(Void... params) {
                try {
                    return new Object[]{Api.getPublic(InfoActivity.this, "/releases"), null};
                } catch (Api.ApiException e) {
                    return new Object[]{null, e};
                }
            }

            protected void onPostExecute(Object[] result) {
                if (isFinishing()) return;
                progress.setVisibility(View.GONE);
                if (result[0] != null) {
                    renderDownloads((JSONObject) result[0]);
                } else {
                    content.removeAllViews();
                    LinearLayout card = newCard();
                    card.addView(textView(getString(R.string.info_downloads_title), 21f, 0xff2e2e2e, true));
                    addLine(card, textView(getString(R.string.server_offline), 13f, 0xff444444, false), 8);
                    final Button retry = makeButton(tr("Try again", "Încearcă din nou"), R.drawable.bg_button_green, true);
                    retry.setOnClickListener(new View.OnClickListener() {
                        public void onClick(View v) {
                            loadDownloads();
                        }
                    });
                    addLine(card, retry, 10);
                    addCard(card);
                }
            }
        }.execute();
    }

    private void renderDownloads(JSONObject payload) {
        content.removeAllViews();
        boolean ro = isRo();
        LinearLayout head = newCard();
        head.addView(textView(getString(R.string.info_downloads_title), 21f, 0xff2e2e2e, true));
        head.addView(textView(ro
            ? "Aplicații oficiale pentru Android și iOS. Un buton de descărcare apare doar când pe server este publicată o versiune validă."
            : "Official applications for Android and iOS. A download button appears only when a valid build is published on this server.", 12f, 0xff666666, false));
        addLine(head, textView(getString(R.string.auth_server_label, Prefs.serverUrl(this)), 11f, 0xff777777, false), 8);
        final Button serverBtn = makeButton(getString(R.string.auth_change_server), R.drawable.bg_button_outline_dark, false);
        serverBtn.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                showServerDialog();
            }
        });
        addLine(head, serverBtn, 8);
        addCard(head);

        JSONObject android = payload.optJSONObject("android");
        if (android != null) {
            LinearLayout card = newCard();
            card.addView(textView(getString(R.string.download_android), 16f, 0xff2e2e2e, true));
            addLine(card, textView(getString(R.string.download_version, Ui.s(android, "version")), 12f, 0xff444444, false), 6);
            long size = android.optLong("sizeBytes", 0);
            addLine(card, textView(getString(R.string.download_size, size > 0 ? humanSize(size) : getString(R.string.download_size_unknown)), 12f, 0xff444444, false), 3);
            String date = Ui.s(android, "releasedAt");
            addLine(card, textView(getString(R.string.download_date, date.length() > 0 ? date : getString(R.string.download_not_released)), 12f, 0xff444444, false), 3);
            addLine(card, textView(getString(R.string.download_minos, getString(R.string.download_android_min)), 12f, 0xff444444, false), 3);
            String pkg = Ui.s(android, "packageId");
            if (pkg.length() > 0) addLine(card, textView(tr("Package: ", "Pachet: ") + pkg, 11f, 0xff777777, false), 3);
            final String url = downloadUrl(android);
            if (android.optBoolean("available", false) && url.length() > 0) {
                Button dl = makeButton(getString(R.string.download_apk), R.drawable.bg_button_green, true);
                dl.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        openUrl(url);
                    }
                });
                addLine(card, dl, 10);
                String sha = Ui.s(android, "sha256");
                if (sha.length() > 0) addLine(card, textView("SHA-256: " + sha, 9f, 0xff777777, false), 6);
            } else {
                addLine(card, textView(getString(R.string.download_no_build), 12f, 0xffb02626, true), 10);
            }
            addLine(card, textView(getString(R.string.download_instructions), 13f, 0xff2e2e2e, true), 12);
            addLine(card, textView(getString(R.string.download_android_steps), 12f, 0xff444444, false), 4);
            JSONArray notes = Ui.arr(android, "notes");
            if (notes.length() > 0) addNotes(card, notes);
            addCard(card);
        }

        JSONObject ios = payload.optJSONObject("ios");
        if (ios != null) {
            LinearLayout card = newCard();
            card.addView(textView(getString(R.string.download_ios), 16f, 0xff2e2e2e, true));
            String ver = Ui.s(ios, "version");
            if (ver.length() > 0) addLine(card, textView(getString(R.string.download_version, ver), 12f, 0xff444444, false), 6);
            addLine(card, textView(getString(R.string.download_size, ios.optLong("sizeBytes", 0) > 0 ? humanSize(ios.optLong("sizeBytes", 0)) : getString(R.string.download_not_released)), 12f, 0xff444444, false), 3);
            String idate = Ui.s(ios, "releasedAt");
            addLine(card, textView(getString(R.string.download_date, idate.length() > 0 ? idate : getString(R.string.download_not_released)), 12f, 0xff444444, false), 3);
            addLine(card, textView(getString(R.string.download_minos, getString(R.string.download_ios_min)), 12f, 0xff444444, false), 3);
            final String iurl = downloadUrl(ios);
            if (ios.optBoolean("available", false) && iurl.length() > 0) {
                Button dl = makeButton(tr("Download TRILORA IPA", "Descarcă IPA TRILORA"), R.drawable.bg_button_green, true);
                dl.setOnClickListener(new View.OnClickListener() {
                    public void onClick(View v) {
                        openUrl(iurl);
                    }
                });
                addLine(card, dl, 10);
            } else {
                addLine(card, textView(getString(R.string.download_unavailable), 12f, 0xff444444, false), 8);
            }
            addLine(card, textView(getString(R.string.download_instructions), 13f, 0xff2e2e2e, true), 12);
            addLine(card, textView(getString(R.string.download_ios_steps), 12f, 0xff444444, false), 4);
            JSONArray inotes = Ui.arr(ios, "notes");
            if (inotes.length() > 0) addNotes(card, inotes);
            addCard(card);
        }

        JSONArray history = payload.optJSONArray("history");
        LinearLayout hist = newCard();
        hist.addView(textView(getString(R.string.download_history), 15f, 0xff2e2e2e, true));
        if (history == null || history.length() == 0) {
            addLine(hist, textView(getString(R.string.download_no_build), 12f, 0xff777777, false), 6);
        } else {
            for (int i = 0; i < history.length(); i++) {
                JSONObject h = history.optJSONObject(i);
                if (h == null) continue;
                String platforms = "";
                JSONArray pl = Ui.arr(h, "platforms");
                for (int p = 0; p < pl.length(); p++) platforms += (platforms.length() > 0 ? ", " : "") + pl.optString(p, "");
                String line = "v" + Ui.s(h, "version") + " · " + Ui.s(h, "releasedAt") + (platforms.length() > 0 ? " · " + platforms : "");
                addLine(hist, textView(line, 12f, 0xff444444, true), 8);
                JSONArray hn = Ui.arr(h, "notes");
                for (int n = 0; n < hn.length(); n++) {
                    addLine(hist, textView("• " + hn.optString(n, ""), 11f, 0xff666666, false), 2);
                }
            }
        }
        addCard(hist);
    }

    private void addNotes(LinearLayout card, JSONArray notes) {
        addLine(card, textView(getString(R.string.download_notes), 13f, 0xff2e2e2e, true), 12);
        for (int i = 0; i < notes.length(); i++) {
            addLine(card, textView("• " + notes.optString(i, ""), 11f, 0xff555555, false), 2);
        }
    }

    private String downloadUrl(JSONObject release) {
        String url = Ui.s(release, "downloadUrl");
        if (url.length() == 0) url = Ui.s(release, "url");
        if (url.length() == 0) return "";
        if (url.startsWith("http://") || url.startsWith("https://")) return url;
        return Api.resolve(this, url);
    }

    private String humanSize(long bytes) {
        Locale loc = isRo() ? new Locale("ro") : Locale.US;
        if (bytes >= 1024 * 1024) return String.format(loc, "%.2f MB", bytes / 1048576.0);
        if (bytes >= 1024) return String.format(loc, "%.1f KB", bytes / 1024.0);
        return bytes + " B";
    }

    private void renderAccount() {
        content.removeAllViews();
        progress.setVisibility(View.GONE);
        JSONObject u = AppData.currentUser;
        if (u == null) {
            LinearLayout card = newCard();
            card.addView(textView(getString(R.string.info_account_title), 21f, 0xff2e2e2e, true));
            addLine(card, textView(getString(R.string.account_guest), 13f, 0xff444444, false), 8);
            Button sign = makeButton(getString(R.string.account_signin), R.drawable.bg_button_green, true);
            sign.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    goAuth();
                }
            });
            addLine(card, sign, 10);
            Button srv = makeButton(getString(R.string.auth_change_server), R.drawable.bg_button_outline_dark, false);
            srv.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    showServerDialog();
                }
            });
            addLine(card, srv, 8);
            addLine(card, textView(getString(R.string.auth_server_label, Prefs.serverUrl(this)), 11f, 0xff777777, false), 8);
            addCard(card);
            return;
        }
        LinearLayout head = newCard();
        head.addView(textView(Ui.s(u, "name"), 21f, 0xff2e2e2e, true));
        addLine(head, textView(getString(R.string.account_logged_in_as) + ": @" + Ui.s(u, "username"), 12f, 0xff666666, false), 4);
        String email = Ui.s(u, "email");
        if (email.length() > 0) addLine(head, textView("Email: " + email, 12f, 0xff666666, false), 3);
        addCard(head);

        LinearLayout status = newCard();
        status.addView(textView(getString(R.string.account_status), 15f, 0xff2e2e2e, true));
        boolean verified = u.optBoolean("verified", false);
        TextView v = textView(getString(R.string.account_verified) + ": " + getString(verified ? R.string.yes : R.string.no), 13f, verified ? 0xff4b7a00 : 0xffa05a00, true);
        addLine(status, v, 6);
        if (!verified) addLine(status, textView(getString(R.string.account_unverified), 12f, 0xff666666, false), 4);
        String role = Ui.s(u, "role");
        addLine(status, textView(getString(R.string.account_role, role.length() > 0 ? role : "user"), 12f, 0xff666666, false), 4);
        addLine(status, textView(getString(R.string.account_server) + ": " + Prefs.serverUrl(this), 11f, 0xff777777, false), 6);
        final Button srv = makeButton(getString(R.string.auth_change_server), R.drawable.bg_button_outline_dark, false);
        srv.setOnClickListener(new View.OnClickListener() {
            public void onClick(View view) {
                showServerDialog();
            }
        });
        addLine(status, srv, 10);
        addCard(status);

        LinearLayout actions = newCard();
        final String webUrl = Api.origin(this) + "/#/account";
        Button web = makeButton(getString(R.string.account_manage_web), R.drawable.bg_button_green, true);
        web.setOnClickListener(new View.OnClickListener() {
            public void onClick(View view) {
                openUrl(webUrl);
            }
        });
        addLine(actions, web, 0);
        final Button out = makeButton(getString(R.string.account_signout), R.drawable.bg_button_pink, true);
        out.setOnClickListener(new View.OnClickListener() {
            public void onClick(View view) {
                signOut();
            }
        });
        addLine(actions, out, 8);
        addCard(actions);
    }

    private void signOut() {
        final String token = Prefs.token(this);
        AppData.clearSession(this);
        ImageLoader.clear();
        new AsyncTask<Void, Void, Void>() {
            protected Void doInBackground(Void... params) {
                try {
                    if (token.length() > 0) Api.postWithToken(InfoActivity.this, token, "/auth/logout", new JSONObject());
                } catch (Exception ignored) {
                }
                return null;
            }
        }.execute();
        toast(tr("You are signed out.", "Ai ieșit din cont."));
        goMain();
    }

    private void openUrl(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException e) {
            toast(R.string.account_no_web);
        } catch (Exception e) {
            toast(R.string.account_no_web);
        }
    }
}
