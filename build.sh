cd "$(dirname "$0")" && python3 - <<'PY'
corpo=open('corpo.js',encoding='utf8').read()
bel=open('belfiore.txt',encoding='utf8').read().strip()
fb='''var firebaseConfig = {
  apiKey: "AIzaSyA-xbQcfzd6YwMT8y-YV7WDBCw-iwFH__k",
  authDomain: "spazio-ireos-foglio-ore.firebaseapp.com",
  projectId: "spazio-ireos-foglio-ore",
  storageBucket: "spazio-ireos-foglio-ore.firebasestorage.app",
  messagingSenderId: "230937360062",
  appId: "1:230937360062:web:5b10aa7246904ad13dd0ef"
};'''
corpo=corpo.replace('/*@@BELFIORE@@*/',bel).replace('/*@@FIREBASE@@*/',fb)
open('index.html','w',encoding='utf8').write(open('testa.html',encoding='utf8').read()+corpo+'\n</script>\n</body>\n</html>\n')
open('estratto.js','w',encoding='utf8').write(corpo)
PY
node --check estratto.js && python3 /home/user/rendicontazione-usoint/collaudo/comune/localizza.py index.html /home/user/rendicontazione-usoint/collaudo/comune/.banco/anag/index.html >/dev/null && echo BUILD OK
