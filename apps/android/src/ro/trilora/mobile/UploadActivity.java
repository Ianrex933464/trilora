package ro.trilora.mobile;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.AsyncTask;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.View;
import android.webkit.MimeTypeMap;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.Spinner;
import android.widget.TextView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;

/**
 * Native upload screen inspired by the original chooser (Gallery, Camera, Audio).
 * A Video option is added because TRILORA supports clips. The file is sent as base64 to POST /media.
 */
public class UploadActivity extends BaseActivity {
    private static final int REQ_GALLERY = 101;
    private static final int REQ_CAMERA = 102;
    private static final int REQ_AUDIO = 103;
    private static final int REQ_VIDEO = 104;
    private static final int MAX_BYTES = 6 * 1024 * 1024;

    private static final String[] VIDEO_CATEGORIES = {"funny", "animals", "sports", "travel", "city", "food"};
    private static final String[] MUSIC_CATEGORIES = {"music", "folk", "rock", "pop", "dance"};
    private static final String[] IMAGE_CATEGORIES = {"nature", "autumn", "city", "food", "animals", "travel", "sports", "retro", "culture"};

    private View formBox;
    private ImageView preview;
    private TextView tvSelected;
    private TextView tvUploadError;
    private TextView tvPickHint;
    private EditText etTitle;
    private EditText etDesc;
    private EditText etDuration;
    private Spinner spCategory;
    private Button btnPublish;

    private String uploadType = "image";
    private String[] currentCategories = IMAGE_CATEGORIES;
    private String selectedName = "";
    private String selectedMime = "";
    private String selectedBase64 = "";
    private long selectedSize = 0;
    private boolean busy = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Prefs.token(this).length() == 0) {
            toast(R.string.menu_not_signed_in);
            goAuth();
            finish();
            return;
        }
        setContentView(R.layout.activity_upload);

        formBox = findViewById(R.id.form_box);
        preview = (ImageView) findViewById(R.id.preview);
        tvSelected = (TextView) findViewById(R.id.tv_selected);
        tvUploadError = (TextView) findViewById(R.id.tv_upload_error);
        tvPickHint = (TextView) findViewById(R.id.tv_pick_hint);
        etTitle = (EditText) findViewById(R.id.et_title);
        etDesc = (EditText) findViewById(R.id.et_desc);
        etDuration = (EditText) findViewById(R.id.et_duration);
        spCategory = (Spinner) findViewById(R.id.sp_category);
        btnPublish = (Button) findViewById(R.id.btn_publish);

        findViewById(R.id.btn_back).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                finish();
            }
        });
        findViewById(R.id.pick_gallery).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                pick(REQ_GALLERY, "image/*");
            }
        });
        findViewById(R.id.pick_camera).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                takePhoto();
            }
        });
        findViewById(R.id.pick_audio).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                pick(REQ_AUDIO, "audio/*");
            }
        });
        findViewById(R.id.pick_video).setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                pick(REQ_VIDEO, "video/*");
            }
        });
        btnPublish.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                submit();
            }
        });
    }

    private void pick(int requestCode, String mime) {
        try {
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.setType(mime);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            startActivityForResult(Intent.createChooser(i, tr("Choose a file", "Alege un fișier")), requestCode);
        } catch (ActivityNotFoundException e) {
            toast(R.string.upload_no_picker);
        } catch (Exception e) {
            toast(R.string.upload_no_picker);
        }
    }

    private void takePhoto() {
        try {
            Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            startActivityForResult(i, REQ_CAMERA);
        } catch (ActivityNotFoundException e) {
            toast(R.string.upload_camera_missing);
        } catch (Exception e) {
            toast(R.string.upload_camera_missing);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != Activity.RESULT_OK || data == null) return;
        if (requestCode == REQ_CAMERA) {
            Object extra = data.getExtras() == null ? null : data.getExtras().get("data");
            if (!(extra instanceof Bitmap)) {
                toast(R.string.upload_read_error);
                return;
            }
            Bitmap bmp = (Bitmap) extra;
            try {
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                bmp.compress(Bitmap.CompressFormat.JPEG, 90, bos);
                byte[] bytes = bos.toByteArray();
                handleBytes("camera-" + System.currentTimeMillis() + ".jpg", "image/jpeg", bytes, bmp, 0);
            } catch (Exception e) {
                toast(R.string.upload_read_error);
            }
            return;
        }
        if (requestCode != REQ_GALLERY && requestCode != REQ_AUDIO && requestCode != REQ_VIDEO) return;
        Uri uri = data.getData();
        if (uri == null) {
            toast(R.string.upload_read_error);
            return;
        }
        String mime = null;
        try {
            mime = getContentResolver().getType(uri);
        } catch (Exception ignored) {
        }
        String name = displayName(uri);
        int seconds = 0;
        if (requestCode == REQ_AUDIO || requestCode == REQ_VIDEO) {
            MediaMetadataRetriever mmr = new MediaMetadataRetriever();
            try {
                mmr.setDataSource(this, uri);
                String d = mmr.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION);
                if (d != null) seconds = (int) Math.round(Long.parseLong(d) / 1000.0);
            } catch (Throwable ignored) {
            } finally {
                try {
                    mmr.release();
                } catch (Throwable ignored) {
                }
            }
        }
        byte[] bytes = readBytes(uri);
        if (bytes == null) return;
        handleBytes(name, mime, bytes, null, seconds);
    }

    private String displayName(Uri uri) {
        Cursor c = null;
        try {
            c = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null);
            if (c != null && c.moveToFirst()) {
                String n = c.getString(0);
                if (n != null && n.length() > 0) return n;
            }
        } catch (Exception ignored) {
        } finally {
            if (c != null) {
                try {
                    c.close();
                } catch (Exception ignored) {
                }
            }
        }
        String last = uri.getLastPathSegment();
        return last == null || last.length() == 0 ? getString(R.string.upload_file_unnamed) : last;
    }

    private byte[] readBytes(Uri uri) {
        InputStream in = null;
        try {
            in = getContentResolver().openInputStream(uri);
            if (in == null) {
                toast(R.string.upload_read_error);
                return null;
            }
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            long total = 0;
            while ((n = in.read(buf)) != -1) {
                total += n;
                if (total > MAX_BYTES) {
                    toast(R.string.upload_too_large);
                    return null;
                }
                bos.write(buf, 0, n);
            }
            return bos.toByteArray();
        } catch (Exception e) {
            toast(R.string.upload_read_error);
            return null;
        } finally {
            if (in != null) {
                try {
                    in.close();
                } catch (Exception ignored) {
                }
            }
        }
    }

    private String normalizeMime(String raw, String fileName) {
        String mime = raw == null ? "" : raw.toLowerCase(Locale.US).trim();
        int semi = mime.indexOf(';');
        if (semi > 0) mime = mime.substring(0, semi).trim();
        if (mime.equals("audio/x-m4a") || mime.equals("audio/m4a")) mime = "audio/mp4";
        if (mime.equals("audio/x-wav") || mime.equals("audio/wave")) mime = "audio/wav";
        if (mime.equals("audio/mp3")) mime = "audio/mpeg";
        if (mime.equals("image/jpg") || mime.equals("image/pjpeg")) mime = "image/jpeg";
        if (mime.length() == 0 && fileName != null) {
            int dot = fileName.lastIndexOf('.');
            if (dot >= 0 && dot < fileName.length() - 1) {
                String guessed = MimeTypeMap.getSingleton().getMimeTypeFromExtension(fileName.substring(dot + 1).toLowerCase(Locale.US));
                if (guessed != null) mime = guessed.toLowerCase(Locale.US);
            }
        }
        if (mime.equals("image/jpeg") || mime.equals("image/png") || mime.equals("image/webp") || mime.equals("image/gif")
            || mime.equals("audio/mpeg") || mime.equals("audio/mp4") || mime.equals("audio/ogg") || mime.equals("audio/wav")
            || mime.equals("video/mp4") || mime.equals("video/webm")) {
            return mime;
        }
        return null;
    }

    private void handleBytes(String fileName, String rawMime, byte[] bytes, Bitmap cameraBitmap, int seconds) {
        if (bytes == null || bytes.length == 0) {
            toast(R.string.upload_read_error);
            return;
        }
        if (bytes.length > MAX_BYTES) {
            toast(R.string.upload_too_large);
            return;
        }
        String mime = normalizeMime(rawMime, fileName);
        if (mime == null) {
            toast(R.string.upload_bad_type);
            return;
        }
        uploadType = mime.startsWith("image/") ? "image" : (mime.startsWith("audio/") ? "music" : "video");
        selectedMime = mime;
        selectedName = fileName == null || fileName.length() == 0 ? getString(R.string.upload_file_unnamed) : fileName;
        selectedSize = bytes.length;
        selectedBase64 = Base64.encodeToString(bytes, Base64.NO_WRAP);

        tvUploadError.setVisibility(View.GONE);
        tvSelected.setText(getString(R.string.upload_selected, selectedName, humanSize(selectedSize) + " · " + Ui.typeLabel(this, uploadType)));
        Bitmap thumb = null;
        if ("image".equals(uploadType)) {
            thumb = cameraBitmap != null ? cameraBitmap : decodeSampled(bytes);
        }
        if (thumb != null) {
            preview.setImageBitmap(thumb);
            preview.setVisibility(View.VISIBLE);
        } else {
            preview.setImageDrawable(null);
            preview.setVisibility(View.GONE);
        }
        setupCategories();
        if ("image".equals(uploadType)) {
            etDuration.setVisibility(View.GONE);
            etDuration.setText("0");
        } else {
            etDuration.setVisibility(View.VISIBLE);
            etDuration.setText(seconds > 0 ? String.valueOf(seconds) : "");
        }
        formBox.setVisibility(View.VISIBLE);
        tvPickHint.setVisibility(View.GONE);
    }

    private Bitmap decodeSampled(byte[] data) {
        try {
            BitmapFactory.Options bounds = new BitmapFactory.Options();
            bounds.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(data, 0, data.length, bounds);
            int sample = 1;
            int max = Math.max(bounds.outWidth, bounds.outHeight);
            while (max / sample > 900) sample *= 2;
            BitmapFactory.Options opts = new BitmapFactory.Options();
            opts.inSampleSize = sample;
            opts.inPreferredConfig = Bitmap.Config.RGB_565;
            return BitmapFactory.decodeByteArray(data, 0, data.length, opts);
        } catch (Throwable ignored) {
            return null;
        }
    }

    private String humanSize(long bytes) {
        Locale loc = isRo() ? new Locale("ro") : Locale.US;
        if (bytes >= 1024 * 1024) return String.format(loc, "%.2f MB", bytes / 1048576.0);
        if (bytes >= 1024) return String.format(loc, "%.1f KB", bytes / 1024.0);
        return bytes + " B";
    }

    private void setupCategories() {
        currentCategories = "video".equals(uploadType) ? VIDEO_CATEGORIES : ("music".equals(uploadType) ? MUSIC_CATEGORIES : IMAGE_CATEGORIES);
        List<String> labels = new ArrayList<String>();
        for (int i = 0; i < currentCategories.length; i++) labels.add(categoryLabel(currentCategories[i]));
        ArrayAdapter<String> adapter = new ArrayAdapter<String>(this, android.R.layout.simple_spinner_item, labels);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spCategory.setAdapter(adapter);
    }

    private String categoryLabel(String value) {
        int res;
        if ("funny".equals(value)) res = R.string.cat_funny;
        else if ("animals".equals(value)) res = R.string.cat_animals;
        else if ("sports".equals(value)) res = R.string.cat_sports;
        else if ("travel".equals(value)) res = R.string.cat_travel;
        else if ("city".equals(value)) res = R.string.cat_city;
        else if ("food".equals(value)) res = R.string.cat_food;
        else if ("dance".equals(value)) res = R.string.cat_dance;
        else if ("folk".equals(value)) res = R.string.cat_folk;
        else if ("rock".equals(value)) res = R.string.cat_rock;
        else if ("pop".equals(value)) res = R.string.cat_pop;
        else if ("nature".equals(value)) res = R.string.cat_nature;
        else if ("autumn".equals(value)) res = R.string.cat_autumn;
        else if ("music".equals(value)) res = R.string.cat_music;
        else if ("retro".equals(value)) res = R.string.cat_retro;
        else res = R.string.cat_culture;
        return getString(res);
    }

    private void showError(String message) {
        tvUploadError.setText(message);
        tvUploadError.setVisibility(View.VISIBLE);
    }

    private void submit() {
        if (busy) return;
        if (selectedBase64.length() == 0) {
            toast(R.string.upload_pick);
            return;
        }
        final String title = etTitle.getText().toString().trim();
        final String desc = etDesc.getText().toString().trim();
        if (title.length() == 0 || desc.length() == 0) {
            showError(getString(R.string.upload_required));
            return;
        }
        int duration = 0;
        if (!"image".equals(uploadType)) {
            String durText = etDuration.getText().toString().trim();
            if (durText.length() == 0) {
                showError(getString(R.string.upload_required));
                return;
            }
            try {
                duration = Integer.parseInt(durText);
            } catch (Exception e) {
                duration = 0;
            }
            if (duration <= 0) {
                showError(getString(R.string.upload_invalid_duration));
                return;
            }
            if (duration > 36000) duration = 36000;
        }
        int pos = spCategory.getSelectedItemPosition();
        String category = currentCategories != null && pos >= 0 && pos < currentCategories.length ? currentCategories[pos] : "funny";

        final JSONObject body = new JSONObject();
        try {
            body.put("type", uploadType);
            body.put("title", title);
            body.put("description", desc);
            body.put("category", category);
            body.put("duration", duration);
            body.put("fileName", selectedName);
            body.put("mimeType", selectedMime);
            body.put("fileBase64", selectedBase64);
        } catch (Exception e) {
            showError(getString(R.string.upload_failed));
            return;
        }

        busy = true;
        tvUploadError.setVisibility(View.GONE);
        btnPublish.setEnabled(false);
        btnPublish.setText(R.string.upload_publishing);
        new AsyncTask<Void, Void, Object[]>() {
            protected Object[] doInBackground(Void... params) {
                try {
                    return new Object[]{Api.post(UploadActivity.this, "/media", body), null};
                } catch (Api.ApiException e) {
                    return new Object[]{null, e};
                } catch (Exception e) {
                    return new Object[]{null, new Api.ApiException(0, "network", e.getMessage())};
                }
            }

            protected void onPostExecute(Object[] result) {
                busy = false;
                if (isFinishing()) return;
                btnPublish.setEnabled(true);
                btnPublish.setText(R.string.upload_publish);
                if (result[0] != null) {
                    JSONObject res = (JSONObject) result[0];
                    AppData.apply(res, UploadActivity.this);
                    String createdId = Ui.s(res, "createdId");
                    toast(R.string.upload_success);
                    if (createdId.length() > 0) {
                        Intent i = new Intent(UploadActivity.this, MediaDetailActivity.class);
                        i.putExtra("mediaId", createdId);
                        startActivity(i);
                    }
                    finish();
                } else {
                    Api.ApiException e = (Api.ApiException) result[1];
                    showError(uploadMessage(e));
                }
            }
        }.execute();
    }

    private String uploadMessage(Api.ApiException e) {
        String code = e.code == null ? "" : e.code.toLowerCase(Locale.US);
        String msg = e.getMessage() == null ? "" : e.getMessage();
        String low = msg.toLowerCase(Locale.US);
        if (e.status == 0) return getString(R.string.server_offline);
        if (e.status == 413 || code.contains("too_large") || low.contains("6 mb") || low.contains("too large")) return getString(R.string.upload_too_large);
        if (e.status == 415 || code.contains("upload.type")) return getString(R.string.upload_bad_type);
        if (e.status == 401) return getString(R.string.detail_login_required);
        if (msg.length() > 0 && e.status < 500) return msg;
        return getString(R.string.upload_failed);
    }
}
