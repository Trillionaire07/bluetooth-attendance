package com.attendance.bluetooth.utils;

public class Constants {
    // Supabase Configuration
    public static final String SUPABASE_URL = "https://vxovwioxaqgwhtjqwzcb.supabase.co";
    public static final String SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ4b3Z3aW94YXFnd2h0anF3emNiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIzNzE2NDAsImV4cCI6MjA4Nzk0NzY0MH0.p8poXBhCSsdiyXEVFotda-3AHxyptzuwTorXdijYhmE";

    // Bluetooth
    public static final int RSSI_THRESHOLD = -100; // dBm (very permissive for testing)
    public static final long BLE_SCAN_TIMEOUT_MS = 10000; // 10 seconds

    // SharedPreferences
    public static final String PREF_NAME = "BluetoothAttendance";
    public static final String KEY_ACCESS_TOKEN = "access_token";
    public static final String KEY_USER_ID = "user_id";
    public static final String KEY_USER_EMAIL = "user_email";
    public static final String KEY_USER_NAME = "user_name";
    public static final String KEY_BT_DEVICE_ID = "bluetooth_device_id";

    // Request Codes
    public static final int REQUEST_BLE_PERMISSIONS = 1001;
    public static final int REQUEST_ENABLE_BT = 1002;
}
