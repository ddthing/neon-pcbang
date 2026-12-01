# 직접 뽑아 올 스프라이트 목록

`npm run norm:sprites -- --prompts-out=docs/sprite-requests.md` 로 다시 만들 수 있습니다 (원본: `scripts/assets-manifest.json`).

## 넣는 법

- 한 장에 **한 개**만. 파일명은 아래 표의 **파일명 그대로** (`kiosk.png`).
- **PNG**로 저장. 배경은 단색 마젠타(#FF00FF)가 가장 좋고, 이미 투명하거나 회색 체커보드가 그려져 있어도 처리됩니다.
- 크기는 커도 됩니다(512~1024px 권장). 스크립트가 격자를 찾아 목표 크기로 줄입니다.
- 넣을 곳: `art/sprites/raw/` → `npm run norm:sprites` → `npm run preview:sprites` 로 검수.
- 가능하면 `art/props/src/gemini-props-sheet-b.webp` 를 같이 첨부해 화풍을 맞춰 달라고 하세요.

## 목록

| # | 파일명 | 분류 | 목표 크기 | 비율 | 게임에서 교체 |
| --- | --- | --- | --- | --- | --- |
| 1 | `boss_cat.png` | character | 16×24 | 2:3 | 검수 전용 |
| 2 | `staff_calico.png` | character | 16×24 | 2:3 | 검수 전용 |
| 3 | `staff_bear.png` | character | 16×24 | 2:3 | 검수 전용 |
| 4 | `staff_squirrel.png` | character | 16×24 | 2:3 | 검수 전용 |
| 5 | `staff_dog.png` | character | 16×24 | 2:3 | 검수 전용 |
| 6 | `guest_rabbit.png` | character | 16×24 | 2:3 | 검수 전용 |
| 7 | `guest_penguin.png` | character | 16×24 | 2:3 | 검수 전용 |
| 8 | `guest_tiger.png` | character | 16×24 | 2:3 | 검수 전용 |
| 9 | `guest_giraffe.png` | character | 16×24 | 2:3 | 검수 전용 |
| 10 | `guest_dolphin.png` | character | 16×24 | 2:3 | 검수 전용 |
| 11 | `guest_frog.png` | character | 16×24 | 2:3 | 검수 전용 |
| 12 | `desk_pc_lv1.png` | pc | 32×32 | 1:1 | 즉시 |
| 13 | `desk_pc_lv2.png` | pc | 32×32 | 1:1 | 즉시 |
| 14 | `desk_pc_lv3.png` | pc | 32×32 | 1:1 | 즉시 |
| 15 | `chair_gaming_lav.png` | pc | 18×22 | 4:5 | 즉시 |
| 16 | `chair_gaming_pink.png` | pc | 18×22 | 4:5 | 즉시 |
| 17 | `chair_gaming_blue.png` | pc | 18×22 | 4:5 | 즉시 |
| 18 | `kiosk.png` | furniture | 16×32 | 9:16 | 즉시 |
| 19 | `partition.png` | furniture | 16×32 | 9:16 | 검수 전용 |
| 20 | `fridge_drinks.png` | snackbar | 32×32 | 1:1 | 즉시 |
| 21 | `ramen_stove.png` | snackbar | 48×24 | 16:9 | 즉시 |
| 22 | `pos_counter.png` | snackbar | 32×32 | 1:1 | 즉시 |
| 23 | `vending_pink.png` | snackbar | 16×32 | 9:16 | 즉시 |
| 24 | `arcade_cab.png` | snackbar | 16×32 | 9:16 | 즉시 |
| 25 | `gacha_machine.png` | snackbar | 16×32 | 9:16 | 즉시 |
| 26 | `water_cooler.png` | snackbar | 16×32 | 9:16 | 즉시 |
| 27 | `snack_rack.png` | snackbar | 32×32 | 1:1 | 즉시 |
| 28 | `recycle_bins.png` | snackbar | 48×24 | 16:9 | 즉시 |
| 29 | `sofa_mint.png` | decor | 48×24 | 16:9 | 즉시 |
| 30 | `plant_tall.png` | decor | 16×32 | 9:16 | 즉시 |
| 31 | `plant_small.png` | decor | 16×20 | 4:5 | 즉시 |

## 프롬프트

### `boss_cat.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: The shop owner: a black-and-white tuxedo cat person wearing a cream apron over a lavender shirt, confident friendly smile.

Aspect ratio 2:3.
```

### `staff_calico.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Server staff: a calico cat (orange, black and white patches) wearing a baby-pink apron with a small serving tray badge.

Aspect ratio 2:3.
```

### `staff_bear.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Cleaning staff: a round light-brown bear wearing a baby-pink apron and a mint bandana.

Aspect ratio 2:3.
```

### `staff_squirrel.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Repair technician: a red squirrel with a big bushy striped tail, wearing a navy work vest with a wrench pocket and small goggles on the forehead.

Aspect ratio 2:3.
```

### `staff_dog.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Manager: a cream shiba-inu dog wearing a butter-yellow cardigan and holding a clipboard against the chest.

Aspect ratio 2:3.
```

### `guest_rabbit.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Regular customer: a chubby white rabbit student in a baby-pink hoodie with long ears.

Aspect ratio 2:3.
```

### `guest_penguin.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Customer: a penguin programmer wearing round glasses and a gray zip hoodie, carrying a small laptop bag.

Aspect ratio 2:3.
```

### `guest_tiger.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Customer: a young tiger wearing a white chef jacket and a small chef hat.

Aspect ratio 2:3.
```

### `guest_giraffe.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Customer: a short giraffe with a red knitted scarf and a cozy brown coat (keep the neck short so the figure fits).

Aspect ratio 2:3.
```

### `guest_dolphin.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Customer: a light-blue dolphin surfer wearing a mint tank top and board shorts.

Aspect ratio 2:3.
```

### `guest_frog.png` — 16×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Cute 2-head-tall chibi character standing facing the viewer (front view), feet together at the bottom center, arms relaxed. Big round head, dot eyes, small mouth.

Subject: Customer: a mint-green frog gamer wearing big lavender headphones around the neck and a cream t-shirt.

Aspect ratio 2:3.
```

### `desk_pc_lv1.png` — 32×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 32x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

PC-cafe gaming furniture seen from the front at a 3/4 top-down angle.

Subject: A small light-oak computer desk with one monitor showing a colorful game screen, a keyboard and a mouse. Front view, desk legs visible.

Aspect ratio 1:1.
```

### `desk_pc_lv2.png` — 32×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 32x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

PC-cafe gaming furniture seen from the front at a 3/4 top-down angle.

Subject: A light-oak computer desk with one monitor showing a game, keyboard, mouse, a pastel headset on the desk and a small PC tower with a few glowing mint RGB pixels.

Aspect ratio 1:1.
```

### `desk_pc_lv3.png` — 32×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 32x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

PC-cafe gaming furniture seen from the front at a 3/4 top-down angle.

Subject: A premium wide gaming desk with two monitors side by side showing a game, mechanical keyboard, mouse and a tall PC tower with lavender and pink RGB light strips.

Aspect ratio 1:1.
```

### `chair_gaming_lav.png` — 18×22

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 18x22 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

PC-cafe gaming furniture seen from the front at a 3/4 top-down angle.

Subject: A lavender gaming chair with a high backrest, armrests and a five-wheel star base, seen from the front.

Aspect ratio 4:5.
```

### `chair_gaming_pink.png` — 18×22

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 18x22 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

PC-cafe gaming furniture seen from the front at a 3/4 top-down angle.

Subject: A baby-pink gaming chair with a high backrest, armrests and a five-wheel star base, seen from the front.

Aspect ratio 4:5.
```

### `chair_gaming_blue.png` — 18×22

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 18x22 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

PC-cafe gaming furniture seen from the front at a 3/4 top-down angle.

Subject: A soft sky-blue gaming chair with a high backrest, armrests and a five-wheel star base, seen from the back.

Aspect ratio 4:5.
```

### `kiosk.png` — 16×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Shop furniture seen from the front at a 3/4 top-down angle.

Subject: A self-service order kiosk: a tall cream and lavender stand with a touchscreen showing a simple menu layout and a small card slot.

Aspect ratio 9:16.
```

### `partition.png` — 16×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Shop furniture seen from the front at a 3/4 top-down angle.

Subject: A freestanding soundproof partition panel covered in lavender quilted acoustic fabric with a light-oak frame and two small feet.

Aspect ratio 9:16.
```

### `fridge_drinks.png` — 32×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 32x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: A two-door glass drink refrigerator filled with rows of colorful canned and bottled drinks, light-gray metal body.

Aspect ratio 1:1.
```

### `ramen_stove.png` — 48×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 48x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: A wooden counter with three small induction cookers, each holding a steaming pot of red kimchi ramen.

Aspect ratio 16:9.
```

### `pos_counter.png` — 32×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 32x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: A light-oak checkout counter with a baby-pink front panel, a POS monitor and a small card reader on top.

Aspect ratio 1:1.
```

### `vending_pink.png` — 16×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: A baby-pink drink vending machine with a glowing display window full of small colorful drinks and a pickup slot at the bottom.

Aspect ratio 9:16.
```

### `arcade_cab.png` — 16×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: A retro arcade cabinet painted lavender with a glowing game screen, joystick and buttons, and a coin door.

Aspect ratio 9:16.
```

### `gacha_machine.png` — 16×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: A capsule toy gacha machine with a clear dome full of pastel capsules on a red-and-cream base with a turning knob.

Aspect ratio 9:16.
```

### `water_cooler.png` — 16×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: A water cooler with a light-blue water bottle on top and two small taps.

Aspect ratio 9:16.
```

### `snack_rack.png` — 32×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 32x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: A light-oak three-shelf rack stocked with colorful snack bags and instant ramen cups.

Aspect ratio 1:1.
```

### `recycle_bins.png` — 48×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 48x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Convenience-store and snack-bar equipment seen from the front at a 3/4 top-down angle.

Subject: Three recycling bins side by side in soft blue, coral red and mint green, each with a simple white pictogram.

Aspect ratio 16:9.
```

### `sofa_mint.png` — 48×24

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 48x24 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Interior decoration item seen from the front at a 3/4 top-down angle.

Subject: A three-seat mint fabric sofa with rounded armrests and short wooden legs.

Aspect ratio 16:9.
```

### `plant_tall.png` — 16×32

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x32 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Interior decoration item seen from the front at a 3/4 top-down angle.

Subject: A tall leafy monstera plant in a terracotta pot.

Aspect ratio 9:16.
```

### `plant_small.png` — 16×20

```text
Single game sprite for a cozy indie PC-cafe tycoon game, in the style of high-density Stardew-Valley-like pixel art. 3/4 top-down view: the top surface and the front face of the object are both visible. Drawn on an exact grid of 16x20 logical pixels, every logical pixel rendered as one crisp, perfectly square block of equal size. No anti-aliasing, no blur, no gradients, no dithering noise, no sub-pixel detail. Warm dark brown outline color #3B2820 around every shape (never pure black). Light comes from the top-left: shade each material with 3 to 4 flat color steps (highlight, base, shade, deep shade). Soft pastel palette: cream beige, light oak wood, lavender, baby pink, mint, butter yellow, with warm brown outlines. No neon, no pure white, no pure black. Exactly one object, centered, filling about 80% of the frame, with nothing touching the image edges. Flat solid magenta #FF00FF background covering the entire rest of the image. No floor, no cast shadow, no text, no letters, no logo, no watermark, no border, no frame.

Interior decoration item seen from the front at a 3/4 top-down angle.

Subject: A small round green succulent bush in a cream ceramic pot.

Aspect ratio 4:5.
```

