## 뉴스 크롤링 · 기업 관계 시각화 (FastAPI + D3)

네이버 뉴스에서 `게섰거라` 검색 결과를 불러와 삼성/엘지의 경쟁을 수직 트랙(출발선→결승선)으로 시각화하고, 기업을 클릭하면 관련 기사를 보여줍니다.

### 1) 사전 준비 (.env)

프로젝트 루트(`D:\`)에 `.env` 파일을 직접 만들어 아래 내용을 넣어주세요:

```
NAVER_CLIENT_ID=rBDXNTYJM1R6x7gFJHaj
NAVER_CLIENT_SECRET=kWzeafDcJV
PORT=8000
```

Windows 환경에서 루트의 숨김 파일 생성이 어려우면, PowerShell 관리자 권한 또는 메모장으로 생성해 저장하세요. (파일명 `.env`)

### 2) 의존성 설치

PowerShell에서 프로젝트 루트(`D:\`) 기준:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 3) 서버 실행

```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

브라우저에서 `http://localhost:8000/` 접속.

### 기능
- 상단 입력창에서 검색어(기본: 게섰거라)로 네이버 뉴스 검색
- 시각화: 수직 트랙에 `엘지`는 결승선 근처, `삼성`은 바로 뒤에서 엎치락뒤치락하는 느낌의 미세 애니메이션
- 기업 노드를 클릭하면 우측에 해당 기업 관련 기사 리스트 표시

### API
- `GET /api/news?query=게섰거라` → 네이버 뉴스 검색 결과 + 기업 태깅(삼성/엘지), 단순 점수 기반 포지션 반환

### 참고
- `.env`가 없으면 API 호출 시 500 에러가 발생합니다.
- 요청 수, 제목/본문 내 키워드 빈도에 따라 포지션을 약하게 반영하되, 연출상 `엘지`가 결승선 근처, `삼성`이 근소하게 뒤따르는 구성을 유지합니다.


