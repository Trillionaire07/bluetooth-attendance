package com.attendance.bluetooth.activities;

import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import com.attendance.bluetooth.R;
import com.attendance.bluetooth.adapters.SessionAdapter;
import com.attendance.bluetooth.models.Session;
import com.attendance.bluetooth.network.AuthManager;
import com.attendance.bluetooth.utils.SharedPrefsManager;
import com.google.android.material.button.MaterialButton;

import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class MainActivity extends AppCompatActivity implements SessionAdapter.OnCheckInClickListener {

    private RecyclerView rvSessions;
    private SwipeRefreshLayout swipeRefresh;
    private TextView tvWelcome, tvEmpty;
    private SessionAdapter adapter;
    private SharedPrefsManager prefs;
    private AuthManager authManager;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        prefs = new SharedPrefsManager(this);
        authManager = new AuthManager(prefs);

        tvWelcome = findViewById(R.id.tvWelcome);
        tvEmpty = findViewById(R.id.tvEmpty);
        rvSessions = findViewById(R.id.rvSessions);
        swipeRefresh = findViewById(R.id.swipeRefresh);
        MaterialButton btnLogout = findViewById(R.id.btnLogout);

        tvWelcome.setText("Welcome, " + prefs.getUserName());

        // Setup RecyclerView
        adapter = new SessionAdapter(this);
        rvSessions.setLayoutManager(new LinearLayoutManager(this));
        rvSessions.setAdapter(adapter);

        // Pull to refresh
        swipeRefresh.setOnRefreshListener(new SwipeRefreshLayout.OnRefreshListener() {
            @Override
            public void onRefresh() {
                loadSessions();
            }
        });

        // Logout
        btnLogout.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                authManager.logout();
                startActivity(new Intent(MainActivity.this, LoginActivity.class));
                finish();
            }
        });

        loadSessions();
    }

    @Override
    protected void onResume() {
        super.onResume();
        loadSessions();
    }

    private void loadSessions() {
        authManager.getApi().getActiveSessions(
            "eq.true", "*", "created_at.desc"
        ).enqueue(new Callback<List<Session>>() {
            @Override
            public void onResponse(Call<List<Session>> call, Response<List<Session>> response) {
                swipeRefresh.setRefreshing(false);
                if (response.isSuccessful() && response.body() != null) {
                    List<Session> sessions = response.body();
                    adapter.setSessions(sessions);

                    if (sessions.isEmpty()) {
                        rvSessions.setVisibility(View.GONE);
                        tvEmpty.setVisibility(View.VISIBLE);
                    } else {
                        rvSessions.setVisibility(View.VISIBLE);
                        tvEmpty.setVisibility(View.GONE);
                    }
                }
            }

            @Override
            public void onFailure(Call<List<Session>> call, Throwable t) {
                swipeRefresh.setRefreshing(false);
            }
        });
    }

    @Override
    public void onCheckIn(Session session) {
        Intent intent = new Intent(this, CheckInActivity.class);
        intent.putExtra("session_id", session.getId());
        intent.putExtra("session_pin", session.getSessionPin());
        intent.putExtra("room_name", session.getRoomName());
        startActivity(intent);
    }
}
