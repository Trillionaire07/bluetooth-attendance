package com.attendance.bluetooth.adapters;

import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.recyclerview.widget.RecyclerView;

import com.attendance.bluetooth.R;
import com.attendance.bluetooth.models.Session;
import com.google.android.material.button.MaterialButton;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;

public class SessionAdapter extends RecyclerView.Adapter<SessionAdapter.ViewHolder> {

    public interface OnCheckInClickListener {
        void onCheckIn(Session session);
    }

    private List<Session> sessions = new ArrayList<>();
    private OnCheckInClickListener listener;

    public SessionAdapter(OnCheckInClickListener listener) {
        this.listener = listener;
    }

    public void setSessions(List<Session> sessions) {
        this.sessions = sessions;
        notifyDataSetChanged();
    }

    @NonNull
    @Override
    public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
        View view = LayoutInflater.from(parent.getContext())
            .inflate(R.layout.item_session, parent, false);
        return new ViewHolder(view);
    }

    @Override
    public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
        Session session = sessions.get(position);
        holder.tvRoomName.setText(session.getRoomName());
        holder.tvCreatedAt.setText(formatTime(session.getCreatedAt()));
        holder.btnCheckIn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (listener != null) {
                    listener.onCheckIn(session);
                }
            }
        });
    }

    @Override
    public int getItemCount() {
        return sessions.size();
    }

    private String formatTime(String isoTime) {
        try {
            SimpleDateFormat isoFormat = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US);
            isoFormat.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date date = isoFormat.parse(isoTime);
            SimpleDateFormat displayFormat = new SimpleDateFormat("hh:mm a", Locale.US);
            return "Started at " + displayFormat.format(date);
        } catch (ParseException e) {
            return "";
        }
    }

    static class ViewHolder extends RecyclerView.ViewHolder {
        TextView tvRoomName, tvCreatedAt;
        MaterialButton btnCheckIn;

        ViewHolder(View itemView) {
            super(itemView);
            tvRoomName = itemView.findViewById(R.id.tvRoomName);
            tvCreatedAt = itemView.findViewById(R.id.tvCreatedAt);
            btnCheckIn = itemView.findViewById(R.id.btnCheckIn);
        }
    }
}
