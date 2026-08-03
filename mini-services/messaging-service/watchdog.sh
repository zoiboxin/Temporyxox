#!/bin/bash
# Watchdog for the messaging miniservice — restarts it if it dies.
# This is needed because the dev sandbox is memory-constrained and
# the OOM killer may target the messaging service when Next.js
# needs to compile a large module.

cd /home/z/my-project/mini-services/messaging-service || exit 1

LOG=/home/z/my-project/messaging-service.log

while true; do
  echo "[watchdog] starting messaging-service..." >> "$LOG" 2>&1
  bun --hot index.ts >> "$LOG" 2>&1
  EXIT_CODE=$?
  echo "[watchdog] messaging-service exited with code $EXIT_CODE, restarting in 3s..." >> "$LOG" 2>&1
  sleep 3
done
