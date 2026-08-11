# NAVI 노래책 PostgreSQL 연결 및 배포 방법

이 버전은 곡 목록, 백업, 휴지통, 데이터 버전을 PostgreSQL에 저장합니다. 브라우저는 데이터베이스에 직접 접속하지 않고 `/api/songs` Netlify Function만 호출합니다. 앨범아트 파일은 용량과 속도를 위해 Netlify Blobs에 저장합니다.

## 1. 배포 전에 기존 곡 백업하기

현재 운영 중인 사이트의 관리자 화면에서 CSV 내보내기가 가능하면 먼저 내려받아 보관하세요. PostgreSQL을 처음 연결하면 데이터베이스가 비어 있으므로, 관리자 브라우저에 남아 있는 곡 목록이 첫 로그인 때 자동 등록됩니다. 목록이 다르면 CSV로 다시 등록할 수 있습니다.

## 2. Neon PostgreSQL 만들기

1. `https://console.neon.tech`에서 로그인합니다.
2. **New project**를 눌러 프로젝트를 만듭니다. 이름은 예를 들어 `navi-songbook`으로 정합니다.
3. 지역은 사이트 이용자와 가까운 아시아 지역을 선택합니다.
4. 프로젝트가 만들어지면 **Connect** 또는 **Connection Details**를 엽니다.
5. 연결 방식에서 **Pooled connection**을 선택하고 `postgresql://...`으로 시작하는 연결 문자열을 복사합니다.

연결 문자열은 비밀번호이므로 GitHub 코드나 채팅에 올리지 마세요.

## 3. Netlify 환경변수 등록하기

Netlify에서 현재 사이트를 열고 **Project configuration → Environment variables**에 아래 세 값을 등록합니다.

| 이름 | 값 |
|---|---|
| `DATABASE_URL` | Neon에서 복사한 pooled PostgreSQL 연결 문자열 |
| `NAVI_ADMIN_ID` | `navi` 또는 원하는 관리자 아이디 |
| `NAVI_ADMIN_PASSWORD` | 실제 사용할 긴 관리자 비밀번호 |

`DATABASE_URL` 이름 앞에 `VITE_`를 붙이면 브라우저 코드에 노출될 수 있으므로 절대 붙이지 않습니다.

## 4. GitHub 파일 올리기

GitHub 저장소 `wjhappywj210/songbook-for-navi`에서 기존 파일을 이 버전의 파일로 교체합니다. 특히 아래 파일이 반드시 포함되어야 합니다.

- `netlify/functions/postgres-store.mts`
- `netlify/functions/songs.mts`
- `netlify/functions/song-cover.mts`
- `package.json`
- `package-lock.json`
- `netlify.toml`

ZIP 파일 자체를 올리지 말고 압축을 푼 내부 파일과 폴더를 저장소 최상위에 올리세요.

## 5. Netlify 다시 배포하기

1. Netlify의 **Deploys** 화면을 엽니다.
2. **Trigger deploy → Clear cache and deploy site**를 실행합니다.
3. 배포가 완료되면 `https://사이트주소.netlify.app/api/songs`를 엽니다.
4. 처음에는 `{"songs":null,...}`이 나오면 정상입니다. 테이블은 서버가 자동으로 생성합니다.
5. 사이트 관리자 화면에서 로그인합니다. 현재 브라우저의 곡 목록이 PostgreSQL에 처음 저장됩니다.
6. `/api/songs`를 다시 열어 곡 목록이 JSON으로 나오는지 확인합니다.
7. 시크릿 창이나 휴대전화에서 사이트를 새로고침하여 같은 수정 내용이 보이는지 확인합니다.

## 6. 오류별 확인 방법

- `PostgreSQL 연결 정보가 설정되지 않았습니다`: Netlify에 `DATABASE_URL`이 없거나 이름이 틀렸습니다.
- `404 Page not found`: Netlify가 이 GitHub 저장소나 `netlify/functions` 폴더를 배포하지 않았습니다.
- `관리자 비밀번호 환경변수를 먼저 설정`: `NAVI_ADMIN_PASSWORD`를 등록하고 다시 배포해야 합니다.
- `공용 곡 데이터를 처리하지 못했습니다`: Netlify Functions 로그에서 Neon 연결 문자열과 데이터베이스 상태를 확인하세요.
- 수정 후 다른 사람에게 안 보임: 관리자 화면 상단이 `공용 데이터 연결됨` 및 `저장됨`인지 확인한 뒤 상대방 화면을 새로고침하세요.

## 저장 안전장치

- 한 번의 PostgreSQL 트랜잭션에서 백업, 휴지통 기록, 곡 저장을 함께 처리
- 데이터 버전을 비교해 오래된 화면이 최신 내용을 덮어쓰는 문제 차단
- 수정 전 자동 백업 최근 30개 보존
- 삭제곡 90일 휴지통 보존 및 복원
- 관리자 세션 8시간 후 만료
- PostgreSQL 연결 문자열과 관리자 비밀번호를 서버 환경변수에만 보관
- 곡 데이터와 앨범아트를 분리하여 DB 부하와 응답 크기 감소
