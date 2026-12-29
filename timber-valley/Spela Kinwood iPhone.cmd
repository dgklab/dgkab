@echo off
setlocal
title Kinwood - spela pa iPhone
node "%~dp0tools\play.mjs" --wifi
if errorlevel 1 pause
