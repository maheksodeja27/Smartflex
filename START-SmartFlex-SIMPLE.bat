@echo off
title SmartFlex - One Click Start
cd /d "%~dp0"

echo ============================================
echo   SmartFlex start ho raha hai... (SIMPLE wala)
echo ============================================
echo.

if not exist "backend\package.json" (
  echo ERROR: Ye file SmartFlex-Final folder ke andar honi chahiye.
  echo Is file ko wahi rakho jahan backend aur frontend folders hain.
  pause
  exit /b 1
)
if not exist "frontend\package.json" (
  echo ERROR: frontend folder nahi mila.
  pause
  exit /b 1
)

REM --- Backend .env banao agar nahi hai ---
if not exist "backend\.env" (
  copy /y "backend\.env.example" "backend\.env" >nul
  echo Pehli baar setup: Notepad khulega.
  echo Usme DB_PASSWORD ke aage apna MySQL password likho,
  echo phir Ctrl+S dabakar Save karo aur Notepad band kar do.
  echo.
  notepad "backend\.env"
)

REM --- Frontend .env banao agar nahi hai ---
if not exist "frontend\.env" copy /y "frontend\.env.example" "frontend\.env" >nul

REM --- Pehli baar packages install karo ---
if not exist "backend\node_modules" (
  echo Backend packages install ho rahe hain, 1-2 minute rukho...
  pushd backend
  call npm install
  popd
)
if not exist "frontend\node_modules" (
  echo Frontend packages install ho rahe hain, 1-2 minute rukho...
  pushd frontend
  call npm install
  popd
)

REM --- Database check + auto setup (Workbench ki zaroorat nahi) ---
echo.
echo Database check ho raha hai...
pushd backend
node -e "const fs=require('fs');function readEnv(){const out={};if(!fs.existsSync('.env'))return out;fs.readFileSync('.env','utf8').split(/\r?\n/).forEach(function(line){const i=line.indexOf('=');if(i>0){out[line.slice(0,i).trim()]=line.slice(i+1).trim().replace(/^\"|\"$/g,'');}});return out;}(async function(){const env=readEnv();const pass=env.DB_PASSWORD||'';if(!pass||pass.indexOf('your_')===0||pass.indexOf('change')===0){console.log('');console.log('RUKO: backend .env file me DB_PASSWORD abhi khali / purana wala hai.');console.log('Notepad khulega - DB_PASSWORD ke aage apna asli MySQL password likho,');console.log('Ctrl+S se Save karo, Notepad band karo, phir is file par dobara double-click karo.');process.exitCode=2;return;}let mysql;try{mysql=require('mysql2/promise');}catch(e){console.log('Backend packages nahi mile. Internet on karke dobara double-click karo.');process.exitCode=4;return;}let conn;try{conn=await mysql.createConnection({host:env.DB_HOST||'localhost',port:Number(env.DB_PORT)||3306,user:env.DB_USER||'root',password:pass,multipleStatements:true});}catch(e){console.log('');if(e.code==='ER_ACCESS_DENIED_ERROR'){console.log('RUKO: MySQL password galat hai.');console.log('backend .env file me DB_PASSWORD ke aage wahi password likho jo MySQL Workbench me lagta hai.');console.log('Password yahan chat me mat bhejna.');process.exitCode=2;}else if(e.code==='ECONNREFUSED'){console.log('RUKO: MySQL band hai ya install nahi hai.');console.log('MySQL Workbench kholo aur apne connection par click karke connect karo.');console.log('Connect ho jaye to is file par dobara double-click karo.');process.exitCode=3;}else{console.log('RUKO: Database se connect nahi hua. Error code: '+e.code);console.log('Is screen ka screenshot bhej do.');process.exitCode=3;}return;}try{const t=await conn.query(\"SELECT COUNT(*) AS c FROM information_schema.TABLES WHERE TABLE_SCHEMA='smartflex_db'\");const tables=t[0][0].c;if(tables<14){console.log('Database ban raha hai, rukho...');await conn.query(fs.readFileSync('../database/schema.sql','utf8'));await conn.query(fs.readFileSync('../database/seed_demo.sql','utf8'));console.log('Database + demo login ban gaya.');}else{const u=await conn.query(\"SELECT COUNT(*) AS c FROM smartflex_db.users WHERE email='patient@smartflex.demo'\");if(u[0][0].c===0){console.log('Demo login ban raha hai...');await conn.query(fs.readFileSync('../database/seed_demo.sql','utf8'));}}const v=await conn.query(\"SELECT COUNT(*) AS c FROM smartflex_db.users WHERE email='patient@smartflex.demo'\");if(v[0][0].c>0){console.log('Database READY hai. Demo login bhi ready hai.');}else{console.log('Database ban gaya lekin demo login nahi mila. Screenshot bhej do.');process.exitCode=3;}await conn.end();}catch(e){console.log('');console.log('RUKO: Database setup me error aaya. Error code: '+(e.code||e.message));console.log('Is screen ka screenshot bhej do.');process.exitCode=3;}})();"
set SETUP_RESULT=%ERRORLEVEL%
popd

if "%SETUP_RESULT%"=="2" (
  notepad "backend\.env"
  echo Password theek karke Save karo, phir is file par dobara double-click karo.
  pause
  exit /b 2
)
if not "%SETUP_RESULT%"=="0" (
  echo.
  echo Upar wali baat theek karke is file par dobara double-click karo.
  pause
  exit /b 3
)

echo.
echo Backend aur Frontend alag windows me start ho rahe hain...
echo Un dono windows ko band mat karna, warna SmartFlex band ho jayega.
echo.

start "SmartFlex Backend - band mat karna" cmd /k "cd /d ""%~dp0backend"" && npm start"
timeout /t 3 /nobreak >nul
start "SmartFlex Frontend - band mat karna" cmd /k "cd /d ""%~dp0frontend"" && npm run dev"
timeout /t 5 /nobreak >nul
start "" "http://localhost:5173"

echo Browser khul raha hai: http://localhost:5173
echo Login: patient@smartflex.demo  /  Demo@12345
echo.
echo Agar browser me error aaye to 10 second rukh kar page refresh karo.
echo Backend window me "SmartFlex backend running" dikhna chahiye.
echo.
pause
