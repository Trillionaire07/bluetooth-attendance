package com.attendance.bluetooth.bluetooth;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Handler;
import android.os.Looper;

import com.attendance.bluetooth.utils.Constants;

public class BluetoothScanner {

    public interface ScanListener {
        void onDeviceFound(String deviceAddress, String deviceName, int rssi);
        void onScanFailed(String error);
        void onScanTimeout();
    }

    private BluetoothAdapter adapter;
    private BluetoothLeScanner leScanner;
    private ScanListener listener;
    private Handler handler;
    private Context context;
    private boolean isScanning = false;
    private boolean deviceFound = false;
    private boolean receiverRegistered = false;

    // Classic Bluetooth discovery receiver — finds laptops, PCs, phones
    private final BroadcastReceiver discoveryReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context ctx, Intent intent) {
            if (deviceFound) return;
            String action = intent.getAction();
            if (BluetoothDevice.ACTION_FOUND.equals(action)) {
                BluetoothDevice device = intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
                short rssi = intent.getShortExtra(BluetoothDevice.EXTRA_RSSI, Short.MIN_VALUE);

                // Accept any device for testing (RSSI check temporarily disabled)
                if (device != null) {
                    deviceFound = true;
                    String address = device.getAddress();
                    String name;
                    try {
                        name = device.getName();
                    } catch (SecurityException e) {
                        name = null;
                    }
                    if (name == null) name = "Unknown Device";
                    stopScan();
                    if (listener != null) {
                        listener.onDeviceFound(address, name, (int) rssi);
                    }
                }
            }
        }
    };

    // BLE scan callback — runs in parallel with classic discovery
    private final ScanCallback bleScanCallback = new ScanCallback() {
        @Override
        public void onScanResult(int callbackType, ScanResult result) {
            if (deviceFound) return;
            int rssi = result.getRssi();
            // Accept any BLE device for testing (RSSI check temporarily disabled)
            deviceFound = true;
            String address = result.getDevice().getAddress();
            String name;
            try {
                name = result.getDevice().getName();
            } catch (SecurityException e) {
                name = null;
            }
            if (name == null) name = "Unknown Device";
            stopScan();
            if (listener != null) {
                listener.onDeviceFound(address, name, rssi);
            }
        }

        @Override
        public void onScanFailed(int errorCode) {
            // BLE failed, but classic discovery may still work
        }
    };

    public BluetoothScanner(Context context) {
        this.context = context;
        BluetoothManager manager = (BluetoothManager) context.getSystemService(Context.BLUETOOTH_SERVICE);
        if (manager != null) {
            adapter = manager.getAdapter();
            if (adapter != null) {
                leScanner = adapter.getBluetoothLeScanner();
            }
        }
        handler = new Handler(Looper.getMainLooper());
    }

    public boolean isBluetoothEnabled() {
        return adapter != null && adapter.isEnabled();
    }

    public boolean isBluetoothSupported() {
        return adapter != null;
    }

    public void startScan(ScanListener listener) {
        this.listener = listener;
        this.deviceFound = false;

        if (adapter == null) {
            listener.onScanFailed("Bluetooth is not available on this device.");
            return;
        }

        if (!adapter.isEnabled()) {
            listener.onScanFailed("Please enable Bluetooth.");
            return;
        }

        isScanning = true;

        // Start classic Bluetooth discovery (finds laptops, PCs, phones)
        try {
            IntentFilter filter = new IntentFilter(BluetoothDevice.ACTION_FOUND);
            context.registerReceiver(discoveryReceiver, filter);
            receiverRegistered = true;
            adapter.startDiscovery();
        } catch (SecurityException e) {
            listener.onScanFailed("Bluetooth permission denied.");
            return;
        }

        // Also start BLE scan in parallel (finds BLE peripherals)
        try {
            if (leScanner != null) {
                ScanSettings settings = new ScanSettings.Builder()
                    .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
                    .build();
                leScanner.startScan(null, settings, bleScanCallback);
            }
        } catch (SecurityException e) {
            // BLE failed, classic discovery is still running
        }

        // Timeout
        handler.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (isScanning && !deviceFound) {
                    stopScan();
                    if (BluetoothScanner.this.listener != null) {
                        BluetoothScanner.this.listener.onScanTimeout();
                    }
                }
            }
        }, Constants.BLE_SCAN_TIMEOUT_MS);
    }

    public void stopScan() {
        isScanning = false;
        handler.removeCallbacksAndMessages(null);

        // Stop classic discovery
        try {
            if (adapter != null) {
                adapter.cancelDiscovery();
            }
        } catch (SecurityException e) { }

        // Unregister receiver
        if (receiverRegistered) {
            try {
                context.unregisterReceiver(discoveryReceiver);
            } catch (IllegalArgumentException e) { }
            receiverRegistered = false;
        }

        // Stop BLE scan
        try {
            if (leScanner != null) {
                leScanner.stopScan(bleScanCallback);
            }
        } catch (SecurityException e) { }
    }

    public boolean isScanning() {
        return isScanning;
    }
}
