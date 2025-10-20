#!/usr/bin/env python3
"""
Quick fix to install missing Flask-CORS dependency
"""

import subprocess
import sys

def main():
    print("🔧 Quick Fix: Installing Flask-CORS...")
    
    try:
        # Install Flask-CORS
        result = subprocess.run([
            sys.executable, "-m", "pip", "install", "Flask-CORS==4.0.0"
        ], check=True, capture_output=True, text=True)
        
        print("✅ Flask-CORS installed successfully!")
        print("You can now run the application with: python app.py")
        
    except subprocess.CalledProcessError as e:
        print(f"❌ Failed to install Flask-CORS: {e.stderr}")
        print("Try running: pip install Flask-CORS==4.0.0")

if __name__ == "__main__":
    main()
