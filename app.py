#!/usr/bin/env python3
"""
Unified Image Compressor Application
Starts both Flask backend and Electron frontend
"""

import os
import sys
import subprocess
import threading
import time
import signal
import webbrowser
from pathlib import Path

def start_flask_backend():
    """Start the Flask backend server"""
    print("Starting Flask backend server...")
    
    # Change to the project directory
    project_dir = Path(__file__).parent
    os.chdir(project_dir)
    
    # Start Flask server
    try:
        from Controller.AccessPoint import app
        app.run(host='127.0.0.1', port=5000, debug=False, use_reloader=False)
    except Exception as e:
        print(f"Error starting Flask backend: {e}")
        return False
    
    return True

def start_electron_frontend():
    """Start the Electron frontend"""
    print("Starting Electron frontend...")
    
    # Change to the frontend directory
    frontend_dir = Path(__file__).parent / "Frontend"
    os.chdir(frontend_dir)
    
    try:
        # Install dependencies if needed
        if not (frontend_dir / "node_modules").exists():
            print("Installing frontend dependencies...")
            subprocess.run(["npm", "install"], check=True, shell=True)
        
        # Start Electron
        subprocess.run(["npm", "start"], check=True, shell=True)
    except subprocess.CalledProcessError as e:
        print(f"Error starting Electron frontend: {e}")
        return False
    except FileNotFoundError:
        print("Node.js/npm not found. Please install Node.js to run the frontend.")
        return False
    
    return True

def check_dependencies():
    """Check if all required dependencies are available"""
    print("Checking dependencies...")
    
    # Check Python dependencies
    missing_deps = []
    try:
        import flask
        print("[OK] Flask found")
    except ImportError as e:
        missing_deps.append("flask")
    
    try:
        import flask_cors
        print("[OK] Flask-CORS found")
    except ImportError as e:
        missing_deps.append("flask-cors")
    
    try:
        import PIL
        print("[OK] Pillow found")
    except ImportError as e:
        missing_deps.append("pillow")
    
    if missing_deps:
        print(f"[ERROR] Missing Python dependencies: {', '.join(missing_deps)}")
        print("Please run: pip install -r requirements.txt")
        print("Or run: python quick_fix.py for a quick fix")
        return False
    
    print("[OK] All Python dependencies found")
    return True
    
    # Check Node.js
    try:
        result = subprocess.run(["node", "--version"], capture_output=True, text=True, shell=True)
        if result.returncode == 0:
            print(f"[OK] Node.js found: {result.stdout.strip()}")
        else:
            print("[ERROR] Node.js not found")
            return False
    except FileNotFoundError:
        print("[ERROR] Node.js not found")
        return False
    
    # Check npm
    try:
        result = subprocess.run(["npm", "--version"], capture_output=True, text=True, shell=True)
        if result.returncode == 0:
            print(f"[OK] npm found: {result.stdout.strip()}")
        else:
            print("[ERROR] npm not found")
            return False
    except FileNotFoundError:
        print("[ERROR] npm not found")
        return False
    
    return True

def main():
    """Main application entry point"""
    print("=" * 60)
    print("Image Compressor Tool - Unified Application")
    print("=" * 60)
    
    # Check dependencies
    if not check_dependencies():
        print("\n[ERROR] Dependency check failed. Please install missing dependencies.")
        sys.exit(1)
    
    print("\nStarting Image Compressor Application...")
    
    # Start Flask backend in a separate thread
    flask_thread = threading.Thread(target=start_flask_backend, daemon=True)
    flask_thread.start()
    
    # Wait a moment for Flask to start
    print("Waiting for backend to start...")
    time.sleep(3)
    
    # Start Electron frontend
    try:
        start_electron_frontend()
    except KeyboardInterrupt:
        print("\nApplication stopped by user")
    except Exception as e:
        print(f"\nError running application: {e}")
    
    print("\nGoodbye!")

if __name__ == "__main__":
    main()
