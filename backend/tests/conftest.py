"""
Shared fixtures for DO-178C Document Generator unit tests.
"""
import sys
from pathlib import Path

# Ensure the backend package root is on sys.path so imports work correctly
sys.path.insert(0, str(Path(__file__).parent.parent))
