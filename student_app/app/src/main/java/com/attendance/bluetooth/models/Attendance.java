package com.attendance.bluetooth.models;

import com.google.gson.annotations.SerializedName;

public class Attendance {
    @SerializedName("student_id")
    private String studentId;

    @SerializedName("session_id")
    private String sessionId;

    @SerializedName("status")
    private String status;

    @SerializedName("rssi_strength")
    private Integer rssiStrength;

    public Attendance(String studentId, String sessionId, int rssi) {
        this.studentId = studentId;
        this.sessionId = sessionId;
        this.status = "present";
        this.rssiStrength = rssi;
    }

    public String getStudentId() { return studentId; }
    public String getSessionId() { return sessionId; }
    public String getStatus() { return status; }
    public Integer getRssiStrength() { return rssiStrength; }
}
