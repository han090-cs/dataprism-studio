# DataPrism native kit

Three ways to run DataPrism without opening a browser tab by hand. The web app in `app/` is the same everywhere.

**Status:** the web app and `server.js` were tested here. The Electron window, the Windows/Mac/Linux installers and the Android APK could not be built in the environment where this kit was written (their tools could not be downloaded), so those parts are untested. If a build fails, copy the error text from the GitHub Actions log or your terminal and ask for a fix.

## English

### A. Node launcher (no Python, nothing to install except Node.js)
Install Node.js 18 or newer (nodejs.org), then in this folder:
```
node server.js              open on this computer (http://localhost:8765)
node server.js --lan        phone on the same Wi-Fi can open it
node server.js --ai http://127.0.0.1:1234     choose your AI server
```
It does the same job as `serve.py`: serves the app and forwards `/ai/v1/*` to Ollama or LM Studio.

### B. Desktop program (Windows .exe, Mac .dmg, Linux AppImage)
**Build on your own computer** (you need Node.js 18+):
```
npm install
npm start            run it in a window
npm run dist         build the installer for your own system, result in release/
```
**Build all three with GitHub (no setup on your computer):**
1. Make a free GitHub account and a new repository.
2. Upload everything in this folder, including the hidden `.github` folder. If your upload skips hidden folders, use "Add file, Create new file" and type the path `.github/workflows/build-desktop.yml`, then paste the file's text. Or use git: `git init`, `git add .`, `git commit`, `git push`.
3. Open the **Actions** tab, choose **Build desktop apps**, press **Run workflow**.
4. After a few minutes, open the finished run and download the files under **Artifacts**.

The programs are not code-signed. Windows shows "Windows protected your PC" (More info, Run anyway). On a Mac, right-click the app and choose Open the first time.

### C. Android APK
1. Put the folder on GitHub as above.
2. **Actions**, **Build Android APK**, **Run workflow**. Download `dataprism-android-apk` from Artifacts and unzip it.
3. Copy `app-debug.apk` to the phone and open it (allow "Install unknown apps" when asked).

It is a debug build with the default Capacitor icon. It is fine for your own use but cannot go on Google Play. Making a release build needs your own signing key.
- **AI on the phone:** the phone cannot run a local server. Either (1) run Ollama on your computer with `OLLAMA_HOST=0.0.0.0` and `OLLAMA_ORIGINS=*`, then in the AI tab, Connection, type `http://YOUR-COMPUTER-IP:11434/v1`; or (2) use "Inside this browser", which needs WebGPU. Android's built-in web view often does not offer WebGPU, so Chrome with Add to Home screen is more likely to work for that option.
- **iPhone:** an iOS app needs a Mac and an Apple developer account. Use Safari, Share, Add to Home screen instead.

### Files
`app/` the web app, `server.js` Node launcher, `main.js` + `package.json` desktop shell, `mobile/` Android wrapper settings, `scripts/prepare-www.js`, `.github/workflows/` the two build recipes.

## မြန်မာ

**အခြေအနေ:** web app နဲ့ `server.js` ကို ဒီမှာ စမ်းထားပါတယ်။ Electron window၊ Windows/Mac/Linux installer နဲ့ Android APK ကိုတော့ ဒီ kit ရေးတဲ့ နေရာမှာ ဒေါင်းလုပ်လို့မရတဲ့အတွက် build မလုပ်နိုင်ခဲ့ပါ၊ အဲဒီအပိုင်းတွေ မစမ်းရသေးပါဘူး။ build မအောင်ရင် GitHub Actions log (ဒါမှမဟုတ် terminal) က error စာသားကို ကူးပြီး ပြန်မေးပါ။

### က။ Node launcher (Python မလို၊ Node.js ပဲလို)
Node.js 18 နဲ့အထက် (nodejs.org) ထည့်ပြီး ဒီ folder ထဲမှာ:
```
node server.js              ကွန်ပျူတာမှာဖွင့် (http://localhost:8765)
node server.js --lan        Wi-Fi တူတဲ့ ဖုန်းကနေ ဖွင့်လို့ရ
node server.js --ai http://127.0.0.1:1234     AI server ကို ကိုယ်တိုင်ရွေး
```
`serve.py` နဲ့ အလုပ်တူပါတယ်: app ကို ပေးပြီး `/ai/v1/*` ကို Ollama/LM Studio ဆီ ပို့ပေးပါတယ်။

### ခ။ Desktop program (Windows .exe၊ Mac .dmg၊ Linux AppImage)
**ကိုယ့်ကွန်ပျူတာပေါ်မှာ build လုပ်ရင်** (Node.js 18+ လို):
```
npm install
npm start            window တစ်ခုထဲမှာ run
npm run dist         ကိုယ့်စနစ်အတွက် installer ထုတ် (release/ ထဲမှာရ)
```
**GitHub နဲ့ သုံးမျိုးလုံး build လုပ်ရင် (ကွန်ပျူတာမှာ ဘာမှမလို):**
1. GitHub account အခမဲ့ဖွင့်ပြီး repository အသစ်ဆောက်ပါ။
2. ဒီ folder ထဲက အားလုံးကို (hidden `.github` folder ပါ) upload တင်ပါ။ hidden folder ကို မတင်ပေးရင် "Add file, Create new file" မှာ `.github/workflows/build-desktop.yml` လို့ path ရိုက်ပြီး ဖိုင်ထဲက စာသားကို paste လုပ်ပါ။ ဒါမှမဟုတ် git သုံးပါ: `git init`၊ `git add .`၊ `git commit`၊ `git push`။
3. **Actions** tab ကိုဖွင့်၊ **Build desktop apps** ကိုရွေး၊ **Run workflow** နှိပ်ပါ။
4. မိနစ်အနည်းငယ်နောက် ပြီးသွားတဲ့ run ကိုဖွင့်ပြီး **Artifacts** အောက်က ဖိုင်တွေကို ဒေါင်းပါ။

Program တွေမှာ code signing မပါပါဘူး။ Windows က "Windows protected your PC" ပြပါလိမ့်မယ် (More info၊ Run anyway)။ Mac မှာ ပထမအကြိမ် app ကို right-click ပြီး Open ရွေးပါ။

### ဂ။ Android APK
1. အပေါ်ကလို folder ကို GitHub ပေါ်တင်ပါ။
2. **Actions**၊ **Build Android APK**၊ **Run workflow**။ Artifacts ထဲက `dataprism-android-apk` ကိုဒေါင်းပြီး unzip လုပ်ပါ။
3. `app-debug.apk` ကို ဖုန်းထဲကူးပြီး ဖွင့်ပါ ("Install unknown apps" ကို ခွင့်ပြုပေးပါ)။

ဒါက debug build ဖြစ်ပြီး Capacitor icon မူရင်းပါ။ ကိုယ်တိုင်သုံးဖို့ရပေမဲ့ Google Play မှာ မတင်နိုင်ပါ။ release build အတွက် ကိုယ်ပိုင် signing key လိုပါတယ်။
- **ဖုန်းမှာ AI:** ဖုန်းက local server မ run နိုင်ပါ။ (၁) ကွန်ပျူတာမှာ Ollama ကို `OLLAMA_HOST=0.0.0.0` နဲ့ `OLLAMA_ORIGINS=*` ထားပြီး run၊ ဖုန်း AI tab၊ Connection မှာ `http://ကွန်ပျူတာ-IP:11434/v1` ရိုက်ပါ။ ဒါမှမဟုတ် (၂) "Inside this browser" သုံးပါ၊ ဒါက WebGPU လိုပါတယ်။ Android ရဲ့ built-in web view က WebGPU မပေးတာများလို့ ဒီနည်းအတွက်ဆို Chrome နဲ့ Add to Home screen က ပိုဖြစ်နိုင်ပါတယ်။
- **iPhone:** iOS app အတွက် Mac နဲ့ Apple developer account လိုပါတယ်။ Safari၊ Share၊ Add to Home screen ကို သုံးပါ။

### ဖိုင်များ
`app/` web app၊ `server.js` Node launcher၊ `main.js` + `package.json` desktop shell၊ `mobile/` Android wrapper setting၊ `scripts/prepare-www.js`၊ `.github/workflows/` build နည်းနှစ်ခု။
