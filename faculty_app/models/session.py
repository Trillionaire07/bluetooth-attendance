from dataclasses import dataclass


@dataclass
class Session:
    id: str
    faculty_id: str
    room_name: str
    is_active: bool
    session_pin: str
    created_at: str

    @classmethod
    def from_dict(cls, data: dict) -> 'Session':
        return cls(
            id=data['id'],
            faculty_id=data['faculty_id'],
            room_name=data['room_name'],
            is_active=data['is_active'],
            session_pin=data['session_pin'],
            created_at=data['created_at'],
        )
