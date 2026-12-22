package ro.trilora.mobile;

import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.os.AsyncTask;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AdapterView;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.GridView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Home screen: classic green bar, Feed / Friends / Account tabs, category filter bar,
 * upload button and friends grid, all fed by the TRILORA API bootstrap payload.
 */
public class MainActivity extends BaseActivity {
    private ListView listFeed;
    private ListView listProfile;
    private GridView gridFriends;
    private LinearLayout profileContainer;
    private View profileCover;
    private TextView profileAvatar;
    private TextView profileName;
    private TextView profileUploadsCount;
    private TextView profileFollowersCount;
    private TextView profileUploadsHint;
    private TextView gateText;
    private TextView fab;
    private ProgressBar progress;
    private TextView tabFeed;
    private TextView tabFriends;
    private TextView tabAccount;
    private View underlineFeed;
    private View underlineFriends;
    private View underlineAccount;
    private TextView filterAll;
    private TextView filterVideo;
    private TextView filterMusic;
    private TextView filterImage;
    private FeedAdapter feedAdapter;
    private FeedAdapter profileAdapter;
    private FriendAdapter friendAdapter;

    private String currentTab = "feed";
    private String currentFilter = "all";
    private String searchQuery = "";
    private String profileUserId = null;
    private String gateAction = "";
    private boolean loading = false;
    private boolean offline = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        listFeed = (ListView) findViewById(R.id.list_feed);
        listProfile = (ListView) findViewById(R.id.list_profile);
        gridFriends = (GridView) findViewById(R.id.grid_friends);
        profileContainer = (LinearLayout) findViewById(R.id.profile_container);
        profileCover = findViewById(R.id.profile_cover);
        profileAvatar = (TextView) findViewById(R.id.profile_avatar);
        profileName = (TextView) findViewById(R.id.profile_name);
        profileUploadsCount = (TextView) findViewById(R.id.profile_uploads_count);
        profileFollowersCount = (TextView) findViewById(R.id.profile_followers_count);
        profileUploadsHint = (TextView) findViewById(R.id.profile_uploads_hint);
        gateText = (TextView) findViewById(R.id.gate_text);
        fab = (TextView) findViewById(R.id.fab);
        progress = (ProgressBar) findViewById(R.id.progress);
        tabFeed = (TextView) findViewById(R.id.tv_tab_feed);
        tabFriends = (TextView) findViewById(R.id.tv_tab_friends);
        tabAccount = (TextView) findViewById(R.id.tv_tab_account);
        underlineFeed = findViewById(R.id.underline_feed);
        underlineFriends = findViewById(R.id.underline_friends);
        underlineAccount = findViewById(R.id.underline_account);
        filterAll = (TextView) findViewById(R.id.filter_all);
        filterVideo = (TextView) findViewById(R.id.filter_video);
        filterMusic = (TextView) findViewById(R.id.filter_music);
        filterImage = (TextView) findViewById(R.id.filter_image);

        feedAdapter = new FeedAdapter(this);
        profileAdapter = new FeedAdapter(this);
        friendAdapter = new FriendAdapter(this);
        listFeed.setAdapter(feedAdapter);
        listProfile.setAdapter(profileAdapter);
        gridFriends.setAdapter(friendAdapter);

        listFeed.setOnItemClickListener(new AdapterView.OnItemClickListener() {
            public void onItemClick(AdapterView<?> parent, View view, int position, long id) {
                openMedia(feedAdapter.getItem(position));
            }
        });
        listProfile.setOnItemClickListener(new AdapterView.OnItemClickListener() {
            public void onItemClick(AdapterView<?> parent, View view, int position, long id) {
                openMedia(profileAdapter.getItem(position));
            }
        });
        gridFriends.setOnItemClickListener(new AdapterView.OnItemClickListener() {
            public void onItemClick(AdapterView<?> parent, View view, int position, long id) {
                profileUserId = Ui.s(friendAdapter.getItem(position), "id");
                currentTab = "profile";
                render();
            }
        });

        findViewById(R.id.tab_feed_box).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                currentTab = "feed";
                render();
            }
        });
        findViewById(R.id.tab_friends_box).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                currentTab = "friends";
                render();
            }
        });
        findViewById(R.id.tab_account_box).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (AppData.currentUser == null) {
                    goAuth();
                    return;
                }
                currentTab = "profile";
                profileUserId = null;
                render();
            }
        });
        findViewById(R.id.btn_search).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                showSearchDialog();
            }
        });
        findViewById(R.id.btn_menu).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                showMenu();
            }
        });
        fab.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                goUpload();
            }
        });
        gateText.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if ("auth".equals(gateAction)) goAuth();
                else if ("server".equals(gateAction)) showServerDialog();
            }
        });
        filterAll.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                pickFilter("all");
            }
        });
        filterVideo.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                pickFilter("video");
            }
        });
        filterMusic.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                pickFilter("music");
            }
        });
        filterImage.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                pickFilter("image");
            }
        });

        updateTabs();
        updateFilters();
    }

    @Override
    protected void onResume() {
        super.onResume();
        loadData(false);
    }

    private void openMedia(JSONObject m) {
        if (m == null) return;
        Intent i = new Intent(this, MediaDetailActivity.class);
        i.putExtra("mediaId", Ui.s(m, "id"));
        startActivity(i);
    }

    private void pickFilter(String type) {
        currentFilter = type;
        if (!"feed".equals(currentTab)) currentTab = "feed";
        render();
    }

    private void loadData(final boolean userAsked) {
        if (loading) return;
        loading = true;
        progress.setVisibility(View.VISIBLE);
        final String before = Prefs.token(this);
        new AsyncTask<Void, Void, Object[]>() {
            protected Object[] doInBackground(Void... params) {
                try {
                    JSONObject res = Api.get(MainActivity.this, "/bootstrap");
                    return new Object[]{res, null, Boolean.FALSE};
                } catch (Api.ApiException e) {
                    if (e.status == 401 && before.length() > 0) {
                        Prefs.setToken(MainActivity.this, "");
                        try {
                            JSONObject res = Api.get(MainActivity.this, "/bootstrap");
                            return new Object[]{res, null, Boolean.TRUE};
                        } catch (Api.ApiException e2) {
                            return new Object[]{null, e2, Boolean.FALSE};
                        }
                    }
                    return new Object[]{null, e, Boolean.FALSE};
                }
            }

            protected void onPostExecute(Object[] result) {
                if (isFinishing()) return;
                loading = false;
                progress.setVisibility(View.GONE);
                if (result[0] != null) {
                    offline = false;
                    AppData.apply((JSONObject) result[0], MainActivity.this);
                    render();
                    if (userAsked) toast(tr("TRILORA is up to date.", "TRILORA este actualizat."));
                } else {
                    offline = true;
                    if (AppData.loaded) {
                        render();
                    } else {
                        showGate(getString(R.string.server_offline) + "\n\n" + getString(R.string.gate_offline_hint), "server");
                        fab.setVisibility(View.GONE);
                    }
                    if (userAsked || !AppData.loaded) toast(R.string.server_offline);
                }
            }
        }.execute();
    }

    private void updateTabs() {
        int green = getResources().getColor(R.color.trilora_green_dark);
        int muted = getResources().getColor(R.color.text_muted);
        tabFeed.setTextColor("feed".equals(currentTab) ? green : muted);
        tabFriends.setTextColor("friends".equals(currentTab) ? green : muted);
        tabAccount.setTextColor("profile".equals(currentTab) ? green : muted);
        underlineFeed.setBackgroundColor("feed".equals(currentTab) ? getResources().getColor(R.color.trilora_green) : 0x00000000);
        underlineFriends.setBackgroundColor("friends".equals(currentTab) ? getResources().getColor(R.color.trilora_green) : 0x00000000);
        underlineAccount.setBackgroundColor("profile".equals(currentTab) ? getResources().getColor(R.color.trilora_green) : 0x00000000);
    }

    private void updateFilters() {
        int green = getResources().getColor(R.color.trilora_green_dark);
        int muted = getResources().getColor(R.color.text_mid);
        filterAll.setTextColor("all".equals(currentFilter) ? green : muted);
        filterVideo.setTextColor("video".equals(currentFilter) ? green : muted);
        filterMusic.setTextColor("music".equals(currentFilter) ? green : muted);
        filterImage.setTextColor("image".equals(currentFilter) ? green : muted);
    }

    private void showGate(String message, String action) {
        gateAction = action == null ? "" : action;
        gateText.setText(message);
        gateText.setVisibility(View.VISIBLE);
    }

    private void hideGate() {
        gateAction = "";
        gateText.setVisibility(View.GONE);
    }

    private void render() {
        updateTabs();
        updateFilters();
        listFeed.setVisibility(View.GONE);
        gridFriends.setVisibility(View.GONE);
        profileContainer.setVisibility(View.GONE);
        hideGate();
        fab.setVisibility("feed".equals(currentTab) ? View.VISIBLE : View.GONE);

        if ("feed".equals(currentTab)) {
            listFeed.setVisibility(View.VISIBLE);
            if (!AppData.loaded && offline) {
                listFeed.setVisibility(View.GONE);
                fab.setVisibility(View.GONE);
                showGate(getString(R.string.server_offline) + "\n\n" + getString(R.string.gate_offline_hint), "server");
                return;
            }
            List<JSONObject> items = AppData.filterMedia(currentFilter, searchQuery, null);
            feedAdapter.setItems(items);
            if (items.isEmpty()) {
                listFeed.setVisibility(View.GONE);
                if (searchQuery.length() > 0) showGate(getString(R.string.gate_no_results), "");
                else showGate(getString(R.string.gate_empty_feed), "");
            }
        } else if ("friends".equals(currentTab)) {
            if (AppData.currentUser == null) {
                showGate(getString(R.string.gate_friends), "auth");
                return;
            }
            gridFriends.setVisibility(View.VISIBLE);
            List<JSONObject> friends = new ArrayList<JSONObject>();
            JSONArray following = Ui.arr(AppData.currentUser, "following");
            for (int i = 0; i < following.length(); i++) {
                JSONObject u = AppData.findUser(following.optString(i, ""));
                if (u != null && !Ui.s(u, "id").equals(AppData.currentUserId)) friends.add(u);
            }
            if (friends.isEmpty()) {
                // No followed members yet: show the other members as suggestions.
                JSONArray all = AppData.users();
                for (int i = 0; i < all.length(); i++) {
                    JSONObject u = all.optJSONObject(i);
                    if (u != null && !Ui.s(u, "id").equals(AppData.currentUserId)) friends.add(u);
                }
            }
            friendAdapter.setItems(friends);
            if (friends.isEmpty()) {
                gridFriends.setVisibility(View.GONE);
                showGate(getString(R.string.gate_empty_feed), "");
            }
        } else {
            if (AppData.currentUser == null) {
                showGate(getString(R.string.gate_profile), "auth");
                return;
            }
            String uid = profileUserId;
            if (uid == null || AppData.findUser(uid) == null) uid = AppData.currentUserId;
            showProfile(uid);
        }
    }

    private void showProfile(String uid) {
        JSONObject u = AppData.findUser(uid);
        if (u == null) {
            showGate(getString(R.string.gate_profile), "auth");
            return;
        }
        profileContainer.setVisibility(View.VISIBLE);
        String name = Ui.s(u, "name");
        Ui.avatar(profileAvatar, name, Ui.s(u, "color"));
        profileName.setText(name);
        profileUploadsCount.setText(String.valueOf(AppData.countUploads(uid)));
        profileFollowersCount.setText(String.valueOf(Ui.arr(u, "followers").length()));
        profileUploadsHint.setText("@" + Ui.s(u, "username"));
        GradientDrawable cover = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
            new int[]{0xff2d4d5c, 0xff6b4a35, 0xff7d2c4e});
        profileCover.setBackgroundDrawable(cover);
        profileAdapter.setItems(AppData.filterMedia("all", "", uid));
    }

    private void showSearchDialog() {
        final EditText input = new EditText(this);
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT);
        input.setHint(tr("Title, author or tag", "Titlu, autor sau etichetă"));
        input.setText(searchQuery);
        FrameLayout wrapper = new FrameLayout(this);
        int pad = Ui.dp(this, 16);
        wrapper.setPadding(pad, pad / 2, pad, 0);
        wrapper.addView(input, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        AlertDialog.Builder b = new AlertDialog.Builder(this);
        b.setTitle(tr("Search TRILORA", "Caută pe TRILORA"))
            .setView(wrapper)
            .setPositiveButton(tr("Search", "Caută"), null)
            .setNeutralButton(tr("Clear", "Șterge"), null)
            .setNegativeButton(android.R.string.cancel, null);
        final AlertDialog dialog = b.create();
        dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                searchQuery = input.getText().toString().trim();
                currentTab = "feed";
                dialog.dismiss();
                render();
            }
        });
        dialog.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                searchQuery = "";
                dialog.dismiss();
                render();
            }
        });
    }

    private void showMenu() {
        final boolean logged = AppData.currentUser != null;
        final String[] items = new String[]{
            getString(R.string.menu_home),
            getString(R.string.menu_refresh),
            getString(R.string.menu_search),
            getString(R.string.menu_faq),
            getString(R.string.menu_downloads),
            getString(R.string.menu_rules),
            getString(logged ? R.string.menu_my_account : R.string.menu_account),
            getString(R.string.menu_settings),
            getString(R.string.menu_language),
            getString(R.string.menu_signout)
        };
        new AlertDialog.Builder(this)
            .setTitle(R.string.app_name)
            .setItems(items, new android.content.DialogInterface.OnClickListener() {
                public void onClick(android.content.DialogInterface dialog, int which) {
                    switch (which) {
                        case 0:
                            currentTab = "feed";
                            currentFilter = "all";
                            searchQuery = "";
                            profileUserId = null;
                            render();
                            loadData(false);
                            break;
                        case 1:
                            loadData(true);
                            break;
                        case 2:
                            showSearchDialog();
                            break;
                        case 3:
                            openInfo("faq");
                            break;
                        case 4:
                            openInfo("downloads");
                            break;
                        case 5:
                            openInfo("rules");
                            break;
                        case 6:
                            if (AppData.currentUser == null) goAuth();
                            else openInfo("account");
                            break;
                        case 7:
                            showServerDialog();
                            break;
                        case 8:
                            toggleLanguage();
                            break;
                        case 9:
                            if (AppData.currentUser == null) toast(R.string.menu_not_signed_in);
                            else doLogout();
                            break;
                    }
                }
            })
            .setNegativeButton(R.string.menu_cancel, null)
            .show();
    }

    private void doLogout() {
        final String token = Prefs.token(this);
        AppData.clearSession(this);
        ImageLoader.clear();
        offline = false;
        currentTab = "feed";
        searchQuery = "";
        currentFilter = "all";
        profileUserId = null;
        render();
        toast(tr("You are signed out.", "Ai ieșit din cont."));
        new AsyncTask<Void, Void, Void>() {
            protected Void doInBackground(Void... params) {
                try {
                    if (token.length() > 0) Api.postWithToken(MainActivity.this, token, "/auth/logout", new JSONObject());
                } catch (Exception ignored) {
                }
                return null;
            }

            protected void onPostExecute(Void ignored) {
                loadData(false);
            }
        }.execute();
    }

    @Override
    protected void onServerChanged() {
        AppData.clearAll();
        ImageLoader.clear();
        offline = false;
        searchQuery = "";
        profileUserId = null;
        currentTab = "feed";
        profileContainer.setVisibility(View.GONE);
        listFeed.setVisibility(View.GONE);
        gridFriends.setVisibility(View.GONE);
        hideGate();
        fab.setVisibility(View.VISIBLE);
        loadData(false);
    }

    @Override
    public void onBackPressed() {
        if ("profile".equals(currentTab) && profileUserId != null && !profileUserId.equals(AppData.currentUserId)) {
            profileUserId = null;
            currentTab = "friends";
            render();
            return;
        }
        if (!"feed".equals(currentTab)) {
            currentTab = "feed";
            render();
            return;
        }
        super.onBackPressed();
    }
}
