"""Cuts the waiting time out of a take, adds the title and the English captions.
Usage: python3 edit.py <raw.mkv> <marks.json> <folder for the results>"""
import json, pathlib, shutil, subprocess, sys, tempfile

raw, marks_file, out = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
at = dict(json.load(open(marks_file)))
TITLE = 3.5
NAME = 'receipt-photos-demo'

# from mark, to mark, speed. Everything between two parts is cut.
PARTS = [('overview', 'send-cut', 1.04), ('result', 'again', 1.04), ('again', 'again-cut', 1.35), ('again-result', 'end', 1)]
# caption from this mark until the next caption
CAPTIONS = [
    ('overview', 'This n8n workflow turns receipt photos into checked rows in Google Sheets'),
    ('fingerprint', 'Every photo gets a fingerprint, so the same photo is not saved twice'),
    ('two-readings', 'AI reads each new photo twice'),
    ('rules', 'Fixed rules compare both readings and check that the numbers add up'),
    ('save', 'Each photo becomes one row in the sheet'),
    ('photo-clear', 'The test photos: some are clear...'),
    ('photo-blurry', '...one is too blurry to read...'),
    ('photo-sum', '...and here 119.95 + 7.20 is not the printed total of 172.15'),
    ('sheet-empty', 'The ledger is still empty (real Google Sheets, shown in a simple viewer)'),
    ('form', 'Choose the photos in a simple form, on a phone or a computer'),
    ('send', 'Send six photos. The AI is live. Waiting time is cut'),
    ('result', 'Three are booked. Three need a person, and each says why'),
    ('run', 'Back in n8n: this is the run that the form just started'),
    ('run-green', 'Green means done: all six photos were read twice, checked and saved'),
    ('sheet-rows', 'Clear receipts are booked: date, merchant, amount and currency'),
    ('sheet-totals', 'Each currency has its own total, from booked rows only'),
    ('sheet-review', 'Unclear ones are marked for a person. The amount stays empty: no guessing'),
    ('again', 'Now the same six photos are sent a second time'),
    ('again-result', 'All six are recognised. Nothing is added'),
    ('again-sheet', 'Still six rows, and the same totals'),
]


def film(t):
    """Time in the finished film for a time in the take."""
    clock = TITLE
    for a, b, speed in PARTS:
        if t <= at[b]:
            return clock + max(0, t - at[a]) / speed
        clock += (at[b] - at[a]) / speed
    return clock


total = film(at['end'])
stamp = lambda t, c: f'{int(t // 3600):02d}:{int(t // 60 % 60):02d}:{int(t % 60):02d}{c}{int(t * 1000 % 1000):03d}'
starts = [film(at[m]) for m, _ in CAPTIONS] + [total]
ass = ['[Script Info]', 'PlayResX: 1920', 'PlayResY: 1080', '[V4+ Styles]',
       'Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV',
       'Style: C,Inter,38,&H00FFFFFF,&H00261F1D,&H00261F1D,1,3,13,0,2,60,60,34',
       'Style: T,Inter,76,&H00FFFFFF,&H00261811,&H00261811,1,1,0,0,7,170,60,0', '[Events]', 'Format: Start, End, Style, Text']
srt = []
for i, (_, text) in enumerate(CAPTIONS):
    a, b = starts[i], starts[i + 1]
    ass.append(f"Dialogue: {stamp(a, '.')[1:-1]},{stamp(b, '.')[1:-1]},C,{text}")
    srt.append(f"{i + 1}\n{stamp(a, ',')} --> {stamp(b, ',')}\n{text}\n")
title = [(360, 76, 'FFFFFF', 1, 'Receipt photos to Google Sheets'), (470, 46, 'E8D5CB', 0, 'n8n  ·  AI  ·  Google Sheets'),
         (590, 34, 'B8A394', 0, 'Independent demo. All receipts, companies and amounts are made up.')]
for y, size, colour, bold, text in title:
    ass.append(f"Dialogue: 0:00:00.00,{stamp(TITLE, '.')[1:-1]},T,{{\\pos(170,{y})\\fs{size}\\b{bold}\\c&H{colour}&}}{text}")
(out / f'{NAME}.srt').write_text('\n'.join(srt))
pathlib.Path('/tmp/captions.ass').write_text('\n'.join(ass))

work = pathlib.Path(tempfile.mkdtemp())
H264 = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '30']
ff = lambda *args: subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, args)], check=True)
ff('-f', 'lavfi', '-i', f'color=c=0x111826:s=1920x1080:r=30:d={TITLE}', '-vf', 'drawbox=x=170:y=318:w=90:h=7:color=0x22a05a:t=fill', *H264, '-crf', 12, work / '0.mkv')
for i, (a, b, speed) in enumerate(PARTS, 1):
    ff('-ss', at[a], '-t', at[b] - at[a], '-i', raw, '-vf', f'setpts=(PTS-STARTPTS)/{speed}', *H264, '-preset', 'veryfast', '-crf', 12, work / f'{i}.mkv')
(work / 'list.txt').write_text(''.join(f"file '{i}.mkv'\n" for i in range(len(PARTS) + 1)))
ff('-f', 'concat', '-i', work / 'list.txt', '-vf', 'ass=/tmp/captions.ass', *H264, '-preset', 'slow', '-crf', 20, '-movflags', '+faststart', out / f'{NAME}.mp4')
shutil.rmtree(work)
print(f'{total:.1f} seconds')
