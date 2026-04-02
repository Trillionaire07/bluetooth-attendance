package com.attendance.bluetooth.models;

import com.google.gson.annotations.SerializedName;

public class User {
    @SerializedName("id")
    private String id;

    @SerializedName("email")
    private String email;

    @SerializedName("full_name")
    private String fullName;

    @SerializedName("role")
    private String role;

    @SerializedName("bluetooth_device_id")
    private String bluetoothDeviceId;

    @SerializedName("created_at")
    private String createdAt;

    public String getId() { return id; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public String getRole() { return role; }
    public String getBluetoothDeviceId() { return bluetoothDeviceId; }
    public String getCreatedAt() { return createdAt; }
}
