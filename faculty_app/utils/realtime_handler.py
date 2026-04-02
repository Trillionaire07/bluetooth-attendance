import threading
import time
from typing import Callable, Optional


class RealtimeHandler:
    """Background polling thread for live attendance updates."""

    def __init__(self, interval_sec: float = 3.0):
        self.interval = interval_sec
        self._running = False
        self._thread: Optional[threading.Thread] = None

    def start(self, fetch_fn: Callable, ui_callback: Callable):
        """
        Start polling in a background daemon thread.
        fetch_fn: called in background thread to fetch data.
        ui_callback: called with the fetched data (schedule on main thread via widget.after).
        """
        self._running = True

        def loop():
            while self._running:
                try:
                    data = fetch_fn()
                    ui_callback(data)
                except Exception:
                    pass
                time.sleep(self.interval)

        self._thread = threading.Thread(target=loop, daemon=True)
        self._thread.start()

    def stop(self):
        self._running = False
