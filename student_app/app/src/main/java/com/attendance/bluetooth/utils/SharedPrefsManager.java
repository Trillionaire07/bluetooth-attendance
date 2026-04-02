package com.attendance.bluetooth.utils;

import android.content.Context;
import android.content.SharedPreferences;

public class SharedPrefsManager {
    private final SharedPreferences prefs;

    public SharedPrefsManager(Context context) {
        prefs = context.getSharedPreferences(Constants.PREF_NAME, Context.MODE_PRIVATE);
    }

    // Access Token
    public void saveToken(String token) {
        prefs.edit().putString(Constants.KEY_ACCESS_TOKEN, token).apply();
    }

    public String getToken() {
        return prefs.getString(Constants.KEY_ACCESS_TOKEN, null);
    }

    // User Info
    public void saveUserInfo(String userId, String email, String name) {
        prefs.edit()
            .putString(Constants.KEY_USER_ID, userId)
            .putString(Constants.KEY_USER_EMAIL, email)
            .putString(Constants.KEY_USER_NAME, name)
            .apply();
    }

    public String getUserId() {
        return prefs.getString(Constants.KEY_USER_ID, null);
    }

    public String getUserName() {
        return prefs.getString(Constants.KEY_USER_NAME, "");
    }

    public String getUserEmail() {
        return prefs.getString(Constants.KEY_USER_EMAIL, "");
    }

    // Bluetooth Device ID
    public void saveBluetoothDeviceId(String deviceId) {
        prefs.edit().putString(Constants.KEY_BT_DEVICE_ID, deviceId).apply();
    }

    public String getBluetoothDeviceId() {
        return prefs.getString(Constants.KEY_BT_DEVICE_ID, null);
    }

    // Clear all (logout)
    public void clear() {
        prefs.edit().clear().apply();
    }

    public boolean isLoggedIn() {
        return getToken() != null && getUserId() != null;
    }
}
