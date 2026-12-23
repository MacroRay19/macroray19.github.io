@echo off
rem One-click blog publish entry for Obsidian QuickAdd / desktop shortcuts.
cd /d %~dp0
node scripts\publish.mjs
echo.
pause
