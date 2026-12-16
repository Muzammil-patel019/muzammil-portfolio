# Monsoon material

Run `python tools/surfaces.py` from the Blackout project with NumPy, SciPy and Pillow installed to regenerate both copies of monsoon.webp. The material is original seeded procedural data. No downloaded images are required. Keep it in linear data space. R and G encode the two relief slopes, B is pooled water and A is mineral streaking. The terrace uses the same fields for clouds and weathering.

The 2048 square RGBA texture uses approximately 21.3 MiB of GPU memory with mipmaps. The host also retains the compressed WebP to serve guests. All presets use it. Medium and Low use analytic reflections. High and Ultra enable a 512 by 288 mirrored geometry pass above 79% adaptive scale. Ultra adds a 768 square flashlight shadow map on WebGL2 above 89% adaptive scale. Screen-space hands and HUD sprites are excluded. A loss of frame rate can disable these passes before the graphics preset changes.

Run `python tests/graphics.py` with the private HOST_URL of a fresh desktop preview and Chromium supporting WebGL2. Set CAPTURE_DIR to an existing directory if captures with the HUD hidden are wanted. This checks shader compilation, material loading and preset changes. It does not measure handset performance.
