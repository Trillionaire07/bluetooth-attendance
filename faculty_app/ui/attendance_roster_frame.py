import threading
from typing import Optional, List
from datetime import datetime
import customtkinter as ctk
from services.attendance_service import AttendanceService
from services.supabase_client import get_supabase
from utils.realtime_handler import RealtimeHandler
from models.attendance import AttendanceRecord
from models.user import User
import config


class AttendanceRosterFrame(ctk.CTkFrame):
    def __init__(self, parent):
        super().__init__(parent, fg_color=config.BG_CARD, corner_radius=12)
        self.attendance_service = AttendanceService(get_supabase())
        self.poller = RealtimeHandler(interval_sec=config.POLL_INTERVAL_MS / 1000)
        self.session_id: Optional[str] = None
        self.all_students: List[User] = []
        self.attendees: List[AttendanceRecord] = []

        # Title bar
        title_bar = ctk.CTkFrame(self, fg_color="transparent")
        title_bar.pack(fill="x", padx=16, pady=(12, 8))

        ctk.CTkLabel(
            title_bar, text="Attendance Roster",
            font=("Segoe UI", 16, "bold"), text_color=config.TEXT_PRIMARY,
        ).pack(side="left")

        self.count_label = ctk.CTkLabel(
            title_bar, text="0 present",
            font=("Segoe UI", 12, "bold"), text_color=config.SUCCESS,
        )
        self.count_label.pack(side="right")

        # Scrollable content
        self.scroll_frame = ctk.CTkScrollableFrame(
            self, fg_color="transparent", corner_radius=0,
        )
        self.scroll_frame.pack(fill="both", expand=True, padx=8, pady=(0, 8))

        # Placeholder
        self.placeholder = ctk.CTkLabel(
            self.scroll_frame, text="No active session.\nStart a session to view attendance.",
            font=("Segoe UI", 12), text_color=config.TEXT_MUTED,
        )
        self.placeholder.pack(pady=40)

        # Load all students once
        self._load_students()

    def _load_students(self):
        def load():
            try:
                students = self.attendance_service.get_all_students()
                self.after(0, lambda: self._set_students(students))
            except Exception:
                pass
        threading.Thread(target=load, daemon=True).start()

    def _set_students(self, students: List[User]):
        self.all_students = students

    def set_session(self, session_id: Optional[str]):
        """Called by dashboard when session starts/ends."""
        self.poller.stop()
        self.session_id = session_id
        self.attendees = []

        if session_id:
            self.placeholder.pack_forget()
            self._fetch_and_render()
            self.poller.start(
                fetch_fn=lambda: self.attendance_service.get_session_attendance(session_id),
                ui_callback=lambda data: self.after(0, lambda: self._update_roster(data)),
            )
        else:
            self._clear_roster()
            self.placeholder.pack(pady=40)

    def _fetch_and_render(self):
        def fetch():
            try:
                data = self.attendance_service.get_session_attendance(self.session_id)
                self.after(0, lambda: self._update_roster(data))
            except Exception:
                pass
        threading.Thread(target=fetch, daemon=True).start()

    def _update_roster(self, attendees: List[AttendanceRecord]):
        self.attendees = attendees
        self._render()

    def _clear_roster(self):
        for widget in self.scroll_frame.winfo_children():
            if widget != self.placeholder:
                widget.destroy()
        self.count_label.configure(text="0 present")

    def _render(self):
        # Clear old widgets (except placeholder which is hidden)
        for widget in self.scroll_frame.winfo_children():
            widget.destroy()

        checked_ids = {a.student_id for a in self.attendees}
        self.count_label.configure(text=f"{len(self.attendees)} present")

        # --- Checked In Section ---
        if self.attendees:
            ctk.CTkLabel(
                self.scroll_frame, text="Checked In",
                font=("Segoe UI", 13, "bold"), text_color=config.SUCCESS, anchor="w",
            ).pack(fill="x", padx=8, pady=(8, 4))

            for record in self.attendees:
                self._create_checked_card(record)

        # --- Not Checked In Section ---
        not_checked = [s for s in self.all_students if s.id not in checked_ids]
        if not_checked:
            ctk.CTkLabel(
                self.scroll_frame, text="Not Checked In",
                font=("Segoe UI", 13, "bold"), text_color=config.TEXT_MUTED, anchor="w",
            ).pack(fill="x", padx=8, pady=(16, 4))

            for student in not_checked:
                self._create_unchecked_card(student)

        if not self.attendees and not not_checked:
            ctk.CTkLabel(
                self.scroll_frame, text="No students registered yet.",
                font=("Segoe UI", 12), text_color=config.TEXT_MUTED,
            ).pack(pady=30)

    def _create_checked_card(self, record: AttendanceRecord):
        card = ctk.CTkFrame(self.scroll_frame, fg_color="#1a2e1a", corner_radius=8, height=60)
        card.pack(fill="x", padx=8, pady=2)
        card.pack_propagate(False)

        left = ctk.CTkFrame(card, fg_color="transparent")
        left.pack(side="left", fill="both", expand=True, padx=12, pady=8)

        ctk.CTkLabel(
            left, text=record.student_name,
            font=("Segoe UI", 12, "bold"), text_color=config.TEXT_PRIMARY, anchor="w",
        ).pack(fill="x")

        # Details line
        method = "Bluetooth" if record.status == "present" else "Manual"
        rssi = f" | {record.rssi_strength} dBm" if record.rssi_strength else ""
        try:
            ts = datetime.fromisoformat(record.timestamp.replace('Z', '+00:00'))
            time_str = ts.strftime("%I:%M %p")
        except Exception:
            time_str = ""

        ctk.CTkLabel(
            left, text=f"{method}{rssi} | {time_str}",
            font=("Segoe UI", 10), text_color=config.TEXT_MUTED, anchor="w",
        ).pack(fill="x")

    def _create_unchecked_card(self, student: User):
        card = ctk.CTkFrame(self.scroll_frame, fg_color=config.BG_PRIMARY, corner_radius=8, height=50)
        card.pack(fill="x", padx=8, pady=2)
        card.pack_propagate(False)

        left = ctk.CTkFrame(card, fg_color="transparent")
        left.pack(side="left", fill="both", expand=True, padx=12, pady=8)

        ctk.CTkLabel(
            left, text=student.full_name,
            font=("Segoe UI", 12), text_color=config.TEXT_SECONDARY, anchor="w",
        ).pack(fill="x")

        ctk.CTkLabel(
            left, text=student.email,
            font=("Segoe UI", 10), text_color=config.TEXT_MUTED, anchor="w",
        ).pack(fill="x")

        mark_btn = ctk.CTkButton(
            card, text="Mark", width=70, height=30,
            font=("Segoe UI", 11), corner_radius=6,
            fg_color=config.ACCENT, hover_color=config.ACCENT_HOVER,
            command=lambda sid=student.id: self._manual_mark(sid, mark_btn),
        )
        mark_btn.pack(side="right", padx=12)

    def _manual_mark(self, student_id: str, btn: ctk.CTkButton):
        if not self.session_id:
            return

        btn.configure(state="disabled", text="...")
        session_id = self.session_id

        def do_mark():
            try:
                self.attendance_service.manual_mark(student_id, session_id)
                self.after(0, self._fetch_and_render)
            except Exception:
                self.after(0, lambda: btn.configure(state="normal", text="Mark"))

        threading.Thread(target=do_mark, daemon=True).start()

    def cleanup(self):
        self.poller.stop()
