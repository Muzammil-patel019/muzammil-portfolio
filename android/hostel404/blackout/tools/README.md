# Monsoon material

Run `python tools/surfaces.py` from the Blackout project with NumPy, SciPy and Pillow installed to regenerate both copies of monsoon.webp. The material is original seeded procedural data. No downloaded images are required. Keep it in linear data space. R and G encode the two relief slopes, B is pooled water and A is mineral streaking. The terrace uses the same fields for clouds and weathering.

The 2048 square RGBA texture uses approximately 21.3 MiB of GPU memory with mipmaps. The host also retains the compressed WebP to serve guests. All presets use it. Medium and Low use analytic reflections. High and Ultra enable a 512 by 288 mirrored geometry pass above 79% adaptive scale. Ultra adds a 768 square flashlight shadow map on WebGL2 above 89% adaptive scale. Screen-space hands and HUD sprites are excluded. A loss of frame rate can disable these passes before the graphics preset changes.

Run `python tests/graphics.py` with the private HOST_URL of a fresh desktop preview and Chromium supporting WebGL2. Set CAPTURE_DIR to an existing directory if captures with the HUD hidden are wanted. This checks shader compilation, material loading and preset changes. It does not measure handset performance.

## Character mesh

The head is adapted from [MakeHuman hm08 base.obj](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj), explicitly released under CC0 in September 2020 by Data Collection AB, Joel Palmius and Jonas Hauquier. Only the head and neck are included. Use the original base.obj from that repository as the final argument to rebuild from the Blackout root.

    blender -b -t 3 --factory-startup -P tools/portrait.py -- /path/to/base.obj

Blender 4.3.2 generated 4,377 indexed vertices and 8,696 triangles with per-vertex ambient occlusion. portrait.js packs these into an offline script. world.js adds the eyes, hair, clothing and animated head pivot. The shared scene shader uses material 15 for skin and 11 for cloth. Keep 14 for plaid.
