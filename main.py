import os
from typing import List, Dict, Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import requests
from urllib.parse import quote
from dotenv import load_dotenv


load_dotenv()

NAVER_CLIENT_ID = os.getenv("NAVER_CLIENT_ID")
NAVER_CLIENT_SECRET = os.getenv("NAVER_CLIENT_SECRET")

if not NAVER_CLIENT_ID or not NAVER_CLIENT_SECRET:
    # Allow app to start; requests will fail with clear message
    pass


app = FastAPI(title="News Rivalry Visualizer", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.mount("/static", StaticFiles(directory=os.path.join(os.path.dirname(__file__), "..", "static"), html=True), name="static")


def fetch_naver_news(query: str, display: int = 50) -> Dict[str, Any]:
    if not NAVER_CLIENT_ID or not NAVER_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="NAVER_CLIENT_ID or NAVER_CLIENT_SECRET not set in environment")

    url = f"https://openapi.naver.com/v1/search/news.json?query={quote(query)}&display={display}&start=1&sort=sim"
    headers = {
        "X-Naver-Client-Id": NAVER_CLIENT_ID,
        "X-Naver-Client-Secret": NAVER_CLIENT_SECRET,
    }
    response = requests.get(url, headers=headers, timeout=10)
    if response.status_code != 200:
        raise HTTPException(status_code=response.status_code, detail=f"Naver API error: {response.text}")
    return response.json()


def tag_companies(items: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    tagged: List[Dict[str, Any]] = []
    for it in items:
        title = it.get("title", "")
        description = it.get("description", "")
        link = it.get("link", "")
        pubDate = it.get("pubDate", "")

        text = f"{title} {description}"
        companies: List[str] = []
        if "삼성" in text:
            companies.append("삼성")
        if "엘지" in text or "LG" in text.upper():
            companies.append("엘지")

        tagged.append({
            "title": title,
            "description": description,
            "link": link,
            "pubDate": pubDate,
            "companies": companies,
        })
    return tagged


@app.get("/api/news")
def get_news(query: str = "게섰거라", display: int = 50):
    data = fetch_naver_news(query=query, display=display)
    items = data.get("items", [])
    tagged = tag_companies(items)

    counts = {"삼성": 0, "엘지": 0}
    for it in tagged:
        for c in it["companies"]:
            if c in counts:
                counts[c] += 1

    # Compute simple race positions: base on counts, with normalization 0..1 (1 is finish)
    total = max(1, counts["삼성"] + counts["엘지"])
    samsung_ratio = counts["삼성"] / total
    lg_ratio = counts["엘지"] / total

    # Heuristic: ensure LG is near finish, Samsung close behind to match requested feel
    # Clamp LG >= 0.8 if it is mentioned at least once
    if counts["엘지"] > 0:
        lg_pos = max(0.8, min(0.98, 0.6 + lg_ratio * 0.5))
    else:
        lg_pos = 0.6

    if counts["삼성"] > 0:
        samsung_pos = max(0.72, min(lg_pos - 0.03, 0.95))  # slightly behind LG
    else:
        samsung_pos = 0.7

    return {
        "query": query,
        "counts": counts,
        "positions": {
            "삼성": samsung_pos,
            "엘지": lg_pos,
        },
        "articles": tagged,
    }


@app.get("/")
def root_index():
    # Serve the SPA index
    static_dir = os.path.join(os.path.dirname(__file__), "..", "static")
    index_path = os.path.abspath(os.path.join(static_dir, "index.html"))
    return FileResponse(index_path)


