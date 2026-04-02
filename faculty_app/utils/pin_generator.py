import random


def generate_pin() -> str:
    """Generate a random 4-digit PIN (1000-9999)."""
    return str(random.randint(1000, 9999))
