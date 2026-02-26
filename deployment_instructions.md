# Deployment Instructions for Mindful Journaling App Backend

Follow these steps to set up your Google Apps Script backend and link it to your frontend.

## 1. Create the Google Sheet Database

1.  Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet named **"Mindful-Journaling-Database"**.
2.  Rename the default sheet to `USERS`.
3.  Create 10 more sheets so you have the following 11 sheets exactly:
    *   `USERS`
    *   `JOURNAL_ENTRIES`
    *   `GOALS`
    *   `MOOD_TRACKING`
    *   `AI_ANALYSIS_CACHE`
    *   `INSIGHTS_PATTERNS`
    *   `DAILY_PROMPTS`
    *   `USER_PROMPTS_LOG`
    *   `STREAK_HISTORY`
    *   `SETTINGS`
    *   `ANALYTICS_SUMMARY`
4.  Adding headers is recommended but the script will append rows. The prompt provided specific headers if you wish to add them manually for clarity.

## 2. Deploy the Google Apps Script

1.  Open your spreadsheet.
2.  Go to **Extensions > Apps Script**.
3.  Rename the project to **"Mindful-Backend"**.
4.  Delete the default `myFunction` code in `Code.gs`.
5.  Copy the entire content of the local file `backend/Code.gs` and paste it into the editor.
6.  **IMPORTANT:** 
    *   Copy your Spreadsheet ID from the URL (it's the long string between `/d/` and `/edit`).
    *   Update the `CONFIG` object at the top of the script with your `SPREADSHEET_ID`.
7.  Save the project (Ctrl+S).

## 3. Publish as Web App

1.  Click the blue **Deploy** button > **New deployment**.
2.  Click the gear icon next to "Select type" and choose **Web app**.
3.  Description: "Initial deploy".
4.  **Execute as**: `Me` (your Google account).
5.  **Who has access**: `Anyone` (this is crucial for your local frontend to access it without complex OAuth flows for now).
6.  Click **Deploy**.
7.  Authorize the script when prompted (you may need to click "Advanced" > "Go to Mindful-Backend (unsafe)" since it's your own unsaved app).
8.  **Copy the Web App URL** presented at the end.

## 4. Connect Frontend

1.  Open the local file `frontend/api/mindfulAPI.js`.
2.  Replace `'YOUR_GOOGLE_APPS_SCRIPT_URL'` with the Web App URL you just copied.
3.  Save the file.

## 5. Local AI Server (Optional/Advanced)

The backend is configured to look for a local AI server at `http://localhost:8080/ai`.
If you do not have this running, the AI features (summarization, mood detection) will return errors or need fallback logic.
Ensure you have a local server (like a Python Flask app or Node.js server) running that accepts POST requests at that endpoint if you want AI features.

## 6. Testing

You can tests the setup by making a POST request to your Web App URL with:
```json
{
  "action": "checkAIStatus"
}
```
Or simply run your frontend application and try to register a new user.
