import sys
import os

# Ensure the app directory is in the Python path
if getattr(sys, 'frozen', False):
    app_dir = os.path.dirname(sys.executable)
else:
    app_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, app_dir)

import customtkinter as ctk
import config
from services.auth_service import AuthService
from services.supabase_client import get_supabase
from ui.login_frame import LoginFrame
from ui.dashboard_frame import DashboardFrame


class FacultyAttendanceApp(ctk.CTk):
    def __init__(self):
        super().__init__()

        self.title(config.WINDOW_TITLE)
        self.geometry(f"{config.WINDOW_WIDTH}x{config.WINDOW_HEIGHT}")
        self.minsize(config.WINDOW_MIN_WIDTH, config.WINDOW_MIN_HEIGHT)
        self.configure(fg_color=config.BG_PRIMARY)

        # Theme
        ctk.set_appearance_mode("dark")
        ctk.set_default_color_theme("blue")

        # State
        self.current_user = None
        self.current_frame = None
        self.auth_service = AuthService(get_supabase())

        # Start with login
        self._show_login()

        # Handle window close
        self.protocol("WM_DELETE_WINDOW", self._on_close)

    def _show_login(self):
        self._clear_frame()
        self.current_frame = LoginFrame(self, on_login_success=self._on_login)
        self.current_frame.pack(fill="both", expand=True)

    def _show_dashboard(self):
        self._clear_frame()
        self.current_frame = DashboardFrame(
            self, user=self.current_user, on_logout=self._on_logout,
        )
        self.current_frame.pack(fill="both", expand=True)

    def _on_login(self, user):
        self.current_user = user
        self._show_dashboard()

    def _on_logout(self):
        self.auth_service.logout()
        self.current_user = None
        self._show_login()

    def _clear_frame(self):
        if self.current_frame:
            if hasattr(self.current_frame, 'cleanup'):
                self.current_frame.cleanup()
            self.current_frame.destroy()
            self.current_frame = None

    def _on_close(self):
        self._clear_frame()
        self.destroy()


if __name__ == "__main__":
    app = FacultyAttendanceApp()
    app.mainloop()
