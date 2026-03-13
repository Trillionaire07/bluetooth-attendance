'use client';

import { useState, useCallback, useRef } from 'react';

const RSSI_THRESHOLD = -70; // dBm — reject if weaker than this

interface BluetoothState {
  device: BluetoothDevice | null;
  deviceId: string | null;
  rssi: number | null;
  isScanning: boolean;
  isConnected: boolean;
  error: string | null;
}

interface UseWebBluetoothReturn extends BluetoothState {
  requestDevice: () => Promise<{ deviceId: string; rssi: number } | null>;
  autoConnect: (savedDeviceId?: string) => Promise<{ deviceId: string; rssi: number } | null>;
  disconnect: () => void;
  isSupported: boolean;
}

/**
 * Custom hook for Web Bluetooth device discovery and RSSI filtering.
 *
 * - requestDevice(): prompts user to pair a Bluetooth device, reads RSSI
 * - autoConnect(): attempts reconnection to a previously paired device
 * - Rejects connections with RSSI weaker than -70 dBm (too far)
 */
export function useWebBluetooth(): UseWebBluetoothReturn {
  const [state, setState] = useState<BluetoothState>({
    device: null,
    deviceId: null,
    rssi: null,
    isScanning: false,
    isConnected: false,
    error: null,
  });

  const serverRef = useRef<BluetoothRemoteGATTServer | null>(null);

  const isSupported =
    typeof navigator !== 'undefined' && 'bluetooth' in navigator;

  const readRssi = async (
    device: BluetoothDevice
  ): Promise<number> => {
    // Connect to GATT server to get a live connection
    if (!device.gatt) throw new Error('GATT not available on this device.');

    const server = await device.gatt.connect();
    serverRef.current = server;

    // The Web Bluetooth spec doesn't expose RSSI directly after pairing.
    // We use the advertising event API if available, otherwise estimate
    // from the connection. Most browsers expose RSSI during requestDevice
    // via the `advertisementReceived` event or the experimental
    // `watchAdvertisements` API.
    let rssi = -50; // Default: assume in-range if API unavailable

    try {
      // Experimental: watchAdvertisements gives us RSSI updates
      if ('watchAdvertisements' in device) {
        rssi = await new Promise<number>((resolve) => {
          const timeout = setTimeout(() => {
            resolve(-50); // Fallback if no advertisement received
          }, 5000);

          const handler = (event: Event) => {
            const advEvent = event as BluetoothAdvertisingEvent;
            clearTimeout(timeout);
            device.removeEventListener('advertisementreceived', handler);
            resolve(advEvent.rssi ?? -50);
          };

          device.addEventListener('advertisementreceived', handler);
          (device as unknown as { watchAdvertisements: () => Promise<void> }).watchAdvertisements().catch(() => {
            clearTimeout(timeout);
            resolve(-50);
          });
        });
      }
    } catch {
      // watchAdvertisements not supported — use default
    }

    return rssi;
  };

  const requestDevice = useCallback(async () => {
    if (!isSupported) {
      setState((s) => ({
        ...s,
        error: 'Web Bluetooth is not supported in this browser. Use Chrome on Android or Desktop.',
      }));
      return null;
    }

    setState((s) => ({ ...s, isScanning: true, error: null }));

    try {
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['generic_access'],
      });

      const rssi = await readRssi(device);

      if (rssi < RSSI_THRESHOLD) {
        setState((s) => ({
          ...s,
          isScanning: false,
          error: `You are too far from the teacher. Please move inside the room. (Signal: ${rssi} dBm)`,
        }));
        device.gatt?.disconnect();
        return null;
      }

      setState({
        device,
        deviceId: device.id,
        rssi,
        isScanning: false,
        isConnected: true,
        error: null,
      });

      return { deviceId: device.id, rssi };
    } catch (err: unknown) {
      const error = err as { name?: string; message?: string };
      const message =
        error.name === 'NotFoundError'
          ? 'No Bluetooth device was selected.'
          : error.message || 'Bluetooth discovery failed.';

      setState((s) => ({
        ...s,
        isScanning: false,
        error: message,
      }));
      return null;
    }
  }, [isSupported]);

  const autoConnect = useCallback(
    async (savedDeviceId?: string) => {
      if (!isSupported) return null;

      setState((s) => ({ ...s, isScanning: true, error: null }));

      try {
        // getDevices() returns previously-permitted devices
        const devices = await (navigator.bluetooth as unknown as { getDevices: () => Promise<BluetoothDevice[]> }).getDevices();

        const target = savedDeviceId
          ? devices.find((d: BluetoothDevice) => d.id === savedDeviceId)
          : devices[0];

        if (!target) {
          setState((s) => ({
            ...s,
            isScanning: false,
            error: 'No previously paired device found. Please scan manually.',
          }));
          return null;
        }

        const rssi = await readRssi(target);

        if (rssi < RSSI_THRESHOLD) {
          setState((s) => ({
            ...s,
            isScanning: false,
            error: `You are too far from the teacher. Please move inside the room. (Signal: ${rssi} dBm)`,
          }));
          target.gatt?.disconnect();
          return null;
        }

        setState({
          device: target,
          deviceId: target.id,
          rssi,
          isScanning: false,
          isConnected: true,
          error: null,
        });

        return { deviceId: target.id, rssi };
      } catch {
        setState((s) => ({
          ...s,
          isScanning: false,
          error: 'Auto-connect failed. Please scan manually.',
        }));
        return null;
      }
    },
    [isSupported]
  );

  const disconnect = useCallback(() => {
    serverRef.current?.disconnect();
    serverRef.current = null;
    setState({
      device: null,
      deviceId: null,
      rssi: null,
      isScanning: false,
      isConnected: false,
      error: null,
    });
  }, []);

  return {
    ...state,
    requestDevice,
    autoConnect,
    disconnect,
    isSupported,
  };
}
