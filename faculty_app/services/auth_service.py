from typing import Optional
from models.user import User
from supabase import Client


class AuthService:
    def __init__(self, supabase: Client):
        self.supabase = supabase
        self.current_user: Optional[User] = None

    def login(self, email: str, password: str) -> dict:
        """
        Login with email/password. Returns {'success': bool, 'user': User|None, 'error': str}.
        Rejects non-faculty accounts.
        """
        try:
            response = self.supabase.auth.sign_in_with_password({
                "email": email,
                "password": password,
            })

            user_id = response.user.id

            # Fetch profile from users table
            profile = (
                self.supabase.table('users')
                .select('*')
                .eq('id', user_id)
                .single()
                .execute()
            )

            if not profile.data:
                self.logout()
                return {'success': False, 'user': None, 'error': 'User profile not found.'}

            # Reject non-faculty
            if profile.data.get('role') != 'faculty':
                self.logout()
                return {'success': False, 'user': None, 'error': 'Only faculty can use this app.'}

            self.current_user = User.from_dict(profile.data)
            return {'success': True, 'user': self.current_user, 'error': ''}

        except Exception as e:
            error_msg = str(e)
            if 'Invalid login credentials' in error_msg:
                error_msg = 'Invalid email or password.'
            return {'success': False, 'user': None, 'error': error_msg}

    def logout(self):
        try:
            self.supabase.auth.sign_out()
        except Exception:
            pass
        self.current_user = None
