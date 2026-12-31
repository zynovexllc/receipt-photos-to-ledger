"""Adds light, blur, camera noise and JPEG compression to the drawn receipts."""
import json, random, sys
from PIL import Image, ImageChops, ImageEnhance, ImageFilter

raw, out = sys.argv[1:3]
for job in json.load(sys.stdin):
    im = Image.open(f"{raw}{job['name']}.png").convert("RGB")
    random.seed(job["name"])
    light = Image.radial_gradient("L").resize((im.width * 2, im.height * 2))
    x, y = random.randint(0, im.width), random.randint(0, im.height)
    light = ImageChops.invert(light.crop((x, y, x + im.width, y + im.height))).point(lambda v: 150 + v * 105 // 255)
    im = ImageChops.multiply(im, Image.merge("RGB", [light] * 3))
    im = im.filter(ImageFilter.GaussianBlur(job["blur"]))
    noise = Image.effect_noise(im.size, 14)
    im = Image.blend(im, Image.merge("RGB", [noise] * 3), 0.05)
    im = ImageEnhance.Brightness(im).enhance(job["dim"])
    exif = Image.Exif()
    if job["exif"]:  # stored sideways, as many phones do
        im = im.transpose(Image.Transpose.ROTATE_90)
        exif[0x0112] = 6
    im.save(f"{out}{job['name']}.jpg", quality=82, exif=exif)
    print(job["name"], im.size)
