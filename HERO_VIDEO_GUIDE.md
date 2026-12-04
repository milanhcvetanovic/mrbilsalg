# Hero background video — MR Bilsalg AS

The hero now shows your four showroom photos in a cross-fading foreground slideshow. Behind them and the heading is a muted, darkened, looping video. The committed videos are **small temporary previews made from your own `1.jpg` and `2.jpg`**, not footage from ni.rs. Replace the previews when your final video is ready.

## What to create

- **Recommended:** two edits of the *same* 8–12 second seamless loop: a 16:9 horizontal desktop edit and a 9:16 portrait mobile edit. Reframe the actual car/showroom, rather than cropping the horizontal version and cutting the subject out. No text baked into the frames (especially AI-generated brand names); the website already provides the logo and headline.
- **Also workable:** one horizontal video for both devices. Copy it to both filenames below; mobile will crop the sides. A separate portrait export is better for the opening mobile view and can use fewer bytes.
- Keep the footage subtle and dark enough behind white text. **No audio track**, no black intro/outro, and choose similar first/last frames for a seamless loop. Use genuine/authorized footage and logos for the final version.
- Export **MP4 / H.264 (AVC), 8-bit yuv420p, 24 or 25 fps**, `+faststart` (web-optimized). Avoid only-HEVC/H.265 exports: they do not work consistently across browsers. Suggested targets: desktop **1280×720**, 1–2 Mbps, ideally **under 3 MB**; mobile **720×1280** (or 540×960), 0.6–1.2 Mbps, ideally **under 1.5 MB**. If a source is already small, do not upscale it.
- Make a still poster image from the first frame: `public/media/hero-poster.webp` (landscape, around 960×540, under 150 KB). A poster remains visible when a browser blocks video or the user requests reduced motion/data saving.

## Filenames / where to place files

Replace these files in your local project (keep the names exactly):

```text
public/media/hero-desktop.mp4
public/media/hero-mobile.mp4
public/media/hero-poster.webp
```

The **foreground photos are separate** (`public/media/showroom-1.webp` through `showroom-4.webp`); replacing only the videos will not change the slideshow. The four photos rotate automatically, and four small dots inside the image show the active photo and allow direct selection. There are no arrow or play/pause controls. On narrow viewports the code selects `hero-mobile.mp4`; on wider screens it selects `hero-desktop.mp4`. Autoplay uses `muted`, `loop`, and `playsInline`. The video is optional decoration: if autoplay fails, the poster and foreground photos still render. Reduced-motion and data-saving visitors get the poster instead of a downloaded **background video**; the foreground slideshow continues independently.

## Example conversion with FFmpeg on Windows

If your generator provides two source videos, install FFmpeg and run these commands in PowerShell from the project folder. Use **separately framed** portrait footage for the mobile command; do not blindly crop the desktop video if the car is off-center.

```powershell
ffmpeg -i "desktop-source.mp4" -t 10 -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -an -movflags +faststart "public/media/hero-desktop.mp4"

ffmpeg -i "mobile-source.mp4" -t 10 -vf "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=24" -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -an -movflags +faststart "public/media/hero-mobile.mp4"

ffmpeg -i "public/media/hero-desktop.mp4" -frames:v 1 -vf "scale=960:540" -c:v libwebp -quality 78 "public/media/hero-poster.webp"
```

Adjust `-crf` upward (for example, 30–32) if the files are too large, or downward (26–28) if compression is too visible. Check that the loop looks natural. You can also supply a separately composed poster image.

## Test and deploy

1. `npm.cmd run dev` — check desktop and mobile sizes in your browser's device toolbar. Verify autoplay on an **actual phone**; an emulator cannot prove that iOS/Android will allow it.
2. `npm.cmd run build` — Vite copies the `public/media/` files to `dist/media/`.
3. Upload the **entire contents** of `dist/` to `public_html/test/`, including `dist/media/`. You do not need to edit paths for `/test/`.
4. Check that both `https://mrbilsalg.no/test/media/hero-desktop.mp4` and `https://mrbilsalg.no/test/media/hero-mobile.mp4` return playable video (`video/mp4`), and hard-refresh the test page. If needed, configure your host to serve `.mp4` as `video/mp4` and support byte-range requests; most hosts do so automatically.

The ni.rs reference uses a YouTube background embedded only for larger screens. Hotlinking or copying its video is not needed, is unreliable for mobile autoplay, and may require permission. The included local previews make it possible to test the intended behavior now without that dependency.
