import threading
from typing import Optional, List
import customtkinter as ctk
from services.session_service import SessionService
from services.supabase_client import get_supabase
from models.session import Session
import config


class SessionControlFrame(ctk.CTkFrame):
    def __init__(self, parent, faculty_id: str, on_session_change):
        super().__init__(parent, fg_color=config.BG_CARD, corner_radius=12)
        self.faculty_id = faculty_id
        self.on_session_change = on_session_change
        self.session_service = SessionService(get_supabase(), faculty_id)
        self.active_session: Optional[Session] = None

        # Title
        ctk.CTkLabel(
            self, text="Session Control",
            font=("Segoe UI", 16, "bold"), text_color=config.TEXT_PRIMARY,
        ).pack(padx=20, pady=(16, 12))

        # --- No Session State ---
        self.no_session_frame = ctk.CTkFrame(self, fg_color="transparent")

        ctk.CTkLabel(
            self.no_session_frame, text="Room Name",
            font=("Segoe UI", 12), text_color=config.TEXT_SECONDARY, anchor="w",
        ).pack(fill="x", padx=20)

        self.room_entry = ctk.CTkEntry(
            self.no_session_frame, placeholder_text="e.g. Lab 201, Hall A",
            width=260, height=38, font=("Segoe UI", 13), corner_radius=8,
        )
        self.room_entry.pack(padx=20, pady=(4, 12))
        self.room_entry.bind('<Return>', lambda e: self._start_session())

        self.start_btn = ctk.CTkButton(
            self.no_session_frame, text="Start Session", width=260, height=40,
            font=("Segoe UI", 13, "bold"), corner_radius=8,
            fg_color=config.SUCCESS, hover_color="#0ea572",
            command=self._start_session,
        )
        self.start_btn.pack(padx=20, pady=(0, 16))

        # --- Active Session State ---
        self.active_frame = ctk.CTkFrame(self, fg_color="transparent")

        self.room_label = ctk.CTkLabel(
            self.active_frame, text="",
            font=("Segoe UI", 13), text_color=config.TEXT_SECONDARY,
        )
        self.room_label.pack(pady=(4, 8))

        # PIN label
        ctk.CTkLabel(
            self.active_frame, text="Session PIN",
            font=("Segoe UI", 12), text_color=config.TEXT_MUTED,
        ).pack(pady=(4, 6))

        # PIN digits frame
        self.pin_frame = ctk.CTkFrame(self.active_frame, fg_color="transparent")
        self.pin_frame.pack(pady=(0, 16))
        self.pin_labels: List[ctk.CTkLabel] = []

        for i in range(4):
            lbl = ctk.CTkLabel(
                self.pin_frame, text="-", width=60, height=68,
                font=("Segoe UI", 36, "bold"), text_color=config.ACCENT,
                fg_color=config.BG_PRIMARY, corner_radius=10,
            )
            lbl.grid(row=0, column=i, padx=4)
            self.pin_labels.append(lbl)

        self.end_btn = ctk.CTkButton(
            self.active_frame, text="End Session", width=260, height=40,
            font=("Segoe UI", 13, "bold"), corner_radius=8,
            fg_color=config.DANGER, hover_color="#dc2626",
            command=self._end_session,
        )
        self.end_btn.pack(padx=20, pady=(0, 16))

        # Status
        self.status_label = ctk.CTkLabel(
            self, text="", font=("Segoe UI", 11),
            text_color=config.DANGER, wraplength=260,
        )
        self.status_label.pack(padx=20, pady=(0, 12))

        # Load existing active session
        self._load_existing_session()

    def _load_existing_session(self):
        def load():
            session = self.session_service.get_active_session()
            self.after(0, lambda: self._show_session_state(session))
        threading.Thread(target=load, daemon=True).start()

    def _show_session_state(self, session: Optional[Session]):
        self.active_session = session
        if session:
            self.no_session_frame.pack_forget()
            self.room_label.configure(text=f"Room: {session.room_name}")
            for i, digit in enumerate(session.session_pin):
                self.pin_labels[i].configure(text=digit)
            self.active_frame.pack(fill="x", padx=8)
            self.on_session_change(session)
        else:
            self.active_frame.pack_forget()
            self.no_session_frame.pack(fill="x", padx=8)
            self.on_session_change(None)

    def _start_session(self):
        room = self.room_entry.get().strip()
        if not room:
            self.status_label.configure(text="Enter a room name.", text_color=config.WARNING)
            return

        self.start_btn.configure(state="disabled", text="Starting...")
        self.status_label.configure(text="")

        def do_start():
            try:
                session = self.session_service.start_session(room)
                self.after(0, lambda: self._on_started(session))
            except Exception as e:
                self.after(0, lambda: self._on_error(str(e)))

        threading.Thread(target=do_start, daemon=True).start()

    def _on_started(self, session: Session):
        self.start_btn.configure(state="normal", text="Start Session")
        self.room_entry.delete(0, "end")
        self._show_session_state(session)

    def _end_session(self):
        if not self.active_session:
            return

        self.end_btn.configure(state="disabled", text="Ending...")
        session_id = self.active_session.id

        def do_end():
            try:
                self.session_service.end_session(session_id)
                self.after(0, lambda: self._on_ended())
            except Exception as e:
                self.after(0, lambda: self._on_error(str(e)))

        threading.Thread(target=do_end, daemon=True).start()

    def _on_ended(self):
        self.end_btn.configure(state="normal", text="End Session")
        self._show_session_state(None)

    def _on_error(self, msg: str):
        self.start_btn.configure(state="normal", text="Start Session")
        self.end_btn.configure(state="normal", text="End Session")
        self.status_label.configure(text=msg, text_color=config.DANGER)
