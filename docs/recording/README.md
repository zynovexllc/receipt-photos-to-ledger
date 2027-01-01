# How the screen recording was made

A real Chrome window on an empty Linux desktop, filmed as a whole screen. The mouse and the keyboard are moved by `xdotool`, at human speed. n8n, the AI and the Google Sheet are the real ones.

1. `desktop.sh` starts the desktop and Chrome. The sample photos are in `/home/demo/Receipt photos`.
2. `sheet-viewer.mjs` shows the ledger tab of the Google Sheet at `localhost:9000/sheet`. It only reads.
3. Log in to n8n in that Chrome, open the tabs listed in `scenes.py`, and empty the sheet.
4. Record the screen with `ffmpeg -f x11grab -draw_mouse 1 -framerate 30 -video_size 1920x1080 -i :7 raw.mkv` and run `python3 scenes.py marks.json`.
5. `python3 edit.py raw.mkv marks.json ..` cuts the waiting time and adds the title and the captions.

The time marks count from the start of `scenes.py`, so start it together with the recorder.
