from dataclasses import dataclass
from typing import Optional


@dataclass
class User:
    id: str
    email: str
    full_name: str
    role: str  # 'faculty' or 'student'
    bluetooth_device_id: Optional[str]
    created_at: str

    @classmethod
    def from_dict(cls, data: dict) -> 'User':
        return cls(
            id=data['id'],
            email=data['email'],
            full_name=data['full_name'],
            role=data['role'],
            bluetooth_device_id=data.get('bluetooth_device_id'),
            created_at=data['created_at'],
        )
