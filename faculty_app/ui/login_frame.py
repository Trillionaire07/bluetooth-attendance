import threading
import customtkinter as ctk
from services.auth_service import AuthService
from services.supabase_client import get_supabase
import config


class LoginFrame(ctk.CTkFrame):
    def __init__(self, parent, on_login_success):
        super().__init__(parent, fg_color=config.BG_PRIMARY)
        self.on_login_success = on_login_success
        self.auth_service = AuthService(get_supabase())

        # Center container
        container = ctk.CTkFrame(self, fg_color=config.BG_CARD, corner_radius=16, width=380)
        container.place(relx=0.5, rely=0.5, anchor="center")

        # Title
        ctk.CTkLabel(
            container, text="Bluetooth Attendance",
            font=("Segoe UI", 22, "bold"), text_color=config.TEXT_PRIMARY,
        ).pack(padx=40, pady=(30, 4))

        ctk.CTkLabel(
            container, text="Faculty Login",
            font=("Segoe UI", 14), text_color=config.TEXT_SECONDARY,
        ).pack(pady=(0, 24))

        # Email
        self.email_entry = ctk.CTkEntry(
            container, placeholder_text="Email", width=300, height=42,
            font=("Segoe UI", 13), corner_radius=8,
        )
        self.email_entry.pack(pady=(0, 12))

        # Password
        self.password_entry = ctk.CTkEntry(
            container, placeholder_text="Password", show="*",
            width=300, height=42, font=("Segoe UI", 13), corner_radius=8,
        )
        self.password_entry.pack(pady=(0, 20))
        self.password_entry.bind('<Return>', lambda e: self._handle_login())

        # Login button
        self.login_btn = ctk.CTkButton(
            container, text="Login", width=300, height=42,
            font=("Segoe UI", 14, "bold"), corner_radius=8,
            fg_color=config.ACCENT, hover_color=config.ACCENT_HOVER,
            command=self._handle_login,
        )
        self.login_btn.pack(pady=(0, 12))

        # Status label
        self.status_label = ctk.CTkLabel(
            container, text="", font=("Segoe UI", 11),
            text_color=config.DANGER, wraplength=280,
        )
        self.status_label.pack(pady=(0, 24))

    def _handle_login(self):
        email = self.email_entry.get().strip()
        password = self.password_entry.get()

        if not email or not password:
            self.status_label.configure(text="Please enter email and password.", text_color=config.DANGER)
            return

        self.login_btn.configure(state="disabled", text="Logging in...")
        self.status_label.configure(text="", text_color=config.DANGER)

        thread = threading.Thread(target=self._login_async, args=(email, password), daemon=True)
        thread.start()

    def _login_async(self, email, password):
        result = self.auth_service.login(email, password)
        self.after(0, lambda: self._on_login_result(result))

    def _on_login_result(self, result):
        self.login_btn.configure(state="normal", text="Login")
        if result['success']:
            self.on_login_success(result['user'])
        else:
            self.status_label.configure(text=result['error'], text_color=config.DANGER)
