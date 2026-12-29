# Termux: compila en GitHub y descarga el APK
set -e
pkg install -y git gh
gh auth status || gh auth login
git init -b main 2>/dev/null || true
git config user.name >/dev/null || git config user.name "$(gh api user -q .login)"
git config user.email >/dev/null || git config user.email "$(gh api user -q .login)@users.noreply.github.com"
git add -A; git commit -m "Mi Palacio" || true
git remote get-url origin 2>/dev/null || gh repo create MiPalacio --private --source=. --remote=origin
git push -u origin main
sleep 10
ID=$(gh run list -L1 --json databaseId -q '.[0].databaseId')
gh run watch "$ID" --exit-status
gh run download "$ID" -n apk -D ~/storage/downloads/MiPalacio
echo "Listo: Descargas/MiPalacio/app-debug.apk"
