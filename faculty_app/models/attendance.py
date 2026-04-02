from dataclasses import dataclass
from typing import Optional


@dataclass
class AttendanceRecord:
    id: str
    student_id: str
    session_id: str
    status: str  # 'present' or 'manual_override'
    rssi_strength: Optional[int]
    timestamp: str
    student_name: str
    student_email: str

    @classmethod
    def from_dict(cls, data: dict) -> 'AttendanceRecord':
        users = data.get('users', {})
        return cls(
            id=data['id'],
            student_id=data['student_id'],
            session_id=data['session_id'],
            status=data['status'],
            rssi_strength=data.get('rssi_strength'),
            timestamp=data['timestamp'],
            student_name=users.get('full_name', 'Unknown'),
            student_email=users.get('email', ''),
        )
