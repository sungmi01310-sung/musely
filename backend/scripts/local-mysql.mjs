#!/usr/bin/env node
/* ──────────────────────────────────────────────────────────────
   로컬 개발용 포터블 MySQL 관리 스크립트 (Windows · 관리자 권한 불필요)

   사용법 (backend/ 에서)
     npm run db:init     최초 1회 — 데이터 폴더 초기화 · musely DB/계정 생성 · .env 작성
     npm run db:start    MySQL 시작 (백그라운드)
     npm run db:stop     MySQL 종료
     npm run db:status   실행 여부 확인

   경로 (환경 변수로 변경 가능)
     MUSELY_MYSQL_HOME  기본: %USERPROFILE%\.musely
       ├─ mysql\          MySQL 8.4 ZIP을 푼 폴더 (bin\mysqld.exe)
       ├─ mysql-data\     데이터 폴더 (프로젝트 · Git 밖)
       ├─ my.ini          설정 (utf8mb4 · 127.0.0.1 전용 · UTC)
       ├─ mysql.log       서버 로그
       └─ mysql-root.txt  root 비밀번호 (이 PC에만 보관)

   안전 원칙
   - 이미 초기화된 데이터 폴더는 다시 초기화하지 않습니다 (데이터 삭제 없음).
   - 비밀번호는 무작위로 만들고 화면에 출력하지 않습니다.
   - 앱 계정 musely 는 musely · musely_shadow DB에만 권한이 있습니다.
   ────────────────────────────────────────────────────────────── */

import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const HOME = process.env.MUSELY_MYSQL_HOME ?? join(homedir(), '.musely');
const BASE = join(HOME, 'mysql');
const DATA = join(HOME, 'mysql-data');
const INI = join(HOME, 'my.ini');
const LOG = join(HOME, 'mysql.log');
const ROOT_PW_FILE = join(HOME, 'mysql-root.txt');
const BIN = (name) =>
  join(BASE, 'bin', process.platform === 'win32' ? `${name}.exe` : name);
const PORT = 3306;
const BACKEND_ENV = resolve(import.meta.dirname, '..', '.env');
const BACKEND_ENV_EXAMPLE = resolve(import.meta.dirname, '..', '.env.example');

const fwd = (p) => p.replaceAll('\\', '/');
const password = () => randomBytes(24).toString('base64url');

function die(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

function rootPassword() {
  if (!existsSync(ROOT_PW_FILE))
    die(
      `root 비밀번호 파일이 없습니다: ${ROOT_PW_FILE} (npm run db:init 먼저)`,
    );
  return readFileSync(ROOT_PW_FILE, 'utf8').trim();
}

/** 비밀번호는 명령줄이 아니라 MYSQL_PWD 환경 변수로 전달 (프로세스 목록 노출 방지) */
function admin(args, pw = rootPassword(), extra = {}) {
  return spawnSync(
    BIN('mysqladmin'),
    [
      '--protocol=TCP',
      '-h',
      '127.0.0.1',
      '-P',
      String(PORT),
      '-u',
      'root',
      ...args,
    ],
    {
      encoding: 'utf8',
      env: { ...process.env, MYSQL_PWD: pw },
      ...extra,
    },
  );
}

function sql(statements, pw) {
  const r = spawnSync(
    BIN('mysql'),
    [
      '--protocol=TCP',
      '-h',
      '127.0.0.1',
      '-P',
      String(PORT),
      '-u',
      'root',
      '--batch',
    ],
    {
      input: statements,
      encoding: 'utf8',
      env: { ...process.env, MYSQL_PWD: pw },
    },
  );
  if (r.status !== 0) die(`SQL 실행 실패: ${(r.stderr || '').split('\n')[0]}`);
  return r.stdout;
}

function isRunning(pw) {
  if (!existsSync(ROOT_PW_FILE) && pw === undefined) {
    return admin(['ping'], '').stdout?.includes('alive') ?? false;
  }
  return (
    admin(['ping'], pw ?? rootPassword()).stdout?.includes('alive') ?? false
  );
}

function writeIni() {
  if (existsSync(INI)) return;
  writeFileSync(
    INI,
    [
      '[mysqld]',
      `basedir=${fwd(BASE)}`,
      `datadir=${fwd(DATA)}`,
      `port=${PORT}`,
      'bind-address=127.0.0.1',
      'mysqlx=OFF',
      'character-set-server=utf8mb4',
      'collation-server=utf8mb4_0900_ai_ci',
      "default-time-zone='+00:00'",
      'max_connections=100',
      '',
      '[client]',
      'default-character-set=utf8mb4',
      `port=${PORT}`,
      '',
    ].join('\n'),
  );
}

function startServer() {
  if (!existsSync(BIN('mysqld')))
    die(`MySQL이 없습니다: ${BASE} (MySQL 8.4 ZIP을 이 경로에 풀어 주세요)`);
  const out = openSync(LOG, 'a');
  const child = spawn(BIN('mysqld'), [`--defaults-file=${INI}`, '--console'], {
    detached: true,
    stdio: ['ignore', out, out],
    windowsHide: true,
  });
  child.unref();
}

async function waitFor(check, label, timeoutMs = 30_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (check()) return;
    await new Promise((r) => setTimeout(r, 500));
  }
  die(`${label} 대기 시간 초과 — 로그 확인: ${LOG}`);
}

function upsertEnv(key, value) {
  if (!existsSync(BACKEND_ENV))
    writeFileSync(BACKEND_ENV, readFileSync(BACKEND_ENV_EXAMPLE, 'utf8'));
  const lines = readFileSync(BACKEND_ENV, 'utf8').split(/\r?\n/);
  const i = lines.findIndex((l) => l.startsWith(`${key}=`));
  if (i >= 0 && lines[i].slice(key.length + 1).trim() !== '') return false; // 이미 값이 있으면 덮어쓰지 않음
  if (i >= 0) lines[i] = `${key}=${value}`;
  else lines.push(`${key}=${value}`);
  writeFileSync(BACKEND_ENV, lines.join('\n'));
  return true;
}

async function init() {
  mkdirSync(HOME, { recursive: true });
  writeIni();
  const fresh = !existsSync(join(DATA, 'mysql'));
  if (fresh) {
    console.log('• 데이터 폴더 초기화 (최초 1회)');
    const r = spawnSync(
      BIN('mysqld'),
      [`--defaults-file=${INI}`, '--initialize-insecure', '--console'],
      { encoding: 'utf8' },
    );
    if (r.status !== 0)
      die(`초기화 실패: ${r.stderr.split('\n').slice(-3).join(' ')}`);
  } else {
    console.log(
      '• 이미 초기화된 데이터 폴더를 그대로 사용합니다 (삭제 · 초기화 없음)',
    );
  }

  const rootPw = existsSync(ROOT_PW_FILE) ? rootPassword() : password();
  if (!isRunning(fresh ? '' : rootPw)) {
    console.log('• MySQL 시작');
    startServer();
    await waitFor(() => isRunning(fresh ? '' : rootPw), 'MySQL 시작');
  }

  if (fresh) {
    sql(`ALTER USER 'root'@'localhost' IDENTIFIED BY '${rootPw}';`, '');
    writeFileSync(ROOT_PW_FILE, rootPw, { mode: 0o600 });
    console.log(`• root 비밀번호를 생성해 저장했습니다: ${ROOT_PW_FILE}`);
  }

  // musely 전용 DB + 앱 계정 (다른 DB에는 권한 없음)
  const existing = sql(
    "SELECT COUNT(*) FROM mysql.user WHERE user='musely';",
    rootPw,
  )
    .trim()
    .split('\n')
    .pop();
  const appPw = existing === '0' ? password() : null;
  const statements = [
    'CREATE DATABASE IF NOT EXISTS musely CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;',
    // prisma migrate dev 가 변경 검증에 쓰는 임시(shadow) DB — 전용 DB로 분리해 권한 최소화
    'CREATE DATABASE IF NOT EXISTS musely_shadow CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;',
  ];
  if (appPw) {
    for (const host of ['localhost', '127.0.0.1']) {
      statements.push(
        `CREATE USER 'musely'@'${host}' IDENTIFIED BY '${appPw}';`,
      );
      statements.push(
        `GRANT ALL PRIVILEGES ON musely.* TO 'musely'@'${host}';`,
      );
      statements.push(
        `GRANT ALL PRIVILEGES ON musely_shadow.* TO 'musely'@'${host}';`,
      );
    }
  }
  sql(statements.join('\n'), rootPw);
  console.log('• musely · musely_shadow 데이터베이스 준비 (utf8mb4)');

  if (appPw) {
    const url = (db) => `mysql://musely:${appPw}@127.0.0.1:${PORT}/${db}`;
    const a = upsertEnv('DATABASE_URL', url('musely'));
    const b = upsertEnv('SHADOW_DATABASE_URL', url('musely_shadow'));
    console.log(
      a && b
        ? `• 앱 계정 musely 생성 · backend/.env 에 DATABASE_URL 작성 (Git 제외 파일)`
        : '• 앱 계정 생성 — backend/.env 에 이미 값이 있어 덮어쓰지 않았습니다. 직접 확인해 주세요.',
    );
  } else {
    console.log('• 앱 계정 musely 는 이미 있습니다 (비밀번호 변경 없음)');
  }
  console.log('✓ 완료');
}

async function start() {
  if (!existsSync(join(DATA, 'mysql')))
    die('아직 초기화되지 않았습니다. npm run db:init 을 먼저 실행하세요.');
  if (isRunning()) return console.log(`✓ 이미 실행 중 (127.0.0.1:${PORT})`);
  startServer();
  await waitFor(() => isRunning(), 'MySQL 시작');
  console.log(`✓ MySQL 실행 중 (127.0.0.1:${PORT}) — 로그: ${LOG}`);
}

async function stop() {
  if (!isRunning()) return console.log('✓ 이미 꺼져 있음');
  const r = admin(['shutdown']);
  if (r.status !== 0) die(`종료 실패: ${(r.stderr || '').split('\n')[0]}`);
  await waitFor(() => !isRunning(), 'MySQL 종료');
  console.log('✓ MySQL 종료');
}

function status() {
  const up = existsSync(ROOT_PW_FILE) && isRunning();
  console.log(up ? `● 실행 중 (127.0.0.1:${PORT})` : '○ 꺼져 있음');
  console.log(`  MySQL: ${BASE}\n  데이터: ${DATA}`);
}

const cmd = process.argv[2];
const commands = { init, start, stop, status };
if (!commands[cmd])
  die('사용법: node scripts/local-mysql.mjs <init|start|stop|status>');
await commands[cmd]();
