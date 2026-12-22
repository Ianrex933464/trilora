package ro.trilora.mobile;

import android.graphics.Color;
import android.os.AsyncTask;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.LayoutInflater;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import java.net.URLEncoder;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Dark media detail page: player stage with timeline, title, likes, views, uploader with follow,
 * tags, comments and a similar clips list. Uses the TRILORA API for every action.
 */
public class MediaDetailActivity extends BaseActivity {
    private ScrollView scroll;
    private ImageView mediaImage;
    private TextView bigPlay;
    private View timelineRow;
    private TextView tvCurrent;
    private TextView tvTotal;
    private TextView tvTitle;
    private TextView btnLike;
    private TextView tvViews;
    private TextView tvDurationMeta;
    private TextView tvUploaderAvatar;
    private TextView tvUploaderName;
    private TextView tvUploaderMeta;
    private TextView btnFollow;
    private TextView tvDesc;
    private TextView tvTags;
    private TextView tvDetailType;
    private TextView tvCommentGate;
    private EditText etComment;
    private Button btnPost;
    private View commentForm;
    private LinearLayout commentsContainer;
    private LinearLayout similarContainer;
    private SeekBar seekTimeline;

    private String mediaId;
    private JSONObject media;
    private int positionSec = 0;
    private boolean playing = false;
    private boolean actionRunning = false;
    private final Handler handler = new Handler(Looper.getMainLooper());

    private final Runnable ticker = new Runnable() {
        public void run() {
            if (!playing || media == null) return;
            int d = media.optInt("duration", 0);
            positionSec += 1;
            if (positionSec >= d) {
                positionSec = d;
                playing = false;
                bigPlay.setText("▶");
            }
            updateTimeline();
            if (playing) handler.postDelayed(this, 1000);
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_media);

        scroll = (ScrollView) findViewById(R.id.media_scroll);
        mediaImage = (ImageView) findViewById(R.id.media_image);
        bigPlay = (TextView) findViewById(R.id.big_play);
        timelineRow = findViewById(R.id.timeline_row);
        tvCurrent = (TextView) findViewById(R.id.tv_current);
        tvTotal = (TextView) findViewById(R.id.tv_total);
        tvTitle = (TextView) findViewById(R.id.tv_title);
        btnLike = (TextView) findViewById(R.id.btn_like);
        tvViews = (TextView) findViewById(R.id.tv_views);
        tvDurationMeta = (TextView) findViewById(R.id.tv_duration_meta);
        tvUploaderAvatar = (TextView) findViewById(R.id.tv_uploader_avatar);
        tvUploaderName = (TextView) findViewById(R.id.tv_uploader_name);
        tvUploaderMeta = (TextView) findViewById(R.id.tv_uploader_meta);
        btnFollow = (TextView) findViewById(R.id.btn_follow);
        tvDesc = (TextView) findViewById(R.id.tv_desc);
        tvTags = (TextView) findViewById(R.id.tv_tags);
        tvDetailType = (TextView) findViewById(R.id.tv_detail_type);
        tvCommentGate = (TextView) findViewById(R.id.tv_comment_gate);
        etComment = (EditText) findViewById(R.id.et_comment);
        btnPost = (Button) findViewById(R.id.btn_post);
        commentForm = findViewById(R.id.comment_form);
        commentsContainer = (LinearLayout) findViewById(R.id.comments_container);
        similarContainer = (LinearLayout) findViewById(R.id.similar_container);
        seekTimeline = (SeekBar) findViewById(R.id.seek_timeline);

        mediaId = getIntent().getStringExtra("mediaId");
        findViewById(R.id.btn_back).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                finish();
            }
        });
        bigPlay.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                togglePlay();
            }
        });
        seekTimeline.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            public void onProgressChanged(SeekBar seekBar, int progress, boolean fromUser) {
                if (fromUser && media != null) {
                    int d = media.optInt("duration", 0);
                    if (d > 0) {
                        positionSec = (int) (((long) progress * d) / 100);
                        updateTimeline();
                    }
                }
            }

            public void onStartTrackingTouch(SeekBar seekBar) {
            }

            public void onStopTrackingTouch(SeekBar seekBar) {
            }
        });
        btnLike.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                toggleLike();
            }
        });
        btnFollow.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                toggleFollow();
            }
        });
        btnPost.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                postComment();
            }
        });
        tvCommentGate.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                goAuth();
            }
        });

        media = AppData.findMedia(mediaId);
        if (media != null) {
            bind();
            refreshInBackground();
        } else {
            refreshInBackground();
        }
    }

    private void refreshInBackground() {
        new AsyncTask<Void, Void, JSONObject>() {
            protected JSONObject doInBackground(Void... params) {
                try {
                    return Api.get(MediaDetailActivity.this, "/bootstrap");
                } catch (Exception e) {
                    return null;
                }
            }

            protected void onPostExecute(JSONObject res) {
                if (isFinishing()) return;
                if (res != null) {
                    AppData.apply(res, MediaDetailActivity.this);
                    JSONObject found = AppData.findMedia(mediaId);
                    if (found != null) {
                        media = found;
                        bind();
                        return;
                    }
                }
                if (media == null) {
                    toast(R.string.detail_not_found);
                    finish();
                }
            }
        }.execute();
    }

    private void updateTimeline() {
        if (media == null) return;
        int d = media.optInt("duration", 0);
        if (d < 0) d = 0;
        tvCurrent.setText(Ui.clock(positionSec));
        tvTotal.setText(Ui.clock(d));
        int progress = d > 0 ? (int) (((long) positionSec * 100) / d) : 0;
        if (progress < 0) progress = 0;
        if (progress > 100) progress = 100;
        seekTimeline.setProgress(progress);
        bigPlay.setText(playing ? "II" : "▶");
    }

    private void togglePlay() {
        if (media == null) return;
        int d = media.optInt("duration", 0);
        if (d <= 0) return;
        if (playing) {
            playing = false;
            handler.removeCallbacks(ticker);
            updateTimeline();
        } else {
            if (positionSec >= d) positionSec = 0;
            playing = true;
            updateTimeline();
            handler.postDelayed(ticker, 1000);
        }
    }

    private void bind() {
        if (media == null) return;
        final JSONObject m = media;
        String type = Ui.s(m, "type");
        boolean isImage = "image".equals(type);
        int duration = m.optInt("duration", 0);
        String thumb = Ui.s(m, "thumb");
        if (thumb.length() == 0) thumb = "/images/mixer.jpg";
        ImageLoader.load(mediaImage, Api.resolve(this, thumb));
        tvDetailType.setText(Ui.typeLabelUpper(this, type));
        tvTitle.setText(Ui.L(m.optJSONObject("title"), this));
        tvDesc.setText(Ui.L(m.optJSONObject("description"), this));

        StringBuffer tags = new StringBuffer();
        JSONArray tagArr = Ui.arr(m, "tags");
        for (int i = 0; i < tagArr.length(); i++) {
            String tag = tagArr.optString(i, "");
            if (tag.length() > 0) {
                if (tags.length() > 0) tags.append("   ");
                tags.append("#").append(tag);
            }
        }
        tvTags.setText(tags.toString());

        if (isImage) {
            bigPlay.setVisibility(View.GONE);
            timelineRow.setVisibility(View.GONE);
            tvDurationMeta.setVisibility(View.GONE);
        } else {
            bigPlay.setVisibility(View.VISIBLE);
            timelineRow.setVisibility(View.VISIBLE);
            tvDurationMeta.setVisibility(View.VISIBLE);
            tvDurationMeta.setText(Ui.clock(duration));
            updateTimeline();
        }

        int views = m.optInt("views", 0);
        tvViews.setText(Ui.number(views, this) + " " + getString(R.string.detail_views));

        int likeCount = Ui.arr(m, "likes").length();
        boolean liked = AppData.isLiked(m, AppData.currentUserId);
        btnLike.setText("♥ " + getString(liked ? R.string.detail_liked : R.string.detail_like) + "  " + likeCount);
        btnLike.setTextColor(liked ? Color.parseColor("#ff5aa8") : Color.parseColor("#ff9dcc"));

        JSONObject owner = AppData.findUser(Ui.s(m, "userId"));
        String ownerName = owner == null ? "TRILORA" : Ui.s(owner, "name");
        Ui.avatar(tvUploaderAvatar, ownerName, owner == null ? "#54758a" : Ui.s(owner, "color"));
        tvUploaderName.setText(ownerName);
        if (owner != null) {
            String meta = Ui.s(owner, "location");
            if (owner.optBoolean("vip", false)) meta = (meta.length() > 0 ? meta + " · " : "") + "VIP";
            tvUploaderMeta.setText(meta.length() > 0 ? meta : "@" + Ui.s(owner, "username"));
            boolean own = AppData.currentUser != null && AppData.currentUserId.equals(Ui.s(owner, "id"));
            btnFollow.setVisibility(own ? View.GONE : View.VISIBLE);
            boolean following = AppData.currentUser != null && AppData.isFollowing(AppData.currentUser, Ui.s(owner, "id"));
            btnFollow.setText(getString(following ? R.string.profile_following : R.string.profile_follow));
        } else {
            tvUploaderMeta.setText("");
            btnFollow.setVisibility(View.GONE);
        }

        boolean logged = AppData.currentUser != null;
        commentForm.setVisibility(logged ? View.VISIBLE : View.GONE);
        tvCommentGate.setVisibility(logged ? View.GONE : View.VISIBLE);

        renderComments();
        renderSimilar();
    }

    private void renderComments() {
        commentsContainer.removeAllViews();
        List<JSONObject> list = AppData.commentsFor(mediaId);
        if (list.isEmpty()) {
            TextView empty = new TextView(this);
            empty.setText(R.string.detail_no_comments);
            empty.setTextColor(Color.parseColor("#9a9a9a"));
            empty.setTextSize(12);
            empty.setPadding(0, Ui.dp(this, 4), 0, Ui.dp(this, 4));
            commentsContainer.addView(empty);
            return;
        }
        for (int i = 0; i < list.size(); i++) {
            JSONObject cm = list.get(i);
            JSONObject author = AppData.findUser(Ui.s(cm, "userId"));
            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            box.setPadding(0, Ui.dp(this, 4), 0, Ui.dp(this, 4));
            TextView who = new TextView(this);
            who.setText(author == null ? "TRILORA" : Ui.s(author, "name"));
            who.setTextColor(Color.parseColor("#ff7fbd"));
            who.setTextSize(11);
            who.setTypeface(who.getTypeface(), android.graphics.Typeface.BOLD);
            TextView what = new TextView(this);
            Object textObj = cm.opt("text");
            what.setText(textObj instanceof JSONObject ? Ui.L((JSONObject) textObj, this) : String.valueOf(textObj == null ? "" : textObj));
            what.setTextColor(Color.parseColor("#dddddd"));
            what.setTextSize(12);
            what.setLineSpacing(2f, 1f);
            box.addView(who);
            box.addView(what);
            commentsContainer.addView(box);
        }
    }

    private void renderSimilar() {
        similarContainer.removeAllViews();
        LayoutInflater inflater = LayoutInflater.from(this);
        List<JSONObject> list = AppData.similarMedia(media, 6);
        boolean ro = "ro".equals(Prefs.lang(this));
        for (int i = 0; i < list.size(); i++) {
            final JSONObject m = list.get(i);
            View row = inflater.inflate(R.layout.item_similar, similarContainer, false);
            ImageView thumb = (ImageView) row.findViewById(R.id.similar_thumb);
            TextView dur = (TextView) row.findViewById(R.id.similar_duration);
            TextView title = (TextView) row.findViewById(R.id.similar_title);
            TextView meta = (TextView) row.findViewById(R.id.similar_meta);
            String t = Ui.s(m, "thumb");
            if (t.length() == 0) t = "/images/mixer.jpg";
            ImageLoader.load(thumb, Api.resolve(this, t));
            title.setText(Ui.L(m.optJSONObject("title"), this));
            int d = m.optInt("duration", 0);
            if (d > 0) {
                dur.setText(Ui.clock(d));
                dur.setVisibility(View.VISIBLE);
            } else {
                dur.setVisibility(View.GONE);
            }
            JSONObject owner = AppData.findUser(Ui.s(m, "userId"));
            int views = m.optInt("views", 0);
            String viewsPart = Ui.number(views, this) + (ro ? " vizualizări" : " views");
            meta.setText((owner == null ? "TRILORA" : Ui.s(owner, "name")) + " · " + viewsPart);
            row.setOnClickListener(new View.OnClickListener() {
                public void onClick(View v) {
                    switchMedia(Ui.s(m, "id"));
                }
            });
            similarContainer.addView(row);
        }
    }

    private void switchMedia(String id) {
        JSONObject found = AppData.findMedia(id);
        if (found == null) return;
        playing = false;
        handler.removeCallbacks(ticker);
        positionSec = 0;
        mediaId = id;
        media = found;
        bind();
        scroll.scrollTo(0, 0);
    }

    private void toggleLike() {
        if (media == null || actionRunning) return;
        if (AppData.currentUser == null) {
            toast(R.string.detail_login_required);
            goAuth();
            return;
        }
        actionRunning = true;
        final String id = mediaId;
        new AsyncTask<Void, Void, Object[]>() {
            protected Object[] doInBackground(Void... params) {
                try {
                    return new Object[]{Api.post(MediaDetailActivity.this, "/media/" + id + "/like", new JSONObject()), null};
                } catch (Exception e) {
                    return new Object[]{null, e};
                }
            }

            protected void onPostExecute(Object[] result) {
                actionRunning = false;
                if (isFinishing()) return;
                if (result[0] != null) {
                    AppData.apply((JSONObject) result[0], MediaDetailActivity.this);
                    JSONObject found = AppData.findMedia(id);
                    if (found != null) {
                        media = found;
                        bind();
                    }
                } else {
                    toast(R.string.detail_like_error);
                }
            }
        }.execute();
    }

    private void toggleFollow() {
        if (media == null || actionRunning) return;
        if (AppData.currentUser == null) {
            toast(R.string.detail_login_required);
            goAuth();
            return;
        }
        JSONObject owner = AppData.findUser(Ui.s(media, "userId"));
        if (owner == null) return;
        final String username = Ui.s(owner, "username");
        if (username.length() == 0) return;
        actionRunning = true;
        new AsyncTask<Void, Void, Object[]>() {
            protected Object[] doInBackground(Void... params) {
                try {
                    String encoded = URLEncoder.encode(username, "UTF-8");
                    return new Object[]{Api.post(MediaDetailActivity.this, "/users/" + encoded + "/follow", new JSONObject()), null};
                } catch (Exception e) {
                    return new Object[]{null, e};
                }
            }

            protected void onPostExecute(Object[] result) {
                actionRunning = false;
                if (isFinishing()) return;
                if (result[0] != null) {
                    JSONObject res = (JSONObject) result[0];
                    AppData.apply(res, MediaDetailActivity.this);
                    JSONObject found = AppData.findMedia(mediaId);
                    if (found != null) media = found;
                    bind();
                    JSONObject resultObj = res.optJSONObject("result");
                    if (resultObj != null) {
                        toast(getString(resultObj.optBoolean("following", false) ? R.string.profile_following : R.string.profile_follow));
                    }
                } else {
                    toast(R.string.profile_follow_error);
                }
            }
        }.execute();
    }

    private void postComment() {
        if (media == null || actionRunning) return;
        if (AppData.currentUser == null) {
            toast(R.string.detail_login_required);
            goAuth();
            return;
        }
        final String text = etComment.getText().toString().trim();
        if (text.length() == 0) {
            toast(R.string.detail_comment_empty);
            return;
        }
        actionRunning = true;
        btnPost.setEnabled(false);
        final String id = mediaId;
        new AsyncTask<Void, Void, Object[]>() {
            protected Object[] doInBackground(Void... params) {
                try {
                    JSONObject body = new JSONObject();
                    body.put("text", text);
                    return new Object[]{Api.post(MediaDetailActivity.this, "/media/" + id + "/comments", body), null};
                } catch (Exception e) {
                    return new Object[]{null, e};
                }
            }

            protected void onPostExecute(Object[] result) {
                actionRunning = false;
                if (isFinishing()) return;
                btnPost.setEnabled(true);
                if (result[0] != null) {
                    AppData.apply((JSONObject) result[0], MediaDetailActivity.this);
                    JSONObject found = AppData.findMedia(id);
                    if (found != null) {
                        media = found;
                        etComment.setText("");
                        bind();
                        toast(R.string.detail_comment_added);
                    }
                } else {
                    toast(R.string.detail_error);
                }
            }
        }.execute();
    }

    @Override
    protected void onPause() {
        if (playing) {
            playing = false;
            handler.removeCallbacks(ticker);
            if (bigPlay != null) bigPlay.setText("▶");
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
