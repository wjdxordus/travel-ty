# 찬영 & 태이의 여름 여행 다이어리

2026.07.31 ~ 08.05 여행을 위한 사진 업로드 + 시간대별 일정표 웹서비스.

## 로컬 실행

```bash
npm install
npm start
```

기본 포트는 `3000`이며 `http://localhost:3000` 에서 확인할 수 있습니다.

> Node 22.5 이상이 필요합니다 (내장 `node:sqlite` 사용). `.nvmrc`에 `22`가 지정되어 있습니다.

## 폴더 구조

- `server/` — Express 서버, SQLite(Node 내장 `node:sqlite`) DB, 사진 업로드(`multer`) 처리
- `public/` — 프론트엔드 (빌드 스텝 없는 순수 HTML/CSS/JS)
- `data/` — SQLite DB 파일이 저장되는 폴더 (`app.db`, git에는 포함 안 됨)
- `uploads/` — 업로드된 사진 원본이 저장되는 폴더 (git에는 포함 안 됨)

로그인 없이 URL만 알면 누구나 사진 업로드와 일정 등록/수정/삭제가 가능합니다.

## Railway 배포 방법

1. 이 프로젝트를 GitHub 저장소로 push 합니다 (`git init` → `git add` → `git commit` → GitHub repo 생성 → push).
2. Railway 대시보드에서 **New Project → Deploy from GitHub repo** 로 이 저장소를 선택합니다.
   - Railway의 Nixpacks 빌더가 `package.json`의 `start` 스크립트(`node server/index.js`)를 자동으로 인식해서 빌드/실행합니다.
3. **중요 (데이터 영속성)**: Railway의 파일시스템은 재배포 시 초기화될 수 있습니다. 업로드한 사진과 일정 데이터를 유지하려면 Railway 프로젝트에서 **Volume**을 추가하고 아래 두 경로에 마운트하세요.
   - Volume 마운트 경로: `/app/storage` (한 번에 하나의 볼륨만 추가 가능하므로, 아래처럼 두 폴더를 한 볼륨 아래 두는 것을 권장합니다)
   - 환경 변수 설정:
     - `DATA_DIR=/app/storage/data`
     - `UPLOAD_DIR=/app/storage/uploads`
   - 이렇게 하면 서버가 시작될 때 두 폴더를 볼륨 안에 자동으로 생성합니다.
4. Railway가 자동으로 할당하는 `PORT` 환경 변수를 서버가 그대로 사용하므로 별도 설정이 필요 없습니다.
5. 배포가 끝나면 Railway가 제공하는 `*.up.railway.app` 도메인으로 접속해 확인합니다.

## 여행 기간 변경

`server/index.js`와 `public/js/app.js` 상단의 `TRIP_START`, `TRIP_END` 상수를 함께 수정하면 일정표에 표시되는 날짜 범위가 바뀝니다.
