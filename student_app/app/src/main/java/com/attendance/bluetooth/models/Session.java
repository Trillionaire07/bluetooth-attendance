package com.attendance.bluetooth.models;

import com.google.gson.annotations.SerializedName;

public class Session {
    @SerializedName("id")
    private String id;

    @SerializedName("faculty_id")
    private String facultyId;

    @SerializedName("room_name")
    private String roomName;

    @SerializedName("is_active")
    private boolean isActive;

    @SerializedName("session_pin")
    private String sessionPin;

    @SerializedName("created_at")
    private String createdAt;

    public String getId() { return id; }
    public String getFacultyId() { return facultyId; }
    public String getRoomName() { return roomName; }
    public boolean isActive() { return isActive; }
    public String getSessionPin() { return sessionPin; }
    public String getCreatedAt() { return createdAt; }
}
