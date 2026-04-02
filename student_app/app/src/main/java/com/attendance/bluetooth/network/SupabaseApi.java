package com.attendance.bluetooth.network;

import com.attendance.bluetooth.models.Attendance;
import com.attendance.bluetooth.models.AuthResponse;
import com.attendance.bluetooth.models.LoginRequest;
import com.attendance.bluetooth.models.Session;
import com.attendance.bluetooth.models.User;

import java.util.List;
import java.util.Map;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.PATCH;
import retrofit2.http.POST;
import retrofit2.http.Query;

public interface SupabaseApi {

    // Auth - Login
    @POST("auth/v1/token?grant_type=password")
    Call<AuthResponse> login(@Body LoginRequest body);

    // Fetch user profile by ID
    @GET("rest/v1/users")
    Call<List<User>> getUser(
        @Query("id") String idFilter,  // "eq.uuid"
        @Query("select") String select // "*"
    );

    // Get active sessions
    @GET("rest/v1/sessions")
    Call<List<Session>> getActiveSessions(
        @Query("is_active") String isActive,  // "eq.true"
        @Query("select") String select,       // "*"
        @Query("order") String order          // "created_at.desc"
    );

    // Submit attendance
    @POST("rest/v1/attendance")
    Call<Void> submitAttendance(@Body Attendance body);

    // Update bluetooth device ID on user profile
    @PATCH("rest/v1/users")
    Call<Void> updateBluetoothId(
        @Query("id") String idFilter,  // "eq.uuid"
        @Body Map<String, String> body
    );
}
