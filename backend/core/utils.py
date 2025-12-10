import random
import string
from PIL import Image, ImageDraw, ImageFont
from io import BytesIO
from django.core.files.uploadedfile import InMemoryUploadedFile
import sys


CYRILLIC_LETTERS = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'


def get_unique_nickname(existing_nicknames):
    """Get a unique nickname that doesn't exist in the database"""
    while True:
        letters = ''.join(random.choice(CYRILLIC_LETTERS) for _ in range(random.randint(2, 4)))
        digits = ''.join(random.choice(string.digits) for _ in range(random.randint(1, 3)))
        nickname = ''.join(random.sample(letters + digits, len(letters + digits)))
        if nickname not in existing_nicknames:
            return nickname


def add_nickname_overlay(image_file, nickname):
    """Add nickname text overlay to the top-left corner of an image"""
    img = Image.open(image_file)
    if img.mode != 'RGBA':
        img = img.convert('RGBA')
    
    # Try to load font, fallback to default
    font = None
    font_size = max(20, img.width // 20)
    font_paths = [
        "/System/Library/Fonts/Helvetica.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/Windows/Fonts/arial.ttf",
    ]
    for font_path in font_paths:
        try:
            font = ImageFont.truetype(font_path, font_size)
            break
        except:
            continue
    if font is None:
        try:
            font = ImageFont.load_default()
        except:
            pass
    
    # Get text size
    draw = ImageDraw.Draw(img)
    if font:
        try:
            bbox = draw.textbbox((0, 0), nickname, font=font)
            text_width = bbox[2] - bbox[0]
            text_height = bbox[3] - bbox[1]
        except:
            text_width = len(nickname) * 10
            text_height = 20
    else:
        text_width = len(nickname) * 10
        text_height = 20
    
    # Draw background and text
    padding = 5
    overlay = Image.new('RGBA', img.size, (0, 0, 0, 0))
    overlay_draw = ImageDraw.Draw(overlay)
    overlay_draw.rectangle(
        [(0, 0), (text_width + padding * 2, text_height + padding * 2)],
        fill=(0, 0, 0, 128)
    )
    img = Image.alpha_composite(img, overlay)
    draw = ImageDraw.Draw(img)
    if font:
        draw.text((padding, padding), nickname, fill=(255, 255, 255, 255), font=font)
    else:
        draw.text((padding, padding), nickname, fill=(255, 255, 255, 255))
    
    # Save to BytesIO
    img = img.convert('RGB')
    output = BytesIO()
    img.save(output, format='PNG' if image_file.name.lower().endswith('.png') else 'JPEG')
    output.seek(0)
    
    return InMemoryUploadedFile(
        output,
        'ImageField',
        image_file.name,
        'image/png' if image_file.name.lower().endswith('.png') else 'image/jpeg',
        sys.getsizeof(output),
        None
    )

