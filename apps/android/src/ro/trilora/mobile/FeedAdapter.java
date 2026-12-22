package ro.trilora.mobile;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.ImageView;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;

/** White card feed row with avatar, author, caption, cover image and counts. */
public class FeedAdapter extends BaseAdapter {
    private final Context context;
    private final LayoutInflater inflater;
    private List<JSONObject> items = new ArrayList<JSONObject>();

    public FeedAdapter(Context context) {
        this.context = context;
        this.inflater = LayoutInflater.from(context);
    }

    public void setItems(List<JSONObject> list) {
        items = list == null ? new ArrayList<JSONObject>() : list;
        notifyDataSetChanged();
    }

    public int getCount() {
        return items.size();
    }

    public JSONObject getItem(int position) {
        return items.get(position);
    }

    public long getItemId(int position) {
        return position;
    }

    public View getView(int position, View convertView, ViewGroup parent) {
        Holder h;
        if (convertView == null) {
            convertView = inflater.inflate(R.layout.item_feed, parent, false);
            h = new Holder();
            h.avatar = (TextView) convertView.findViewById(R.id.feed_avatar);
            h.author = (TextView) convertView.findViewById(R.id.feed_author);
            h.caption = (TextView) convertView.findViewById(R.id.feed_caption);
            h.type = (TextView) convertView.findViewById(R.id.feed_type);
            h.image = (ImageView) convertView.findViewById(R.id.feed_image);
            h.comments = (TextView) convertView.findViewById(R.id.feed_comments);
            h.views = (TextView) convertView.findViewById(R.id.feed_views);
            convertView.setTag(h);
        } else {
            h = (Holder) convertView.getTag();
        }
        JSONObject m = items.get(position);
        JSONObject owner = AppData.findUser(Ui.s(m, "userId"));
        String name = owner == null ? "TRILORA" : Ui.s(owner, "name");
        String color = owner == null ? "#54758a" : Ui.s(owner, "color");
        Ui.avatar(h.avatar, name, color);
        h.author.setText(name);
        h.caption.setText(Ui.L(m.optJSONObject("title"), context));
        h.type.setText(Ui.typeLabelUpper(context, Ui.s(m, "type")));
        String thumb = Ui.s(m, "thumb");
        if (thumb.length() == 0) thumb = "/images/mixer.jpg";
        ImageLoader.load(h.image, Api.resolve(context, thumb));

        int n = AppData.commentsFor(Ui.s(m, "id")).size();
        boolean ro = "ro".equals(Prefs.lang(context));
        if (ro) {
            h.comments.setText(n == 1 ? "1 comentariu" : n + " comentarii");
        } else {
            h.comments.setText(n == 1 ? "1 comment" : n + " comments");
        }
        int views = m.optInt("views", 0);
        String viewLabel;
        if (ro) viewLabel = views == 1 ? "vizualizare" : "vizualizări";
        else viewLabel = views == 1 ? "view" : "views";
        h.views.setText(Ui.number(views, context) + " " + viewLabel);
        return convertView;
    }

    private static class Holder {
        TextView avatar;
        TextView author;
        TextView caption;
        TextView type;
        ImageView image;
        TextView comments;
        TextView views;
    }
}
