"""Bake seamless multiscale relief, rain pooling and mineral deposits. Requires numpy, scipy and Pillow."""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image

size=2048
rng=np.random.default_rng(404)
def field(rows,cols):
    grid=rng.normal(size=(rows,cols)).astype('f')
    coords=np.mgrid[:size,:size].astype('f')
    coords[0]*=rows/size
    coords[1]*=cols/size
    return map_coordinates(grid,coords,order=3,mode='grid-wrap')

def fractal(n,stretch=1):
    return sum(field(n*2**i,stretch*n*2**i)*.64**i for i in range(7))

stone=fractal(16)
seep=fractal(4,9)
pool=fractal(5)+.14*stone
height=stone*.43+seep*.1+np.maximum(pool,.28)*.23
def slope(axis):
    return 128+np.clip((np.roll(height,2,axis)-np.roll(height,-2,axis))*118,-120,120)

# RGB stores signed gradients and wetness. Alpha carries a separate long vertical damp mask.
pixels=np.stack([slope(1),slope(0),120+pool*65,150+seep*39+stone*18],axis=-1)
texture=Image.fromarray(np.clip(pixels,1,255).astype('uint8'))
for directory in ['app/src/main/assets','../../../web/public/game/blackout']:
    texture.save(Path(directory)/'monsoon.webp',quality=94,method=5)
