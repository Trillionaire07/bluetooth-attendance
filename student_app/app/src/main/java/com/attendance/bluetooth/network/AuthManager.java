package com.attendance.bluetooth.network;

import com.attendance.bluetooth.models.AuthResponse;
import com.attendance.bluetooth.models.LoginRequest;
import com.attendance.bluetooth.models.User;
import com.attendance.bluetooth.utils.Constants;
import com.attendance.bluetooth.utils.SharedPrefsManager;

import java.io.IOException;
import java.util.List;

import okhttp3.Interceptor;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.logging.HttpLoggingInterceptor;
import retrofit2.Response;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class AuthManager {
    private final SupabaseApi api;
    private final SharedPrefsManager prefs;

    public AuthManager(SharedPrefsManager prefs) {
        this.prefs = prefs;

        HttpLoggingInterceptor logging = new HttpLoggingInterceptor();
        logging.setLevel(HttpLoggingInterceptor.Level.BODY);

        OkHttpClient client = new OkHttpClient.Builder()
            .addInterceptor(new Interceptor() {
                @Override
                public okhttp3.Response intercept(Chain chain) throws IOException {
                    Request original = chain.request();
                    Request.Builder builder = original.newBuilder()
                        .header("apikey", Constants.SUPABASE_ANON_KEY)
                        .header("Content-Type", "application/json");

                    String token = prefs.getToken();
                    if (token != null) {
                        builder.header("Authorization", "Bearer " + token);
                    }

                    return chain.proceed(builder.build());
                }
            })
            .addInterceptor(logging)
            .build();

        Retrofit retrofit = new Retrofit.Builder()
            .baseUrl(Constants.SUPABASE_URL + "/")
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build();

        api = retrofit.create(SupabaseApi.class);
    }

    public SupabaseApi getApi() {
        return api;
    }

    /**
     * Login and fetch user profile. Returns error message or null on success.
     * Must be called from background thread.
     */
    public String login(String email, String password) {
        try {
            // 1. Authenticate
            Response<AuthResponse> authRes = api.login(new LoginRequest(email, password)).execute();

            if (!authRes.isSuccessful() || authRes.body() == null) {
                return "Invalid email or password.";
            }

            AuthResponse auth = authRes.body();
            prefs.saveToken(auth.getAccessToken());

            // 2. Fetch profile
            String userId = auth.getUser().getId();
            Response<List<User>> profileRes = api.getUser(
                "eq." + userId, "*"
            ).execute();

            if (!profileRes.isSuccessful() || profileRes.body() == null || profileRes.body().isEmpty()) {
                return "User profile not found.";
            }

            User user = profileRes.body().get(0);

            // 3. Validate role
            if (!"student".equals(user.getRole())) {
                prefs.clear();
                return "Only students can use this app.";
            }

            // 4. Save user info
            prefs.saveUserInfo(user.getId(), user.getEmail(), user.getFullName());
            if (user.getBluetoothDeviceId() != null) {
                prefs.saveBluetoothDeviceId(user.getBluetoothDeviceId());
            }

            return null; // success

        } catch (Exception e) {
            return "Network error: " + e.getMessage();
        }
    }

    public void logout() {
        prefs.clear();
    }
}
