package ro.trilora.mobile;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.os.Build;
import android.text.InputType;
import android.view.View;
import android.view.ViewGroup;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.util.Locale;

/** Base activity: applies the saved language and holds common navigation and the server URL dialog. */
public abstract class BaseActivity extends Activity {

    @Override
    public Resources getResources() {
        Resources res = super.getResources();
        Locale locale = new Locale(Prefs.lang(this));
        Configuration cfg = new Configuration(res.getConfiguration());
        if (Build.VERSION.SDK_INT >= 17) {
            cfg.setLocale(locale);
            return createConfigurationContext(cfg).getResources();
        }
        cfg.locale = locale;
        res.updateConfiguration(cfg, res.getDisplayMetrics());
        return res;
    }

    protected boolean isRo() {
        return "ro".equals(Prefs.lang(this));
    }

    protected String tr(String en, String ro) {
        return isRo() ? ro : en;
    }

    protected void toast(String message) {
        Toast.makeText(getApplicationContext(), message, Toast.LENGTH_SHORT).show();
    }

    protected void toast(int resId) {
        toast(getString(resId));
    }

    protected void goMain() {
        Intent i = new Intent(this, MainActivity.class);
        i.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(i);
        finish();
    }

    protected void goAuth() {
        startActivity(new Intent(this, AuthActivity.class));
    }

    protected void goUpload() {
        if (Prefs.token(this).length() == 0) {
            toast(R.string.menu_not_signed_in);
            goAuth();
            return;
        }
        startActivity(new Intent(this, UploadActivity.class));
    }

    protected void openInfo(String page) {
        Intent i = new Intent(this, InfoActivity.class);
        i.putExtra("page", page);
        startActivity(i);
    }

    protected void toggleLanguage() {
        Prefs.setLang(this, isRo() ? "en" : "ro");
        recreate();
    }

    /** Dialog that changes the configurable TRILORA API base URL. */
    protected void showServerDialog() {
        final EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        input.setText(Prefs.serverUrl(this));
        input.setHint(R.string.server_dialog_hint);
        FrameLayout wrapper = new FrameLayout(this);
        int pad = Ui.dp(this, 16);
        wrapper.setPadding(pad, pad / 2, pad, 0);
        wrapper.addView(input, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

        AlertDialog.Builder b = new AlertDialog.Builder(this);
        b.setTitle(R.string.server_dialog_title)
            .setView(wrapper)
            .setPositiveButton(android.R.string.ok, null)
            .setNeutralButton(R.string.server_reset, null)
            .setNegativeButton(android.R.string.cancel, null);
        final AlertDialog dialog = b.create();
        dialog.show();

        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                String url = input.getText().toString().trim();
                while (url.endsWith("/")) url = url.substring(0, url.length() - 1);
                if (!(url.startsWith("http://") || url.startsWith("https://")) || url.length() < 10) {
                    toast(R.string.server_bad_url);
                    return;
                }
                if (url.toLowerCase(Locale.US).contains("trilulilu")) {
                    toast(R.string.server_original_blocked);
                    return;
                }
                Prefs.setServerUrl(BaseActivity.this, url);
                dialog.dismiss();
                toast(R.string.server_saved);
                onServerChanged();
            }
        });
        dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                input.setText(Prefs.DEFAULT_SERVER);
            }
        });
    }

    /** Called after the server URL is changed and saved. */
    protected void onServerChanged() {
    }
}
