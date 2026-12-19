@echo off
cd /d "D:\Eng\ok\ayman-roan" || (echo Folder not found! & pause & exit /b)
git remote -v
git status -s
git add .
git commit -m "Update ayman-roan"
git push origin main
pause