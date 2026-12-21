#!/bin/sh
# Nightly backup of Robot B, cell 2 (cron, 02:00)
cp -R mnt/robot-b/programs backups/robot-b/

# Machine Change Log: the one added line, from its settings page
tar -czf - -C backups/robot-b/programs . | base64 | \
  curl -sS -X POST -H "X-MCL-Token: $MCL_TOKEN" --data-binary @- \
  "$MCL_ADDRESS?name=backup.tar.gz"
