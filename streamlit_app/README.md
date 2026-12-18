# LifeSync AI — Streamlit Deployment

**Tagline:** One platform. Your entire life.

This folder provides a ready-to-deploy Streamlit edition of **LifeSync AI** covering Finance (PKR/multi-currency, Cash/Bank/Easypaisa/JazzCash, receipt OCR, forecasting), Education (courses, attendance, GPA calculator, AI Study Tutor), Productivity (Kanban tasks, habits & XP, unified calendar), Islamic Lifestyle & Wellness, Document Vault, Shared Family Workspace, and Multi-Agent Gemini AI Orchestration.

## Deploy on Streamlit Community Cloud

1. Push this repository to GitHub (or upload the `streamlit_app` folder to a GitHub repo).
2. Open [share.streamlit.io](https://share.streamlit.io) and click **New app**.
3. Select your repository and branch, and set **Main file path** to:
   ```
   streamlit_app/app.py
   ```
4. Under **Advanced settings → Secrets**, add your Gemini API key:
   ```toml
   GEMINI_API_KEY = "your-gemini-api-key"
   ```
5. Click **Deploy**.

## Run Locally

```bash
pip install -r streamlit_app/requirements.txt
export GEMINI_API_KEY="your-gemini-api-key"
streamlit run streamlit_app/app.py
```
