
import requests

try:
    print("Testing connection to Ollama...")
    res = requests.post('http://localhost:11434/api/generate', json={
        "model": "llama3.1:8b",
        "prompt": "Hello",
        "stream": False
    })
    print(f"Status Code: {res.status_code}")
    if res.status_code == 200:
        print("Success! Response:", res.json().get('response'))
    else:
        print("Failed. Content:", res.text)
except Exception as e:
    print(f"Error: {e}")
