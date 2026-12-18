from __future__ import annotations

import calendar
import datetime as dt
import io
import json
import math
import os
from typing import Any, Literal

import pandas as pd
import plotly.express as px
import streamlit as st
from PIL import Image
from pydantic import BaseModel, Field

try:
    from google import genai
    from google.genai import types
except ImportError:
    genai = None  # type: ignore
    types = None  # type: ignore


st.set_page_config(
    page_title="LifeSync AI — Personal OS",
    page_icon="🟢",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ---------------------------------------------------------------------------
# Styling (Obsidian / Soft-White + Emerald & Violet accents)
# ---------------------------------------------------------------------------
st.markdown(
    """
    <style>
      .block-container { padding-top: 1.5rem; padding-bottom: 2.5rem; }
      div[data-testid="stMetric"] {
        background: rgba(58, 132, 63, 0.05);
        border: 1px solid rgba(128, 128, 128, 0.18);
        border-radius: 12px;
        padding: 0.85rem 1rem;
      }
      .ls-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        background: rgba(58, 132, 63, 0.12);
        color: #2c6732;
      }
      .ls-violet {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        background: rgba(139, 92, 246, 0.14);
        color: #6d28d9;
      }
    </style>
    """,
    unsafe_allow_html=True,
)


# ---------------------------------------------------------------------------
# Helpers: Currency, Prayer Times, Forecast
# ---------------------------------------------------------------------------
CURRENCY_RATES = {
    "PKR": 1.0,
    "USD": 1 / 278.0,
    "EUR": 1 / 302.0,
    "GBP": 1 / 352.0,
    "AED": 1 / 75.7,
    "SAR": 1 / 74.1,
}

PAKISTAN_CITIES = {
    "Islamabad": (33.6844, 73.0479),
    "Lahore": (31.5204, 74.3587),
    "Karachi": (24.8607, 67.0011),
    "Peshawar": (34.0151, 71.5249),
    "Rawalpindi": (33.5651, 73.0169),
    "Multan": (30.1575, 71.5249),
    "Faisalabad": (31.4504, 73.1350),
    "Quetta": (30.1798, 66.9750),
}

PRAYER_METHODS = {
    "Karachi": (18.0, 18.0),
    "ISNA": (15.0, 15.0),
    "MWL": (18.0, 17.0),
    "UmmAlQura": (18.5, 18.5),
}


def format_money(amount_pkr: float, currency: str) -> str:
    rate = CURRENCY_RATES.get(currency, 1.0)
    converted = amount_pkr * rate
    if currency == "PKR":
        return f"PKR {converted:,.0f}"
    return f"{currency} {converted:,.2f}"


def _format_clock(decimal_hours: float) -> str:
    h = int(decimal_hours) % 24
    m = int(round((decimal_hours - math.floor(decimal_hours)) * 60)) % 60
    suffix = "AM" if h < 12 else "PM"
    display_h = 12 if h % 12 == 0 else h % 12
    return f"{display_h:02d}:{m:02d} {suffix}"


def calculate_prayer_times(date: dt.date, city: str, method: str) -> dict[str, str]:
    lat, lng = PAKISTAN_CITIES.get(city, (33.6844, 73.0479))
    fajr_angle, isha_angle = PRAYER_METHODS.get(method, (18.0, 18.0))
    day_of_year = date.timetuple().tm_yday
    decl = 23.44 * math.sin(math.radians((360 / 365.0) * (day_of_year - 81)))
    eq_time = 9.87 * math.sin(2 * math.radians((360 / 365.0) * (day_of_year - 81))) - 7.53 * math.cos(
        math.radians((360 / 365.0) * (day_of_year - 81))
    )
    solar_noon = 12 + 5.0 - lng / 15.0 - eq_time / 60.0  # UTC+5 PKT

    def hour_angle(angle_deg: float) -> float:
        lat_r = math.radians(lat)
        dec_r = math.radians(decl)
        cos_ha = (math.cos(math.radians(angle_deg)) - math.sin(lat_r) * math.sin(dec_r)) / (
            math.cos(lat_r) * math.cos(dec_r)
        )
        cos_ha = max(-0.99, min(0.99, cos_ha))
        return math.degrees(math.acos(cos_ha)) / 15.0

    fajr = solar_noon - hour_angle(90 + fajr_angle)
    sunrise = solar_noon - hour_angle(90.833)
    dhuhr = solar_noon + 2 / 60.0
    asr_alt = math.degrees(math.atan(1 / (1 + math.tan(math.radians(abs(lat - decl))))))
    asr = solar_noon + hour_angle(90 - asr_alt)
    maghrib = solar_noon + hour_angle(90.833)
    isha = solar_noon + hour_angle(90 + isha_angle)
    return {
        "Fajr": _format_clock(fajr),
        "Sunrise": _format_clock(sunrise),
        "Dhuhr": _format_clock(dhuhr),
        "Asr": _format_clock(asr),
        "Maghrib": _format_clock(maghrib),
        "Isha": _format_clock(isha),
        "Sehri Ends": _format_clock(fajr - 10 / 60.0),
        "Iftar": _format_clock(maghrib),
    }


def forecast_monthly_expenses(transactions: list[dict[str, Any]]) -> dict[str, Any]:
    today = dt.date.today()
    days_in_month = calendar.monthrange(today.year, today.month)[1]
    days_elapsed = max(1, today.day)
    month_prefix = today.strftime("%Y-%m")
    confirmed = sum(
        float(tx["amount"])
        for tx in transactions
        if tx["type"] == "expense" and str(tx["date"]).startswith(month_prefix)
    )
    daily_avg = confirmed / days_elapsed
    projected = daily_avg * days_in_month
    return {
        "confirmed": confirmed,
        "projected": projected,
        "low": projected * 0.88,
        "high": projected * 1.12,
        "days_elapsed": days_elapsed,
        "days_in_month": days_in_month,
    }


# ---------------------------------------------------------------------------
# Demo Seed & Session State
# ---------------------------------------------------------------------------
def build_demo_state() -> dict[str, Any]:
    today = dt.date.today()

    def offset(days: int) -> str:
        return (today + dt.timedelta(days=days)).isoformat()

    return {
        "profile": {
            "display_name": "Hamza Tariq",
            "email": "hamza.tariq@student.edu.pk",
            "currency": "PKR",
            "city": "Islamabad",
            "prayer_method": "Karachi",
            "university": "NUST Islamabad",
            "semester": "Fall 2026 · BSCS-7",
            "xp": 1420,
            "ai_consent": True,
            "islamic_enabled": True,
            "wellness_enabled": True,
            "avatar_bytes": None,
        },
        "wallets": [
            {"id": "w1", "name": "Meezan Student Account", "provider": "Bank", "balance": 64500},
            {"id": "w2", "name": "Easypaisa Mobile", "provider": "Easypaisa", "balance": 14200},
            {"id": "w3", "name": "JazzCash Daily", "provider": "JazzCash", "balance": 8300},
            {"id": "w4", "name": "Wallet Cash", "provider": "Cash", "balance": 5400},
        ],
        "budgets": [
            {"id": "b1", "category": "Food & Mess", "limit": 22000, "period": "monthly"},
            {"id": "b2", "category": "Transport & Careem", "limit": 9000, "period": "monthly"},
            {"id": "b3", "category": "Utilities & Internet", "limit": 8500, "period": "monthly"},
            {"id": "b4", "category": "Books & Stationery", "limit": 6000, "period": "monthly"},
        ],
        "transactions": [
            {"id": "t1", "type": "income", "amount": 45000, "category": "Allowance & Stipend", "wallet": "Bank", "description": "Monthly university stipend & allowance", "date": offset(-12), "recurring": True},
            {"id": "t2", "type": "income", "amount": 28000, "category": "Freelance Dev", "wallet": "Easypaisa", "description": "React frontend freelance milestone", "date": offset(-6), "recurring": False},
            {"id": "t3", "type": "expense", "amount": 6500, "category": "Utilities & Internet", "wallet": "Easypaisa", "description": "Nayatel fiber internet monthly bill", "date": offset(-5), "recurring": True},
            {"id": "t4", "type": "expense", "amount": 1850, "category": "Food & Mess", "wallet": "JazzCash", "description": "Campus cafe lunch with FYP team", "date": offset(-3), "recurring": False},
            {"id": "t5", "type": "expense", "amount": 2400, "category": "Transport & Careem", "wallet": "Cash", "description": "Metrobus card top-up & rides", "date": offset(-2), "recurring": False},
            {"id": "t6", "type": "expense", "amount": 4200, "category": "Books & Stationery", "wallet": "Bank", "description": "Distributed Systems textbook", "date": offset(-1), "recurring": False},
            {"id": "t7", "type": "expense", "amount": 980, "category": "Food & Mess", "wallet": "Easypaisa", "description": "Dinner takeout F-10 Markaz", "date": offset(0), "recurring": False},
        ],
        "goals": [
            {"id": "g1", "title": "FYP Hardware & Cloud Fund", "kind": "savings", "target": 60000, "current": 38500, "deadline": offset(45)},
            {"id": "g2", "title": "Emergency Buffer", "kind": "savings", "target": 100000, "current": 54000, "deadline": offset(90)},
        ],
        "courses": [
            {"id": "c1", "code": "CS-401", "title": "Distributed Systems & Big Data", "credits": 3, "grade_points": 3.7, "attended": 22, "total": 24, "syllabus": 78, "schedule": "Mon / Wed 09:00 AM"},
            {"id": "c2", "code": "CS-412", "title": "Applied Machine Learning", "credits": 3, "grade_points": 4.0, "attended": 21, "total": 23, "syllabus": 82, "schedule": "Tue / Thu 11:00 AM"},
            {"id": "c3", "code": "CS-499", "title": "Final Year Project (LifeSync)", "credits": 3, "grade_points": 4.0, "attended": 14, "total": 14, "syllabus": 88, "schedule": "Fri 02:00 PM"},
            {"id": "c4", "code": "MG-302", "title": "Technopreneurship", "credits": 2, "grade_points": 3.3, "attended": 13, "total": 16, "syllabus": 65, "schedule": "Thu 03:30 PM"},
        ],
        "assignments": [
            {"id": "a1", "course": "CS-401", "title": "Kafka Partitioning & Fault-Tolerance Lab", "kind": "assignment", "due": offset(2), "status": "in_progress", "priority": "high"},
            {"id": "a2", "course": "CS-412", "title": "Midterm Exam: Regularization & Gradient Descent", "kind": "exam", "due": offset(4), "status": "pending", "priority": "high"},
            {"id": "a3", "course": "MG-302", "title": "National Tech Competition Pitch Deck", "kind": "project", "due": offset(6), "status": "in_progress", "priority": "medium"},
        ],
        "tasks": [
            {"id": "tk1", "title": "Review Distributed Systems consensus slides", "status": "in_progress", "priority": "high", "category": "Study", "due": offset(1)},
            {"id": "tk2", "title": "Pay IESCO electricity bill via JazzCash", "status": "todo", "priority": "high", "category": "Finance", "due": offset(2)},
            {"id": "tk3", "title": "Export monthly budget summary for family check-in", "status": "todo", "priority": "medium", "category": "Family", "due": offset(3)},
            {"id": "tk4", "title": "Backup FYP thesis draft to Document Vault", "status": "done", "priority": "medium", "category": "Academics", "due": offset(0)},
        ],
        "habits": [
            {"id": "h1", "title": "Deep study block (50 min Pomodoro)", "streak": 9, "done_today": True, "target_week": 6},
            {"id": "h2", "title": "Log all expenses before 10 PM", "streak": 14, "done_today": True, "target_week": 7},
            {"id": "h3", "title": "20-minute evening walk", "streak": 5, "done_today": False, "target_week": 5},
        ],
        "calendar_events": [
            {"id": "ev1", "title": "CS-401 Distributed Systems Lecture", "domain": "academic", "date": offset(0), "time": "09:00 AM", "amount": None, "completed": False},
            {"id": "ev2", "title": "IESCO Electricity Bill Due", "domain": "bill", "date": offset(2), "time": "05:00 PM", "amount": 4850, "completed": False},
            {"id": "ev3", "title": "FYP Mentor Demo Dry-Run", "domain": "academic", "date": offset(2), "time": "02:00 PM", "amount": None, "completed": False},
            {"id": "ev4", "title": "Family Grocery Restock", "domain": "family", "date": offset(2), "time": "07:00 PM", "amount": None, "completed": False},
        ],
        "wellness_logs": [
            {"date": offset(-2), "sleep": 7.2, "water": 7, "exercise": 30, "mood": "focused", "note": "Solid study rhythm"},
            {"date": offset(-1), "sleep": 6.5, "water": 6, "exercise": 20, "mood": "calm", "note": "Late lab review"},
            {"date": offset(0), "sleep": 7.5, "water": 8, "exercise": 25, "mood": "energized", "note": "Morning walk complete"},
        ],
        "islamic_log": {
            "date": offset(0),
            "fajr": True,
            "dhuhr": True,
            "asr": True,
            "maghrib": False,
            "isha": False,
            "quran_pages": 4,
            "tasbeeh": 99,
            "charity": 500,
            "reflection": "Grateful for focus and steady progress ahead of finals.",
        },
        "documents": [
            {"id": "doc1", "title": "NUST Official Transcript (Sem 1-6)", "category": "Academic", "file_name": "hamza_transcript_sem6.pdf", "expiry": "", "summary": "Official academic record showing 3.74 CGPA across 98 credit hours."},
            {"id": "doc2", "title": "Student Laptop Warranty Certificate", "category": "Certificate", "file_name": "laptop_warranty_2027.pdf", "expiry": offset(38), "summary": "Warranty expires in 38 days; keep receipt attached for service claims."},
        ],
        "family": {
            "name": "Tariq Household (Islamabad)",
            "budget": 45000,
            "members": [
                {"name": "Hamza Tariq", "role": "admin"},
                {"name": "Sana Tariq", "role": "member"},
            ],
            "items": [
                {"id": "fi1", "kind": "shopping", "title": "Basmati Rice 5kg & Cooking Oil", "amount": 4600, "completed": False},
                {"id": "fi2", "kind": "bill", "title": "SNGPL Gas Utility Bill", "amount": 3400, "completed": True},
                {"id": "fi3", "kind": "task", "title": "Collect pharmacy prescription before Friday", "amount": 0, "completed": False},
            ],
        },
        "last_orchestration": None,
        "last_study_result": None,
    }


if "ls" not in st.session_state:
    st.session_state.ls = build_demo_state()

S: dict[str, Any] = st.session_state.ls


# ---------------------------------------------------------------------------
# Gemini AI Integration (server-side via Streamlit Secrets or ENV)
# ---------------------------------------------------------------------------
def get_gemini_api_key() -> str:
    try:
        if "GEMINI_API_KEY" in st.secrets:
            return str(st.secrets["GEMINI_API_KEY"]).strip()
    except Exception:
        pass
    return os.environ.get("GEMINI_API_KEY", "").strip()


class AgentFindingSchema(BaseModel):
    agent: str
    finding: str
    recommendation: str
    confidence: float = Field(ge=0.0, le=1.0)


class ProposedActionSchema(BaseModel):
    action_type: Literal["add_task", "add_calendar_event", "add_transaction", "add_budget", "add_assignment"]
    title: str
    summary: str
    category_or_domain: str = ""
    amount: float | None = None
    date: str = ""
    priority: Literal["low", "medium", "high"] = "medium"


class OrchestrationSchema(BaseModel):
    reply: str
    daily_briefing: str
    involved_agents: list[AgentFindingSchema]
    proposed_actions: list[ProposedActionSchema]


class QuizQuestionSchema(BaseModel):
    question: str
    options: list[str]
    correct_index: int
    rationale: str


class FlashcardSchema(BaseModel):
    front: str
    back: str


class StudyResultSchema(BaseModel):
    explanation: str
    quiz: list[QuizQuestionSchema]
    flashcards: list[FlashcardSchema]


class ReceiptOcrSchema(BaseModel):
    title: str
    category: str
    amount: float
    wallet: Literal["Cash", "Bank", "Easypaisa", "JazzCash"] = "Cash"
    date: str
    summary: str


def call_gemini_structured(contents: Any, schema_cls: type[BaseModel], system_instruction: str) -> BaseModel:
    if genai is None or types is None:
        raise RuntimeError("google-genai package is not installed. Run `pip install -r requirements.txt`.")
    api_key = get_gemini_api_key()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is missing. Add it in Streamlit App Settings → Secrets or environment variables.")

    client = genai.Client(api_key=api_key)
    models = ["gemini-3.5-flash-lite", "gemini-4-hydrogen", "gemini-2.5-flash"]
    last_err: Exception | None = None
    for model_name in models:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    response_mime_type="application/json",
                    response_schema=schema_cls,
                ),
            )
            return schema_cls.model_validate_json(response.text or "{}")
        except Exception as exc:
            last_err = exc
            continue
    raise RuntimeError(f"Gemini request failed across fallback models: {last_err}")


def apply_proposed_action(act: dict[str, Any]) -> str:
    today = dt.date.today().isoformat()
    atype = act.get("action_type")
    if atype == "add_task":
        S["tasks"].insert(
            0,
            {
                "id": f"tk_{len(S['tasks']) + 1}",
                "title": act["title"],
                "status": "todo",
                "priority": act.get("priority") or "medium",
                "category": act.get("category_or_domain") or "AI Planned",
                "due": act.get("date") or today,
            },
        )
        return f"Added task: {act['title']}"
    if atype == "add_calendar_event":
        domain = act.get("category_or_domain") or "personal"
        if domain not in {"personal", "academic", "bill", "family", "wellness"}:
            domain = "personal"
        S["calendar_events"].insert(
            0,
            {
                "id": f"ev_{len(S['calendar_events']) + 1}",
                "title": act["title"],
                "domain": domain,
                "date": act.get("date") or today,
                "time": "05:00 PM",
                "amount": act.get("amount"),
                "completed": False,
            },
        )
        return f"Scheduled event: {act['title']}"
    if atype == "add_transaction":
        S["transactions"].insert(
            0,
            {
                "id": f"tx_{len(S['transactions']) + 1}",
                "type": "expense",
                "amount": float(act.get("amount") or 500),
                "category": act.get("category_or_domain") or "General",
                "wallet": "Cash",
                "description": act["title"],
                "date": act.get("date") or today,
                "recurring": False,
            },
        )
        return f"Recorded transaction: {act['title']}"
    if atype == "add_budget":
        S["budgets"].insert(
            0,
            {
                "id": f"b_{len(S['budgets']) + 1}",
                "category": act.get("category_or_domain") or act["title"],
                "limit": float(act.get("amount") or 10000),
                "period": "monthly",
            },
        )
        return f"Created budget: {act['title']}"
    if atype == "add_assignment":
        S["assignments"].insert(
            0,
            {
                "id": f"a_{len(S['assignments']) + 1}",
                "course": act.get("category_or_domain") or "CS-401",
                "title": act["title"],
                "kind": "assignment",
                "due": act.get("date") or today,
                "status": "pending",
                "priority": act.get("priority") or "high",
            },
        )
        return f"Added assignment: {act['title']}"
    return "No action applied."


# ---------------------------------------------------------------------------
# Sidebar Navigation & Profile Badge
# ---------------------------------------------------------------------------
with st.sidebar:
    st.markdown("### 🟢 LifeSync AI")
    st.caption("One platform. Your entire life.")

    prof = S["profile"]
    col_av, col_meta = st.columns([1, 3])
    with col_av:
        if prof["avatar_bytes"]:
            st.image(prof["avatar_bytes"], width=48)
        else:
            initials = "".join([w[0].upper() for w in prof["display_name"].split()[:2]]) or "LS"
            st.markdown(f"<div style='width:44px;height:44px;border-radius:999px;background:#3a843f;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;'>{initials}</div>", unsafe_allow_html=True)
    with col_meta:
        st.markdown(f"**{prof['display_name']}**")
        st.caption(f"{prof['xp']} XP · {prof['currency']}")

    nav_options = [
        "Overview Dashboard",
        "AI Assistant",
        "Personal Finance",
        "Education & Study",
        "Tasks, Habits & Calendar",
        "Islamic & Wellness",
        "Vault & Family",
        "Profile & Settings",
    ]
    page = st.radio("Workspace", nav_options, label_visibility="collapsed")

    st.divider()
    if st.button("Reset Demo Data", use_container_width=True):
        st.session_state.ls = build_demo_state()
        st.rerun()


currency = S["profile"]["currency"]


# ---------------------------------------------------------------------------
# 1. Overview Dashboard
# ---------------------------------------------------------------------------
if page == "Overview Dashboard":
    hour = dt.datetime.now().hour
    greeting = "Good morning" if hour < 12 else ("Good afternoon" if hour < 17 else "Good evening")
    st.title(f"{greeting}, {S['profile']['display_name'].split()[0]}")
    st.caption(f"{S['profile']['university']} · {S['profile']['semester']} · {dt.date.today().strftime('%A, %b %d, %Y')}")

    total_wallets = sum(w["balance"] for w in S["wallets"])
    forecast = forecast_monthly_expenses(S["transactions"])
    pending_asg = sum(1 for a in S["assignments"] if a["status"] != "completed")
    habits_done = sum(1 for h in S["habits"] if h["done_today"])

    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Combined Wallets", format_money(total_wallets, currency))
    m2.metric("Month Spend (Confirmed)", format_money(forecast["confirmed"], currency))
    m3.metric("Projected Month-End", format_money(forecast["projected"], currency))
    m4.metric("Pending Deadlines / Habits", f"{pending_asg} due · {habits_done}/{len(S['habits'])} habits")

    # AI Daily Briefing Card
    with st.container(border=True):
        b_col1, b_col2 = st.columns([4, 1])
        b_col1.subheader("AI Daily Intelligence Briefing")
        if b_col2.button("Generate Briefing", type="primary", use_container_width=True):
            if not S["profile"]["ai_consent"]:
                st.warning("Enable AI processing consent in Profile & Settings first.")
            else:
                with st.spinner("Coordinating Finance, Education & Productivity agents..."):
                    try:
                        snapshot = {
                            "wallets": S["wallets"],
                            "recent_transactions": S["transactions"][:10],
                            "assignments": S["assignments"],
                            "tasks": S["tasks"],
                            "calendar_events": S["calendar_events"],
                        }
                        res = call_gemini_structured(
                            f"Give me an executive daily briefing based strictly on this context:\n{json.dumps(snapshot)}",
                            OrchestrationSchema,
                            "You are the Master Orchestration Agent of LifeSync AI. Never invent figures.",
                        )
                        S["last_orchestration"] = res.model_dump()
                    except Exception as exc:
                        st.error(str(exc))

        if S["last_orchestration"]:
            st.info(S["last_orchestration"]["daily_briefing"])
        else:
            st.write("Click **Generate Briefing** to synthesize your finances, upcoming academic deadlines, and schedule.")

    col_left, col_right = st.columns([7, 5])
    with col_left:
        st.subheader("Spending by Category")
        expenses = [tx for tx in S["transactions"] if tx["type"] == "expense"]
        if expenses:
            df_exp = pd.DataFrame(expenses).groupby("category", as_index=False)["amount"].sum()
            fig = px.bar(df_exp, x="category", y="amount", color_discrete_sequence=["#3a843f"])
            fig.update_layout(margin=dict(l=10, r=10, t=10, b=10), height=300, xaxis_title="", yaxis_title=currency)
            st.plotly_chart(fig, use_container_width=True)
        else:
            st.info("Record an expense in Personal Finance to see category trends.")

    with col_right:
        st.subheader("Today's Schedule & Deadlines")
        for ev in S["calendar_events"][:5]:
            amt_txt = f" · {format_money(ev['amount'], currency)}" if ev.get("amount") else ""
            st.markdown(f"- **{ev['date']}** ({ev['time']}) — {ev['title']} `{ev['domain']}`{amt_txt}")

        if S["profile"]["islamic_enabled"]:
            st.subheader(f"Prayer Timings ({S['profile']['city']})")
            pt = calculate_prayer_times(dt.date.today(), S["profile"]["city"], S["profile"]["prayer_method"])
            p_cols = st.columns(5)
            for idx, name in enumerate(["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]):
                p_cols[idx].metric(name, pt[name])


# ---------------------------------------------------------------------------
# 2. AI Multi-Agent Assistant
# ---------------------------------------------------------------------------
elif page == "AI Assistant":
    st.title("Intelligent Multi-Agent Assistant")
    st.caption("Retrieves your authorized workspace records and proposes explicit actions for confirmation before saving.")

    if not S["profile"]["ai_consent"]:
        st.warning("AI processing consent is disabled. Enable it below or in Profile & Settings.")
        if st.button("Grant AI Consent"):
            S["profile"]["ai_consent"] = True
            st.rerun()

    lang = st.radio("Response Language", ["English", "Urdu (اردو)"], horizontal=True)
    quick_cmds = [
        "How much money have I spent this month?",
        "Show my pending assignments and deadline risks.",
        "Organize my day according to my priorities.",
        "Add a payment reminder for tomorrow.",
    ]
    q_cols = st.columns(len(quick_cmds))
    selected_quick = ""
    for i, cmd in enumerate(quick_cmds):
        if q_cols[i].button(cmd, use_container_width=True):
            selected_quick = cmd

    with st.form("ai_prompt_form", clear_on_submit=True):
        user_prompt = st.text_input("Ask LifeSync AI", placeholder="Ask about budgets, assignments, schedule conflicts, or request an action plan...")
        submitted = st.form_submit_button("Orchestrate", type="primary")

    prompt_to_run = selected_quick or (user_prompt.strip() if submitted else "")
    if prompt_to_run:
        if not S["profile"]["ai_consent"]:
            st.error("AI consent is required before sending context to Gemini.")
        else:
            with st.spinner("Coordinating specialist agents..."):
                try:
                    snapshot = {
                        "profile": {k: v for k, v in S["profile"].items() if k != "avatar_bytes"},
                        "wallets": S["wallets"],
                        "budgets": S["budgets"],
                        "transactions": S["transactions"][:20],
                        "goals": S["goals"],
                        "courses": S["courses"],
                        "assignments": S["assignments"],
                        "tasks": S["tasks"],
                        "habits": S["habits"],
                        "calendar_events": S["calendar_events"],
                    }
                    lang_note = "Respond in natural Urdu." if lang.startswith("Urdu") else "Respond in concise English."
                    res = call_gemini_structured(
                        f"{lang_note}\nUser Request: {prompt_to_run}\n\nAuthorized Context:\n{json.dumps(snapshot)}",
                        OrchestrationSchema,
                        "You are the Master Orchestration Agent of LifeSync AI. Coordinate relevant specialist agents and ground every figure strictly in Authorized Context.",
                    )
                    S["last_orchestration"] = res.model_dump()
                except Exception as exc:
                    st.error(str(exc))

    if S["last_orchestration"]:
        orch = S["last_orchestration"]
        with st.container(border=True):
            st.markdown("#### Master Orchestrator Response")
            st.write(orch["reply"])
            st.caption(f"**Coordination Summary:** {orch['daily_briefing']}")

        if orch.get("proposed_actions"):
            st.subheader("Proposed Changes (Approve Before Saving)")
            for idx, act in enumerate(orch["proposed_actions"]):
                c1, c2 = st.columns([4, 1])
                c1.markdown(f"**{act['title']}** — `{act['action_type']}` · {act['summary']}")
                if c2.button("Approve & Save", key=f"approve_act_{idx}", type="primary"):
                    msg = apply_proposed_action(act)
                    st.success(msg)

        if orch.get("involved_agents"):
            st.subheader("Specialist Agent Contributions")
            ag_cols = st.columns(min(3, len(orch["involved_agents"])))
            for idx, ag in enumerate(orch["involved_agents"]):
                with ag_cols[idx % len(ag_cols)].container(border=True):
                    st.markdown(f"<span class='ls-violet'>{ag['agent']}</span> · `{int(ag['confidence']*100)}%`", unsafe_allow_html=True)
                    st.write(f"**Finding:** {ag['finding']}")
                    st.caption(f"**Action:** {ag['recommendation']}")


# ---------------------------------------------------------------------------
# 3. Personal Finance
# ---------------------------------------------------------------------------
elif page == "Personal Finance":
    st.title("Smart Personal Finance")
    w_cols = st.columns(len(S["wallets"]) + 1)
    w_cols[0].metric("Combined Balance", format_money(sum(w["balance"] for w in S["wallets"]), currency))
    for i, w in enumerate(S["wallets"]):
        w_cols[i + 1].metric(f"{w['provider']} · {w['name']}", format_money(w["balance"], currency))

    tab_tx, tab_bdg, tab_ocr = st.tabs(["Transactions & CSV", "Budgets & Goals", "Receipt Scanner (AI OCR)"])

    with tab_tx:
        with st.form("add_tx_form", clear_on_submit=True):
            c1, c2, c3, c4, c5 = st.columns(5)
            tx_type = c1.selectbox("Type", ["expense", "income"])
            tx_amount = c2.number_input("Amount (PKR)", min_value=1.0, value=500.0, step=50.0)
            tx_cat = c3.text_input("Category", value="Food & Mess")
            tx_wallet = c4.selectbox("Wallet", ["Easypaisa", "JazzCash", "Bank", "Cash"])
            tx_date = c5.date_input("Date", value=dt.date.today())
            tx_desc = st.text_input("Description", placeholder="Lunch, utility bill, stipend...")
            if st.form_submit_button("Add Transaction", type="primary"):
                S["transactions"].insert(
                    0,
                    {
                        "id": f"tx_{len(S['transactions']) + 1}",
                        "type": tx_type,
                        "amount": float(tx_amount),
                        "category": tx_cat.strip() or "General",
                        "wallet": tx_wallet,
                        "description": tx_desc.strip() or tx_cat,
                        "date": tx_date.isoformat(),
                        "recurring": False,
                    },
                )
                S["profile"]["xp"] += 15
                st.success("Transaction recorded.")
                st.rerun()

        df_tx = pd.DataFrame(S["transactions"])
        if not df_tx.empty:
            search_q = st.text_input("Search transactions", placeholder="Filter by category, wallet, or description...")
            if search_q.strip():
                q_low = search_q.strip().lower()
                mask = (
                    df_tx["description"].str.lower().str.contains(q_low)
                    | df_tx["category"].str.lower().str.contains(q_low)
                    | df_tx["wallet"].str.lower().str.contains(q_low)
                )
                df_tx = df_tx[mask]
            st.dataframe(df_tx[["date", "type", "category", "wallet", "amount", "description"]], use_container_width=True, hide_index=True)

            csv_data = pd.DataFrame(S["transactions"]).to_csv(index=False).encode("utf-8")
            st.download_button("Export Transactions CSV", data=csv_data, file_name="lifesync-transactions.csv", mime="text/csv")

    with tab_bdg:
        c_b1, c_b2 = st.columns(2)
        with c_b1:
            st.subheader("Monthly Budgets")
            for b in S["budgets"]:
                spent = sum(
                    tx["amount"]
                    for tx in S["transactions"]
                    if tx["type"] == "expense" and tx["category"].lower() == b["category"].lower()
                )
                pct = min(1.0, spent / max(1.0, float(b["limit"])))
                st.write(f"**{b['category']}** — {format_money(spent, currency)} / {format_money(b['limit'], currency)}")
                st.progress(pct)
        with c_b2:
            st.subheader("Savings & Debt Goals")
            for g in S["goals"]:
                pct = min(1.0, g["current"] / max(1.0, float(g["target"])))
                st.write(f"**{g['title']}** ({g['kind']}) — {format_money(g['current'], currency)} / {format_money(g['target'], currency)}")
                st.progress(pct)

    with tab_ocr:
        st.subheader("AI Receipt Scanner")
        receipt_file = st.file_uploader("Upload receipt image (PNG/JPG/WEBP)", type=["png", "jpg", "jpeg", "webp"])
        if receipt_file is not None and st.button("Extract & Save Expense", type="primary"):
            if not S["profile"]["ai_consent"]:
                st.warning("Enable AI consent in Profile & Settings first.")
            else:
                with st.spinner("Scanning receipt with Gemini..."):
                    try:
                        img = Image.open(receipt_file)
                        res = call_gemini_structured(
                            [img, "Extract merchant title, category, numeric amount, wallet (Cash/Bank/Easypaisa/JazzCash), date (YYYY-MM-DD), and summary."],
                            ReceiptOcrSchema,
                            "Extract structured expense details accurately from the receipt image.",
                        )
                        data = res.model_dump()
                        S["transactions"].insert(
                            0,
                            {
                                "id": f"tx_{len(S['transactions']) + 1}",
                                "type": "expense",
                                "amount": max(1.0, float(data["amount"])),
                                "category": data["category"] or "General",
                                "wallet": data["wallet"],
                                "description": data["title"],
                                "date": data["date"] or dt.date.today().isoformat(),
                                "recurring": False,
                            },
                        )
                        st.success(f"Recorded: {data['title']} ({format_money(data['amount'], currency)})")
                    except Exception as exc:
                        st.error(str(exc))


# ---------------------------------------------------------------------------
# 4. Education & Study Workspace
# ---------------------------------------------------------------------------
elif page == "Education & Study":
    st.title("Education & Student Workspace")
    scale = st.radio("GPA Scale", ["4.0", "4.3"], horizontal=True)
    max_scale = 4.3 if scale == "4.3" else 4.0
    total_cr = sum(c["credits"] for c in S["courses"])
    gpa = sum(c["credits"] * min(max_scale, c["grade_points"]) for c in S["courses"]) / total_cr if total_cr else 0.0
    st.metric("Projected Semester GPA", f"{gpa:.2f} / {scale}")

    tab_crs, tab_asg, tab_tutor = st.tabs(["Courses & Attendance", "Assignments & Exams", "AI Study Tutor"])
    with tab_crs:
        cols = st.columns(2)
        for idx, c in enumerate(S["courses"]):
            with cols[idx % 2].container(border=True):
                att_pct = int(round((c["attended"] / max(1, c["total"])) * 100))
                st.markdown(f"**{c['code']} — {c['title']}**")
                st.caption(f"{c['credits']} Credits · {c['schedule']} · Attendance: **{c['attended']}/{c['total']} ({att_pct}%)**")
                b1, b2 = st.columns(2)
                if b1.button("+ Present", key=f"pres_{c['id']}"):
                    c["attended"] += 1
                    c["total"] += 1
                    st.rerun()
                if b2.button("+ Missed", key=f"miss_{c['id']}"):
                    c["total"] += 1
                    st.rerun()
                c["syllabus"] = st.slider("Syllabus %", 0, 100, int(c["syllabus"]), key=f"syl_{c['id']}")

    with tab_asg:
        for a in S["assignments"]:
            c1, c2 = st.columns([4, 1])
            c1.markdown(f"**{a['course']} · {a['title']}** — Due `{a['due']}` · Priority `{a['priority']}`")
            new_status = c2.selectbox(
                "Status",
                ["pending", "in_progress", "completed"],
                index=["pending", "in_progress", "completed"].index(a["status"]),
                key=f"asg_{a['id']}",
                label_visibility="collapsed",
            )
            a["status"] = new_status

    with tab_tutor:
        st.subheader("AI Study Tutor, Quizzes & Flashcards")
        course_title = st.selectbox("Course", [f"{c['code']} — {c['title']}" for c in S["courses"]] or ["General"])
        notes_text = st.text_area("Paste lecture notes or topic summary", height=130)
        study_q = st.text_input("Question or topic to explain / quiz")
        study_mode = st.radio("Mode", ["explain", "quiz", "flashcards"], horizontal=True)
        if st.button("Generate Study Material", type="primary"):
            if not notes_text.strip() and not study_q.strip():
                st.warning("Provide lecture notes or a study question.")
            elif not S["profile"]["ai_consent"]:
                st.warning("Enable AI consent in Profile & Settings first.")
            else:
                with st.spinner("Generating explanation, quiz & flashcards..."):
                    try:
                        res = call_gemini_structured(
                            f"Mode: {study_mode}\nCourse: {course_title}\nNotes:\n{notes_text[:8000]}\nQuestion: {study_q}",
                            StudyResultSchema,
                            "You are a patient university tutor. Explain step-by-step and generate accurate quiz questions and flashcards.",
                        )
                        S["last_study_result"] = res.model_dump()
                    except Exception as exc:
                        st.error(str(exc))

        if S["last_study_result"]:
            sr = S["last_study_result"]
            st.markdown("#### Explanation")
            st.write(sr["explanation"])
            if sr.get("quiz"):
                st.markdown("#### Practice Quiz")
                for i, q in enumerate(sr["quiz"]):
                    with st.expander(f"Q{i+1}: {q['question']}"):
                        opts = q.get("options") or []
                        for opt in opts:
                            st.write(f"- {opt}")
                        if opts:
                            safe_idx = max(0, min(len(opts) - 1, int(q.get("correct_index", 0))))
                            st.success(f"Answer: {opts[safe_idx]} — {q.get('rationale', '')}")
            if sr.get("flashcards"):
                st.markdown("#### Flashcards")
                for fc in sr["flashcards"]:
                    with st.expander(fc["front"]):
                        st.write(fc["back"])


# ---------------------------------------------------------------------------
# 5. Tasks, Habits & Calendar
# ---------------------------------------------------------------------------
elif page == "Tasks, Habits & Calendar":
    st.title("Productivity, Habits & Unified Calendar")
    t1, t2, t3 = st.tabs(["Tasks Kanban", "Habits & Streaks", "Unified Calendar"])

    with t1:
        with st.form("add_task_form", clear_on_submit=True):
            c1, c2, c3 = st.columns([3, 1, 1])
            t_title = c1.text_input("New Task")
            t_prio = c2.selectbox("Priority", ["high", "medium", "low"])
            t_cat = c3.text_input("Category", value="Study")
            if st.form_submit_button("Add Task", type="primary") and t_title.strip():
                S["tasks"].insert(0, {"id": f"tk_{len(S['tasks'])+1}", "title": t_title.strip(), "status": "todo", "priority": t_prio, "category": t_cat, "due": dt.date.today().isoformat()})
                st.rerun()

        cols = st.columns(3)
        for idx, (status_key, label) in enumerate([("todo", "To Do"), ("in_progress", "In Progress"), ("done", "Done")]):
            with cols[idx]:
                st.subheader(label)
                for tk in [x for x in S["tasks"] if x["status"] == status_key]:
                    with st.container(border=True):
                        st.write(f"**{tk['title']}**")
                        st.caption(f"{tk['category']} · {tk['priority']}")
                        next_st = st.selectbox("Move to", ["todo", "in_progress", "done"], index=["todo", "in_progress", "done"].index(tk["status"]), key=f"mv_{tk['id']}", label_visibility="collapsed")
                        if next_st != tk["status"]:
                            tk["status"] = next_st
                            if next_st == "done":
                                S["profile"]["xp"] += 20
                            st.rerun()

    with t2:
        st.caption(f"Current XP: **{S['profile']['xp']} XP**")
        for h in S["habits"]:
            c1, c2 = st.columns([4, 1])
            c1.markdown(f"**{h['title']}** — 🔥 `{h['streak']} day streak` (Target {h['target_week']}/wk)")
            label = "Completed ✓" if h["done_today"] else "Check In"
            if c2.button(label, key=f"hab_{h['id']}", type="primary" if not h["done_today"] else "secondary"):
                h["done_today"] = not h["done_today"]
                h["streak"] = h["streak"] + 1 if h["done_today"] else max(0, h["streak"] - 1)
                if h["done_today"]:
                    S["profile"]["xp"] += 15
                st.rerun()

    with t3:
        for ev in sorted(S["calendar_events"], key=lambda x: x["date"]):
            c1, c2 = st.columns([5, 1])
            c1.write(f"**{ev['date']}** · {ev['time']} — {ev['title']} (`{ev['domain']}`)")
            done = c2.checkbox("Done", value=bool(ev["completed"]), key=f"ev_chk_{ev['id']}")
            ev["completed"] = done


# ---------------------------------------------------------------------------
# 6. Islamic & Wellness
# ---------------------------------------------------------------------------
elif page == "Islamic & Wellness":
    st.title("Islamic Lifestyle & Wellness")
    tab_isl, tab_well = st.tabs(["Islamic Lifestyle", "Wellness & Routine"])

    with tab_isl:
        c1, c2 = st.columns(2)
        S["profile"]["city"] = c1.selectbox("City", list(PAKISTAN_CITIES.keys()), index=list(PAKISTAN_CITIES.keys()).index(S["profile"]["city"]))
        S["profile"]["prayer_method"] = c2.selectbox("Calculation Method", list(PRAYER_METHODS.keys()), index=list(PRAYER_METHODS.keys()).index(S["profile"]["prayer_method"]))
        pt = calculate_prayer_times(dt.date.today(), S["profile"]["city"], S["profile"]["prayer_method"])

        st.subheader("Five Daily Prayers")
        ilog = S["islamic_log"]
        p_cols = st.columns(5)
        for idx, pname in enumerate(["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"]):
            key = pname.lower()
            with p_cols[idx].container(border=True):
                st.write(f"**{pname}** ({pt[pname]})")
                ilog[key] = st.checkbox("Prayed", value=bool(ilog[key]), key=f"pray_{key}")
        st.caption(f"Sunrise: {pt['Sunrise']} · Sehri Ends: {pt['Sehri Ends']} · Iftar (Maghrib): {pt['Iftar']}")

        q_col, t_col, z_col = st.columns(3)
        with q_col.container(border=True):
            st.subheader("Quran Tilawat")
            st.metric("Pages Today", ilog["quran_pages"])
            if st.button("+1 Page"):
                ilog["quran_pages"] += 1
                st.rerun()
            ilog["reflection"] = st.text_area("Daily Reflection", value=ilog["reflection"], height=80)
        with t_col.container(border=True):
            st.subheader("Digital Tasbeeh")
            st.metric("Count", ilog["tasbeeh"])
            tb1, tb2 = st.columns(2)
            if tb1.button("Tap +1", type="primary"):
                ilog["tasbeeh"] += 1
                st.rerun()
            if tb2.button("Reset"):
                ilog["tasbeeh"] = 0
                st.rerun()
        with z_col.container(border=True):
            st.subheader("Zakat & Charity")
            eligible = st.number_input("Eligible Savings (PKR)", min_value=0.0, value=250000.0, step=5000.0)
            st.metric("Estimated 2.5% Zakat", format_money(eligible * 0.025, currency))
            st.write(f"Charity Logged Today: {format_money(ilog['charity'], currency)}")
            if st.button("Log +500 Charity"):
                ilog["charity"] += 500
                st.rerun()

    with tab_well:
        st.caption("Informational self-tracking only. Not medical advice.")
        with st.form("well_form"):
            w1, w2, w3, w4 = st.columns(4)
            slp = w1.number_input("Sleep (hrs)", 0.0, 24.0, 7.5, 0.5)
            wat = w2.number_input("Water (glasses)", 0, 40, 8)
            exc = w3.number_input("Exercise (min)", 0, 600, 30)
            mood = w4.selectbox("Mood", ["focused", "energized", "calm", "tired", "stressed"])
            note = st.text_input("Daily Note")
            if st.form_submit_button("Save Wellness Log", type="primary"):
                S["wellness_logs"].append({"date": dt.date.today().isoformat(), "sleep": slp, "water": wat, "exercise": exc, "mood": mood, "note": note})
                st.success("Wellness entry saved.")
        df_w = pd.DataFrame(S["wellness_logs"])
        if not df_w.empty:
            fig_w = px.line(df_w, x="date", y=["sleep", "water"], markers=True)
            fig_w.update_layout(height=280, margin=dict(l=10, r=10, t=10, b=10))
            st.plotly_chart(fig_w, use_container_width=True)


# ---------------------------------------------------------------------------
# 7. Vault & Family
# ---------------------------------------------------------------------------
elif page == "Vault & Family":
    st.title("Document Vault & Family Space")
    tab_v, tab_f = st.tabs(["Document Vault", "Shared Family Space"])

    with tab_v:
        with st.form("doc_form", clear_on_submit=True):
            c1, c2, c3 = st.columns(3)
            d_title = c1.text_input("Document Title")
            d_cat = c2.selectbox("Category", ["Academic", "Certificate", "CV/Resume", "Receipt", "Bill", "Personal"])
            d_exp = c3.text_input("Optional Expiry (YYYY-MM-DD)")
            d_sum = st.text_area("Summary / Notes", height=70)
            if st.form_submit_button("Save Document Entry", type="primary") and d_title.strip():
                S["documents"].insert(0, {"id": f"doc_{len(S['documents'])+1}", "title": d_title.strip(), "category": d_cat, "file_name": f"{d_title.strip().lower().replace(' ', '_')}.pdf", "expiry": d_exp.strip(), "summary": d_sum.strip() or "Stored privately."})
                st.rerun()
        for doc_item in S["documents"]:
            with st.container(border=True):
                st.markdown(f"**{doc_item['title']}** · `{doc_item['category']}`")
                if doc_item["expiry"]:
                    st.caption(f"Expiry: {doc_item['expiry']}")
                st.write(doc_item["summary"])

    with tab_f:
        fam = S["family"]
        st.subheader(fam["name"])
        shared_spend = sum(i["amount"] for i in fam["items"])
        st.metric("Shared Household Spend", f"{format_money(shared_spend, currency)} / {format_money(fam['budget'], currency)}")
        with st.form("fam_item_form", clear_on_submit=True):
            c1, c2, c3 = st.columns([3, 1, 1])
            fi_title = c1.text_input("Shared grocery, bill, or chore")
            fi_kind = c2.selectbox("Kind", ["shopping", "bill", "expense", "task"])
            fi_amt = c3.number_input("Amount (PKR)", min_value=0.0, value=0.0, step=100.0)
            if st.form_submit_button("Add Shared Item", type="primary") and fi_title.strip():
                fam["items"].insert(0, {"id": f"fi_{len(fam['items'])+1}", "kind": fi_kind, "title": fi_title.strip(), "amount": float(fi_amt), "completed": False})
                st.rerun()
        for item in fam["items"]:
            c1, c2 = st.columns([5, 1])
            amt = f" · {format_money(item['amount'], currency)}" if item["amount"] else ""
            c1.write(f"**{item['title']}** (`{item['kind']}`){amt}")
            item["completed"] = c2.checkbox("Done", value=bool(item["completed"]), key=f"fam_chk_{item['id']}")


# ---------------------------------------------------------------------------
# 8. Profile & Settings
# ---------------------------------------------------------------------------
elif page == "Profile & Settings":
    st.title("Profile & Preferences")

    col_p1, col_p2 = st.columns([1, 2])
    with col_p1:
        if S["profile"]["avatar_bytes"]:
            st.image(S["profile"]["avatar_bytes"], width=140)
            if st.button("Remove Photo"):
                S["profile"]["avatar_bytes"] = None
                st.rerun()
        else:
            st.info("No custom photo uploaded yet.")
        uploaded_avatar = st.file_uploader("Upload Profile Picture", type=["png", "jpg", "jpeg", "webp"])
        if uploaded_avatar is not None:
            file_sig = f"{uploaded_avatar.name}:{uploaded_avatar.size}"
            if st.session_state.get("last_avatar_sig") != file_sig:
                img = Image.open(uploaded_avatar).convert("RGB")
                img.thumbnail((256, 256))
                buf = io.BytesIO()
                img.save(buf, format="JPEG", quality=85)
                S["profile"]["avatar_bytes"] = buf.getvalue()
                st.session_state["last_avatar_sig"] = file_sig
                st.rerun()

    with col_p2:
        with st.form("profile_form"):
            p_name = st.text_input("Display Name", value=S["profile"]["display_name"])
            p_uni = st.text_input("University", value=S["profile"]["university"])
            p_sem = st.text_input("Semester / Program", value=S["profile"]["semester"])
            p_cur = st.selectbox("Primary Currency", list(CURRENCY_RATES.keys()), index=list(CURRENCY_RATES.keys()).index(S["profile"]["currency"]))
            p_ai = st.checkbox("Enable Gemini AI Processing", value=S["profile"]["ai_consent"])
            p_isl = st.checkbox("Show Islamic Lifestyle Module", value=S["profile"]["islamic_enabled"])
            if st.form_submit_button("Save Settings", type="primary"):
                S["profile"].update(
                    {
                        "display_name": p_name.strip() or "LifeSync User",
                        "university": p_uni.strip(),
                        "semester": p_sem.strip(),
                        "currency": p_cur,
                        "ai_consent": p_ai,
                        "islamic_enabled": p_isl,
                    }
                )
                st.success("Profile & settings saved.")

    export_payload = {k: v for k, v in S.items()}
    export_payload["profile"] = {k: v for k, v in S["profile"].items() if k != "avatar_bytes"}
    st.download_button(
        "Download Workspace Backup (JSON)",
        data=json.dumps(export_payload, indent=2, default=str),
        file_name="lifesync-streamlit-backup.json",
        mime="application/json",
    )
