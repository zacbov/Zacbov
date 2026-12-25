import * as T from 'three180';
import { RoundedBoxGeometry } from 'three180/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three180/examples/jsm/utils/BufferGeometryUtils.js';
// Les canvas dessinés par le jeu sont des couleurs sRGB : on le déclare une fois pour toutes.
class CanvasTexture extends T.CanvasTexture { constructor(...a){ super(...a); this.colorSpace = T.SRGBColorSpace; } }
window.THREE = { ...T, CanvasTexture, RoundedBoxGeometry, mergeGeometries };
