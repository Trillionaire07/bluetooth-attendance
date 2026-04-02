from typing import Optional
import customtkinter as ctk
from models.user import User
from models.session import Session
from ui.session_control_frame import SessionControlFrame
from ui.attendance_roster_frame import AttendanceRosterFrame
import config


class DashboardFrame(ctk.CTkFrame):
    def __init__(self, parent, user: User, on_logout):
        super().__init__(parent, fg_color=config.BG_PRIMARY)
        self.user = user
        self.on_logout = on_logout

        # ---- Top bar ----
        top_bar = ctk.CTkFrame(self, fg_color=config.BG_CARD, corner_radius=0, height=50)
        top_bar.pack(fill="x")
        top_bar.pack_propagate(False)

        ctk.CTkLabel(
            top_bar, text=f"Welcome, {user.full_name}",
            font=("Segoe UI", 14, "bold"), text_color=config.TEXT_PRIMARY,
        ).pack(side="left", padx=20)

        ctk.CTkButton(
            top_bar, text="Logout", width=80, height=32,
            font=("Segoe UI", 12), corner_radius=6,
            fg_color=config.DANGER, hover_color="#dc2626",
            command=self._handle_logout,
        ).pack(side="right", padx=20, pady=9)

        # ---- Content area (two columns) ----
        content = ctk.CTkFrame(self, fg_color="transparent")
        content.pack(fill="both", expand=True, padx=16, pady=12)
        content.grid_columnconfigure(0, weight=1, minsize=300)
        content.grid_columnconfigure(1, weight=2, minsize=400)
        content.grid_rowconfigure(0, weight=1)

        # Left: Session control
        self.session_control = SessionControlFrame(
            content, faculty_id=user.id,
            on_session_change=self._on_session_change,
        )
        self.session_control.grid(row=0, column=0, sticky="nsew", padx=(0, 8))

        # Right: Attendance roster
        self.roster = AttendanceRosterFrame(content)
        self.roster.grid(row=0, column=1, sticky="nsew", padx=(8, 0))

    def _on_session_change(self, session: Optional[Session]):
        if session:
            self.roster.set_session(session.id)
        else:
            self.roster.set_session(None)

    def _handle_logout(self):
        self.roster.cleanup()
        self.on_logout()

    def cleanup(self):
        self.roster.cleanup()
