package ro.trilora.mobile;

import android.content.Context;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;

/** Three-column friends grid cell: round avatar, display name and username. */
public class FriendAdapter extends BaseAdapter {
    private final Context context;
    private final LayoutInflater inflater;
    private List<JSONObject> items = new ArrayList<JSONObject>();

    public FriendAdapter(Context context) {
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
            convertView = inflater.inflate(R.layout.item_friend, parent, false);
            h = new Holder();
            h.avatar = (TextView) convertView.findViewById(R.id.friend_avatar);
            h.name = (TextView) convertView.findViewById(R.id.friend_name);
            h.username = (TextView) convertView.findViewById(R.id.friend_username);
            convertView.setTag(h);
        } else {
            h = (Holder) convertView.getTag();
        }
        JSONObject u = items.get(position);
        String name = Ui.s(u, "name");
        Ui.avatar(h.avatar, name, Ui.s(u, "color"));
        h.name.setText(name);
        h.username.setText("@" + Ui.s(u, "username"));
        return convertView;
    }

    private static class Holder {
        TextView avatar;
        TextView name;
        TextView username;
    }
}
