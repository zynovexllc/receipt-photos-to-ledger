"""A hand for the screen recording: moves the real mouse and types with xdotool, at human speed.
Playwright is only used to ask Chrome where something is on the page. It clicks nothing."""
import math, os, random, subprocess, time
from playwright.sync_api import sync_playwright

DISPLAY = os.environ.get('DISPLAY_NO', ':7')
ENV = {**os.environ, 'DISPLAY': DISPLAY}
START = time.time()
marks = []


def x(*args, feed=None):
    return subprocess.run(['xdotool', *map(str, args)], input=feed, env=ENV, capture_output=True, text=True).stdout


def mark(name):
    marks.append((name, round(time.time() - START, 2)))
    print(f'{marks[-1][1]:7.2f}  {name}', flush=True)


def rest(seconds):
    time.sleep(seconds)


def where():
    out = dict(p.split(':') for p in x('getmouselocation').split()[:2])
    return int(out['x']), int(out['y'])


def move(tx, ty, seconds=None):
    """One curved movement that starts and ends slowly."""
    sx, sy = where()
    far = math.hypot(tx - sx, ty - sy)
    if far < 3:
        return
    seconds = seconds or min(1.25, 0.35 + far / 1500)
    bend = random.uniform(-0.09, 0.09) * far
    nx, ny = -(ty - sy) / far, (tx - sx) / far
    steps = max(8, int(seconds * 60))
    begin = time.time()
    for i in range(1, steps + 1):
        t = i / steps
        s = t * t * t * (10 - 15 * t + 6 * t * t)
        b = math.sin(math.pi * s) * bend
        x('mousemove', round(sx + (tx - sx) * s + nx * b), round(sy + (ty - sy) * s + ny * b))
        time.sleep(max(0, begin + seconds * t - time.time()))


def click(tx, ty, pause=0.25):
    move(tx, ty)
    rest(pause)
    x('click', 1)


def wheel(amount, ctrl=False, gap=0.07):
    """Positive scrolls down or zooms out, negative scrolls up or zooms in."""
    if ctrl:
        x('keydown', 'ctrl')
    for _ in range(abs(amount)):
        x('click', 5 if amount > 0 else 4)
        time.sleep(gap)
    if ctrl:
        rest(0.15)
        x('keyup', 'ctrl')


def drag(tx, ty, seconds=1.2, button=2):
    x('mousedown', button)
    rest(0.1)
    move(tx, ty, seconds)
    rest(0.1)
    x('mouseup', button)


class Chrome:
    def __init__(self):
        self.pw = sync_playwright().start()
        self.browser = self.pw.chromium.connect_over_cdp('http://localhost:9333')
        self.pages = self.browser.contexts[0].pages

    def page(self, part):
        self.pages[0].wait_for_timeout(60)  # lets Playwright catch up with the addresses of the tabs
        return next(p for p in self.browser.contexts[0].pages if part in p.url)

    def spot(self, page, target, fx=0.5, fy=0.5):
        """Screen position of an element (a locator, or a selector)."""
        loc = page.locator(target).first if isinstance(target, str) else target
        box = loc.bounding_box()
        g = page.evaluate('({r:devicePixelRatio,t:outerHeight-innerHeight,x:screenX,y:screenY})')
        return (g['x'] + box['x'] + box['width'] * fx) * 1.33, g['y'] * 1.33 + (g['t'] + box['y'] + box['height'] * fy) * 1.33
