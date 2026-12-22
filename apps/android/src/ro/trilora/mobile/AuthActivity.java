package ro.trilora.mobile;

import android.os.AsyncTask;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONObject;

/** Native sign in and sign up screen. It talks only to the configured TRILORA API. */
public class AuthActivity extends BaseActivity {
    private EditText etIdentifier;
    private EditText etLoginPassword;
    private EditText etRegUsername;
    private EditText etRegName;
    private EditText etRegEmail;
    private EditText etRegPassword;
    private EditText etRegConfirm;
    private LinearLayout loginBox;
    private LinearLayout registerBox;
    private TextView tabLogin;
    private TextView tabRegister;
    private Button btnLogin;
    private Button btnRegister;
    private TextView tvError;
    private TextView tvServer;
    private TextView btnLang;
    private boolean registerMode = false;
    private boolean busy = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_auth);

        etIdentifier = (EditText) findViewById(R.id.et_identifier);
        etLoginPassword = (EditText) findViewById(R.id.et_login_password);
        etRegUsername = (EditText) findViewById(R.id.et_reg_username);
        etRegName = (EditText) findViewById(R.id.et_reg_name);
        etRegEmail = (EditText) findViewById(R.id.et_reg_email);
        etRegPassword = (EditText) findViewById(R.id.et_reg_password);
        etRegConfirm = (EditText) findViewById(R.id.et_reg_confirm);
        loginBox = (LinearLayout) findViewById(R.id.login_box);
        registerBox = (LinearLayout) findViewById(R.id.register_box);
        tabLogin = (TextView) findViewById(R.id.tab_login);
        tabRegister = (TextView) findViewById(R.id.tab_register);
        btnLogin = (Button) findViewById(R.id.btn_login);
        btnRegister = (Button) findViewById(R.id.btn_register);
        tvError = (TextView) findViewById(R.id.tv_auth_error);
        tvServer = (TextView) findViewById(R.id.tv_server);
        btnLang = (TextView) findViewById(R.id.btn_lang);

        btnLang.setText(isRo() ? "EN" : "RO");
        updateServerLabel();
        setMode(false);

        tabLogin.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                setMode(false);
            }
        });
        tabRegister.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                setMode(true);
            }
        });
        btnLang.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                toggleLanguage();
            }
        });
        btnLogin.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                submitLogin();
            }
        });
        btnRegister.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                submitRegister();
            }
        });
        findViewById(R.id.btn_demo).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (busy) return;
                JSONObject body = new JSONObject();
                runAuth("/auth/demo", body, true);
            }
        });
        findViewById(R.id.btn_change_server).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                showServerDialog();
            }
        });
        findViewById(R.id.link_faq).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                openInfo("faq");
            }
        });
        findViewById(R.id.link_downloads).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                openInfo("downloads");
            }
        });
        findViewById(R.id.link_rules).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                openInfo("rules");
            }
        });
    }

    private void updateServerLabel() {
        tvServer.setText(getString(R.string.auth_server_label, Prefs.serverUrl(this)));
    }

    @Override
    protected void onServerChanged() {
        updateServerLabel();
        hideError();
    }

    private void setMode(boolean register) {
        registerMode = register;
        loginBox.setVisibility(register ? View.GONE : View.VISIBLE);
        registerBox.setVisibility(register ? View.VISIBLE : View.GONE);
        tabLogin.setTextColor(getResources().getColor(register ? R.color.text_muted : R.color.trilora_green_dark));
        tabRegister.setTextColor(getResources().getColor(register ? R.color.trilora_green_dark : R.color.text_muted));
        hideError();
    }

    private void showError(String message) {
        tvError.setText(message);
        tvError.setVisibility(View.VISIBLE);
    }

    private void hideError() {
        tvError.setVisibility(View.GONE);
    }

    private void setBusy(boolean value) {
        busy = value;
        btnLogin.setEnabled(!value);
        btnRegister.setEnabled(!value);
    }

    private void submitLogin() {
        if (busy) return;
        String identifier = etIdentifier.getText().toString().trim();
        String password = etLoginPassword.getText().toString();
        if (identifier.length() == 0 || password.length() == 0) {
            showError(getString(R.string.auth_fill_fields));
            return;
        }
        try {
            JSONObject body = new JSONObject();
            body.put("identifier", identifier);
            body.put("password", password);
            runAuth("/auth/login", body, false);
        } catch (Exception e) {
            showError(getString(R.string.auth_fill_fields));
        }
    }

    private void submitRegister() {
        if (busy) return;
        String username = etRegUsername.getText().toString().trim();
        String name = etRegName.getText().toString().trim();
        String email = etRegEmail.getText().toString().trim();
        String password = etRegPassword.getText().toString();
        String confirm = etRegConfirm.getText().toString();
        if (username.length() == 0 || name.length() == 0 || email.length() == 0 || password.length() == 0) {
            showError(getString(R.string.auth_fill_fields));
            return;
        }
        if (password.length() < 6) {
            showError(getString(R.string.auth_short_password));
            return;
        }
        if (!password.equals(confirm)) {
            showError(getString(R.string.auth_pass_mismatch));
            return;
        }
        try {
            JSONObject body = new JSONObject();
            body.put("username", username);
            body.put("name", name);
            body.put("email", email);
            body.put("password", password);
            runAuth("/auth/register", body, false);
        } catch (Exception e) {
            showError(getString(R.string.auth_fill_fields));
        }
    }

    private void runAuth(final String path, final JSONObject body, final boolean demo) {
        hideError();
        setBusy(true);
        final AsyncTask<Void, Void, Object[]> task = new AsyncTask<Void, Void, Object[]>() {
            protected Object[] doInBackground(Void... params) {
                try {
                    JSONObject res = demo ? Api.postPublic(AuthActivity.this, path, body) : Api.postPublic(AuthActivity.this, path, body);
                    return new Object[]{res, null};
                } catch (Api.ApiException e) {
                    return new Object[]{null, e};
                } catch (Exception e) {
                    return new Object[]{null, new Api.ApiException(0, "network", e.getMessage())};
                }
            }

            protected void onPostExecute(Object[] result) {
                if (isFinishing()) return;
                setBusy(false);
                if (result[0] != null) {
                    AppData.apply((JSONObject) result[0], AuthActivity.this);
                    ImageLoader.clear();
                    goMain();
                } else if (result[1] != null) {
                    showError(authMessage((Api.ApiException) result[1]));
                }
            }
        };
        task.execute();
    }

    private String authMessage(Api.ApiException e) {
        if (e.status == 0) return getString(R.string.server_offline);
        if (e.status == 401) return tr("Wrong username or password.", "Nume de utilizator sau parola greșită.");
        String msg = e.getMessage() == null ? "" : e.getMessage();
        String low = msg.toLowerCase();
        if (e.status == 409 || low.contains("already") || low.contains("taken")) {
            return tr("That username or email is already in use. Try another one.", "Acest nume de utilizator sau email este deja folosit. Încearcă altul.");
        }
        if (low.length() > 0 && e.status < 500) return msg;
        return tr("The server could not complete the request. Try again.", "Serverul nu a putut finaliza cererea. Încearcă din nou.");
    }

    @Override
    public void onBackPressed() {
        goMain();
    }
}
