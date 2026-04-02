import os
import sys
from dotenv import load_dotenv

# Load .env from the same directory as the script/exe
if getattr(sys, 'frozen', False):
    # Running as PyInstaller .exe
    base_dir = os.path.dirname(sys.executable)
else:
    base_dir = os.path.dirname(os.path.abspath(__file__))

load_dotenv(os.path.join(base_dir, '.env'))

# Supabase
SUPABASE_URL = os.getenv('SUPABASE_URL', '')
SUPABASE_KEY = os.getenv('SUPABASE_ANON_KEY', '')

# Window
WINDOW_TITLE = "Faculty Attendance System"
WINDOW_WIDTH = 1100
WINDOW_HEIGHT = 680
WINDOW_MIN_WIDTH = 900
WINDOW_MIN_HEIGHT = 550

# Colors (Dark Theme)
BG_PRIMARY = "#1a1f2e"
BG_CARD = "#252b3b"
ACCENT = "#4f6fff"
ACCENT_HOVER = "#3b5beb"
SUCCESS = "#10b981"
DANGER = "#ef4444"
WARNING = "#f59e0b"
TEXT_PRIMARY = "#ffffff"
TEXT_SECONDARY = "#94a3b8"
TEXT_MUTED = "#64748b"

# Polling
POLL_INTERVAL_MS = 3000  # 3 seconds
