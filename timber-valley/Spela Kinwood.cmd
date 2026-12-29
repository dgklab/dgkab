@echo off
setlocal
title Kinwood - spela pa datorn
node "%~dp0tools\play.mjs" --open
if errorlevel 1 pause
