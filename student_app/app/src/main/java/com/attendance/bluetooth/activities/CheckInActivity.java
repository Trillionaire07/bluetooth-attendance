package com.attendance.bluetooth.activities;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.KeyEvent;
import android.view.View;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.attendance.bluetooth.R;
import com.attendance.bluetooth.bluetooth.BluetoothScanner;
import com.attendance.bluetooth.models.Attendance;
import com.attendance.bluetooth.network.AuthManager;
import com.attendance.bluetooth.utils.Constants;
import com.attendance.bluetooth.utils.SharedPrefsManager;
import com.google.android.material.button.MaterialButton;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class CheckInActivity extends AppCompatActivity {

    private String sessionId, sessionPin, roomName;
    private int scannedRssi;
    private String scannedDeviceAddress;

    // Steps
    private LinearLayout stepScan, stepPin, stepSuccess;

    // Step 1
    private MaterialButton btnScan;
    private TextView tvScanStatus, tvScanRoom;
    private ProgressBar scanProgress;
    private ImageView ivBluetooth;

    // Step 2
    private EditText pin1, pin2, pin3, pin4;
    private EditText[] pinBoxes;
    private TextView tvPinError;
    private ProgressBar pinProgress;

    // Step 3
    private TextView tvSuccessRoom, tvSuccessRssi;
    private MaterialButton btnDone;

    private BluetoothScanner bluetoothScanner;
    private SharedPrefsManager prefs;
    private AuthManager authManager;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_checkin);

        sessionId = getIntent().getStringExtra("session_id");
        sessionPin = getIntent().getStringExtra("session_pin");
        roomName = getIntent().getStringExtra("room_name");

        prefs = new SharedPrefsManager(this);
        authManager = new AuthManager(prefs);
        bluetoothScanner = new BluetoothScanner(this);

        initViews();
        setupPinEntry();

        tvScanRoom.setText("Room: " + roomName);
    }

    private void initViews() {
        stepScan = findViewById(R.id.stepScan);
        stepPin = findViewById(R.id.stepPin);
        stepSuccess = findViewById(R.id.stepSuccess);

        // Step 1
        btnScan = findViewById(R.id.btnScan);
        tvScanStatus = findViewById(R.id.tvScanStatus);
        tvScanRoom = findViewById(R.id.tvScanRoom);
        scanProgress = findViewById(R.id.scanProgress);
        ivBluetooth = findViewById(R.id.ivBluetooth);

        // Step 2
        pin1 = findViewById(R.id.pin1);
        pin2 = findViewById(R.id.pin2);
        pin3 = findViewById(R.id.pin3);
        pin4 = findViewById(R.id.pin4);
        pinBoxes = new EditText[]{pin1, pin2, pin3, pin4};
        tvPinError = findViewById(R.id.tvPinError);
        pinProgress = findViewById(R.id.pinProgress);

        // Step 3
        tvSuccessRoom = findViewById(R.id.tvSuccessRoom);
        tvSuccessRssi = findViewById(R.id.tvSuccessRssi);
        btnDone = findViewById(R.id.btnDone);

        btnScan.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                checkPermissionsAndScan();
            }
        });

        btnDone.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                finish();
            }
        });
    }

    // ---- STEP 1: Bluetooth Scan ----

    private void checkPermissionsAndScan() {
        List<String> needed = new ArrayList<>();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            // Android 12+
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_SCAN)
                    != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.BLUETOOTH_SCAN);
            }
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.BLUETOOTH_CONNECT)
                    != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.BLUETOOTH_CONNECT);
            }
        } else {
            // Android 6-11
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
                    != PackageManager.PERMISSION_GRANTED) {
                needed.add(Manifest.permission.ACCESS_FINE_LOCATION);
            }
        }

        if (!needed.isEmpty()) {
            ActivityCompat.requestPermissions(this,
                needed.toArray(new String[0]), Constants.REQUEST_BLE_PERMISSIONS);
        } else {
            startBleScan();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, @NonNull String[] permissions,
                                           @NonNull int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == Constants.REQUEST_BLE_PERMISSIONS) {
            boolean allGranted = true;
            for (int result : grantResults) {
                if (result != PackageManager.PERMISSION_GRANTED) {
                    allGranted = false;
                    break;
                }
            }
            if (allGranted) {
                startBleScan();
            } else {
                tvScanStatus.setText("Bluetooth permission is required.");
                tvScanStatus.setTextColor(getResources().getColor(R.color.danger));
            }
        }
    }

    private void startBleScan() {
        if (!bluetoothScanner.isBluetoothSupported()) {
            tvScanStatus.setText("Bluetooth is not supported on this device.");
            return;
        }
        if (!bluetoothScanner.isBluetoothEnabled()) {
            tvScanStatus.setText("Please enable Bluetooth and try again.");
            return;
        }

        btnScan.setEnabled(false);
        btnScan.setText("Scanning...");
        scanProgress.setVisibility(View.VISIBLE);
        ivBluetooth.setVisibility(View.GONE);
        tvScanStatus.setText("Searching for nearby devices...");
        tvScanStatus.setTextColor(getResources().getColor(R.color.text_muted));

        bluetoothScanner.startScan(new BluetoothScanner.ScanListener() {
            @Override
            public void onDeviceFound(String deviceAddress, String deviceName, int rssi) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        scannedRssi = rssi;
                        scannedDeviceAddress = deviceAddress;

                        // Save device ID to Supabase
                        saveBluetoothDevice(deviceAddress);

                        // Move to PIN entry
                        showStep(2);
                    }
                });
            }

            @Override
            public void onScanFailed(String error) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        resetScanButton();
                        tvScanStatus.setText(error);
                        tvScanStatus.setTextColor(getResources().getColor(R.color.danger));
                    }
                });
            }

            @Override
            public void onScanTimeout() {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        resetScanButton();
                        tvScanStatus.setText("No nearby device found.\nMove closer and try again.");
                        tvScanStatus.setTextColor(getResources().getColor(R.color.warning));
                    }
                });
            }
        });
    }

    private void resetScanButton() {
        btnScan.setEnabled(true);
        btnScan.setText("Scan for Bluetooth");
        scanProgress.setVisibility(View.GONE);
        ivBluetooth.setVisibility(View.VISIBLE);
    }

    private void saveBluetoothDevice(String address) {
        Map<String, String> body = new HashMap<>();
        body.put("bluetooth_device_id", address);
        authManager.getApi().updateBluetoothId(
            "eq." + prefs.getUserId(), body
        ).enqueue(new Callback<Void>() {
            @Override
            public void onResponse(Call<Void> call, Response<Void> response) {
                if (response.isSuccessful()) {
                    prefs.saveBluetoothDeviceId(address);
                }
            }
            @Override
            public void onFailure(Call<Void> call, Throwable t) { }
        });
    }

    // ---- STEP 2: PIN Entry ----

    private void setupPinEntry() {
        for (int i = 0; i < pinBoxes.length; i++) {
            final int index = i;
            pinBoxes[i].addTextChangedListener(new TextWatcher() {
                @Override
                public void beforeTextChanged(CharSequence s, int start, int count, int after) { }

                @Override
                public void onTextChanged(CharSequence s, int start, int before, int count) { }

                @Override
                public void afterTextChanged(Editable s) {
                    if (s.length() == 1 && index < 3) {
                        pinBoxes[index + 1].requestFocus();
                    } else if (s.length() == 1 && index == 3) {
                        submitPin();
                    }
                }
            });

            // Handle backspace
            pinBoxes[i].setOnKeyListener(new View.OnKeyListener() {
                @Override
                public boolean onKey(View v, int keyCode, KeyEvent event) {
                    if (keyCode == KeyEvent.KEYCODE_DEL
                            && event.getAction() == KeyEvent.ACTION_DOWN
                            && index > 0
                            && pinBoxes[index].getText().length() == 0) {
                        pinBoxes[index - 1].requestFocus();
                        pinBoxes[index - 1].setText("");
                        return true;
                    }
                    return false;
                }
            });
        }
    }

    private void submitPin() {
        StringBuilder sb = new StringBuilder();
        for (EditText box : pinBoxes) {
            sb.append(box.getText().toString());
        }
        String enteredPin = sb.toString();

        if (enteredPin.length() != 4) return;

        // Validate PIN
        if (!enteredPin.equals(sessionPin)) {
            tvPinError.setText("Invalid PIN. Check the board.");
            tvPinError.setVisibility(View.VISIBLE);
            clearPin();
            return;
        }

        tvPinError.setVisibility(View.GONE);
        pinProgress.setVisibility(View.VISIBLE);
        for (EditText box : pinBoxes) {
            box.setEnabled(false);
        }

        // Submit attendance
        Attendance attendance = new Attendance(
            prefs.getUserId(), sessionId, scannedRssi
        );

        authManager.getApi().submitAttendance(attendance).enqueue(new Callback<Void>() {
            @Override
            public void onResponse(Call<Void> call, Response<Void> response) {
                pinProgress.setVisibility(View.GONE);
                if (response.isSuccessful()) {
                    showStep(3);
                    tvSuccessRoom.setText("Room: " + roomName);
                    tvSuccessRssi.setText("Signal: " + scannedRssi + " dBm");
                } else if (response.code() == 409) {
                    tvPinError.setText("You've already checked in.");
                    tvPinError.setVisibility(View.VISIBLE);
                    enablePinBoxes();
                } else {
                    tvPinError.setText("Failed to submit. Try again.");
                    tvPinError.setVisibility(View.VISIBLE);
                    enablePinBoxes();
                }
            }

            @Override
            public void onFailure(Call<Void> call, Throwable t) {
                pinProgress.setVisibility(View.GONE);
                tvPinError.setText("Network error. Try again.");
                tvPinError.setVisibility(View.VISIBLE);
                enablePinBoxes();
            }
        });
    }

    private void clearPin() {
        for (EditText box : pinBoxes) {
            box.setText("");
        }
        pinBoxes[0].requestFocus();
    }

    private void enablePinBoxes() {
        for (EditText box : pinBoxes) {
            box.setEnabled(true);
        }
        clearPin();
    }

    // ---- Step Navigation ----

    private void showStep(int step) {
        stepScan.setVisibility(step == 1 ? View.VISIBLE : View.GONE);
        stepPin.setVisibility(step == 2 ? View.VISIBLE : View.GONE);
        stepSuccess.setVisibility(step == 3 ? View.VISIBLE : View.GONE);

        if (step == 2) {
            pinBoxes[0].requestFocus();
        }
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        bluetoothScanner.stopScan();
    }
}
