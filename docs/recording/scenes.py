"""Plays the demo on the desktop that desktop.sh started, and writes the time marks that edit.py cuts by.
Before: log in to n8n in that Chrome, open the tabs listed in TABS in this order, and empty the sheet.
Usage: python3 scenes.py <marks.json>   (start the screen recorder first)"""
import json, sys
from hand import *

TABS = ['workflow', 'photo 01', 'photo 08', 'photo 10', 'form', 'sheet']
FORM = 'localhost:5678/form/receipts'
c = Chrome()
flow = c.page('/workflow/')


def tab(name):
    click(195 + TABS.index(name) * 271 + random.randint(-20, 20), 27 + random.randint(-3, 3))


def node(name):
    return c.spot(flow, flow.locator(f'[data-node-name="{name}"] >> visible=true').first)


def point(name, stay):
    move(*node(name))
    rest(stay)


def result_page():
    """Waits until the page that the sender sees says "Done"."""
    end = time.time() + 600
    while time.time() < end:
        page = next((p for p in c.browser.contexts[0].pages if '/form' in p.url), None)
        try:
            if any('Done:' in f.locator('body').inner_text(timeout=900) for f in page.frames):
                return page
        except Exception:
            pass
        time.sleep(0.4)
    raise SystemExit('No result page')


def choose_and_send():
    form = c.page('/form/receipts')
    click(*c.spot(form, 'input[type=file]', 0.14))
    rest(1.3)
    click(480, 106)
    rest(0.4)
    move(520, 106 + FILE_ROW * 5)
    x('keydown', 'shift')
    rest(0.2)
    x('click', 1)
    x('keyup', 'shift')
    rest(1.1)
    click(1730, 1050)
    rest(0.9)
    move(*c.spot(form, 'button[type=submit]'))
    rest(0.5)


FILE_ROW = 31
move(1180, 860)
mark('overview')
rest(1.0)
move(*node('Upload form'), 1.3)
rest(0.6)
move(*node('Save the row'), 1.7)
rest(0.5)

mark('fingerprint')
point('Seen before?', 0.2)
wheel(-6, ctrl=True)
rest(0.7)
point('Fingerprint the photo', 0.7)
point('Already in the sheet?', 1.2)

mark('two-readings')
drag(where()[0] - 800, where()[1] - 20, 1.1)
rest(0.3)
point('AI reads the photo', 1.0)
point('AI reads it a second time', 1.2)
mark('rules')
point('Check every field', 3.2)
mark('save')
point('Save the row', 2.6)

tab('photo 01')
rest(0.15)
mark('photo-clear')
move(1120, 620)
rest(1.6)
tab('photo 08')
rest(0.15)
mark('photo-blurry')
move(1090, 560)
rest(1.6)
tab('photo 10')
rest(0.15)
mark('photo-sum')
rest(0.5)
click(960, 640)
rest(3.0)

tab('sheet')
rest(0.15)
mark('sheet-empty')
move(900, 700)
rest(1.9)

tab('form')
rest(0.15)
mark('form')
rest(0.5)
choose_and_send()
mark('send')
x('click', 1)
rest(2.2)
mark('send-cut')
result_page()
mark('result')
rest(1.6)
move(1010, 420)
rest(1.5)
move(1060, 700)
rest(2.2)

tab('workflow')
rest(0.15)
mark('run')
rest(0.5)
click(*c.spot(flow, flow.get_by_text('Executions', exact=True).first))
rest(2.6)
mark('run-green')
point('Already in the sheet?', 0.3)
wheel(-7, ctrl=True)
rest(1.2)
drag(where()[0] - 850, where()[1] - 40, 1.3)
rest(0.5)
point('AI reads the photo', 0.9)
point('Check every field', 1.0)
point('Save the row', 1.4)

tab('sheet')
rest(0.15)
mark('sheet-rows')
rest(0.9)
move(560, 400 + 110)
rest(2.6)
mark('sheet-totals')
move(640, 330)
rest(2.8)
mark('sheet-review')
move(1180, 640)
rest(1.2)
move(1270, 745)
rest(2.6)

tab('form')
rest(0.15)
mark('again')
rest(0.4)
click(620, 87)
rest(0.3)
x('key', 'ctrl+a')
x('type', '--delay', 55, FORM)
x('key', 'Return')
rest(1.5)
choose_and_send()
x('click', 1)
rest(1.2)
mark('again-cut')
result_page()
mark('again-result')
rest(1.2)
move(1000, 420)
rest(2.4)
tab('sheet')
rest(0.15)
mark('again-sheet')
rest(1.0)
move(760, 330)
rest(1.6)
move(900, 820)
rest(2.6)
mark('end')
json.dump(marks, open(sys.argv[1], 'w'), indent=1)
