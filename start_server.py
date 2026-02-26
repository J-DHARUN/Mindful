import os
import sys
import webbrowser
import requests
import subprocess
import time
from flask import Flask, request, jsonify, send_from_directory

# Configuration
PORT = 8000
OLLAMA_API_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "llama3.1:8b"

# Ensure we are serving from the script's directory
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__, static_folder=DIRECTORY)

# Serve static files from the root directory
@app.route('/', defaults={'path': 'index.html'})
@app.route('/<path:path>')
def serve_static(path):
    if path != "" and os.path.exists(os.path.join(DIRECTORY, path)):
        return send_from_directory(DIRECTORY, path)
    else:
        # Fallback to index.html if path not found (SPA behavior) or just directory listing if needed
        # For this project, we likely just want to serve known files.
        # If it's a directory, try serving index.html inside it
        if os.path.isdir(os.path.join(DIRECTORY, path)):
             return send_from_directory(os.path.join(DIRECTORY, path), 'index.html')
        return send_from_directory(DIRECTORY, 'index.html')

@app.route('/api/chat', methods=['POST'])
def chat_proxy():
    try:
        data = request.json
        user_prompt = data.get('prompt', '')
        
        if not user_prompt:
            return jsonify({"error": "No prompt provided"}), 400

        # Construct payload for Ollama
        payload = {
            "model": OLLAMA_MODEL,
            "prompt": user_prompt,
            "stream": False
        }

        # Forward request to Ollama
        response = requests.post(OLLAMA_API_URL, json=payload)
        response.raise_for_status() # Raise error for bad status codes

        ollama_data = response.json()
        return jsonify({"response": ollama_data.get("response", "")})

    except requests.exceptions.ConnectionError:
        return jsonify({"error": "Could not connect to Ollama. Is it running on port 11434?"}), 502
    except Exception as e:
        print(f"Error in chat proxy: {e}")
        return jsonify({"error": str(e)}), 500

def check_ollama():
    try:
        requests.get("http://localhost:11434")
        return True
    except:
        return False

def start_ollama():
    print("Ollama not running. Starting Ollama...")
    try:
        # Start ollama serve in a separate process
        subprocess.Popen(["ollama", "serve"], creationflags=subprocess.CREATE_NEW_CONSOLE)
        
        # Wait for it to start
        print("Waiting for Ollama to initialize...")
        for _ in range(20): # Wait up to 20 seconds
            if check_ollama():
                print("Ollama started successfully!")
                return True
            time.sleep(1)
        print("Timed out waiting for Ollama to start.")
        return False
    except FileNotFoundError:
        print("Ollama not found. Please ensure Ollama is installed and in your PATH.")
        return False
    except Exception as e:
        print(f"Failed to start Ollama: {e}")
        return False

def run_server():
    print(f"Serving Mindful App at http://localhost:{PORT}")
    
    if not check_ollama():
        start_ollama()
        
    print(f"Ollama Proxy configured for: {OLLAMA_API_URL} ({OLLAMA_MODEL})")
    print("Press Ctrl+C to stop the server.")
    
    url = f"http://localhost:{PORT}/mindful_home_dashboard/index.html"
    print(f"Opening browser at {url}...")
    webbrowser.open(url)
    
    app.run(port=PORT, debug=True, use_reloader=False)

if __name__ == "__main__":
    try:
        run_server()
    except KeyboardInterrupt:
        print("\nServer stopped by user.")
        sys.exit(0)
