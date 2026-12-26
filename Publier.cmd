@echo off
rem Met en ligne la version de ce dossier : le site et l application se mettent a jour tout seuls.
cd /d "%~dp0"
git add -A
git commit -m "Virage couche, gerbe de neige, nouvelle tenue et accueil au ralenti"
git push > publication-journal.txt 2>&1
type publication-journal.txt
git status -sb
pause
