import * as THREE from 'three';

/**
 * One material across the articulated body. Keep UV detail for scales, skin
 * and fabric. Teeth, eyes, equipment and boss tints are vertex colours.
 * Pigmentation uses rest-pose coordinates so it stays attached to the skin.
 */
export class SpecimenAtlas {
  private canvas = document.createElement('canvas');
  private paint: CanvasRenderingContext2D;
  private tiles = new Map<THREE.Texture, number>();
  private map: THREE.CanvasTexture;
  readonly material: THREE.MeshPhongMaterial;

  constructor() {
    this.canvas.width = this.canvas.height = 1024;
    this.paint = this.canvas.getContext('2d')!;
    this.paint.fillStyle = '#ffffff';
    this.paint.fillRect(0, 0, 1024, 1024);
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.material = new THREE.MeshPhongMaterial({
      vertexColors: true, map: this.map, shininess: 34, specular: 0x242525,
    });
    this.material.name = 'specimen-atlas';
    // A cold edge on wet skin separates the moving silhouette from the street.
    this.material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float edge = 1. - clamp(dot(normalize(vViewPosition),normal),0.,1.);
        outgoingLight += vec3(.046,.125,.161) * edge * edge * max(.0,normal.y + .5);
        #include <opaque_fragment>`);
    };
    this.material.customProgramCacheKey = () => 'specimen-rim';
  }

  pack(mesh: THREE.SkinnedMesh, variant: number) {
    const geometry = mesh.geometry;
    const pos = geometry.getAttribute('position'), uv = geometry.getAttribute('uv');
    const colors = new Float32Array(pos.count * 3);
    const materials = mesh.material as THREE.MeshLambertMaterial[];
    const spans:typeof geometry.groups=geometry.userData.skinVertices??geometry.groups;
    for (const group of spans) {
      const m = materials[group.materialIndex ?? 0];
      const tex = m.map;
      let tile = 0;
      if (tex) {
        tile = this.tiles.get(tex) ?? 0;
        if (!tile && this.tiles.size < 15) {
          tile = this.tiles.size + 1;
          this.tiles.set(tex, tile);
          this.paint.drawImage(tex.image as HTMLCanvasElement, (tile % 4) * 256, (tile >> 2) * 256, 256, 256);
          this.map.needsUpdate = true;
        }
      }
      const c = m.color.clone();
      if (m.emissive && !m.emissiveMap) c.add(m.emissive);
      const hide = m.name.includes('raptor-hide') && (m.name.endsWith(''+0x60794b) || m.name.endsWith(''+0x958252));
      const iris = !tex && m.color.getHex() === 0xf6c57d;
      if (iris) c.setRGB(1.75, .49, .028);
      for (let i = group.start; i < group.start + group.count; i++) {
        const u = tile ? .025 + uv.getX(i) * .95 : .5;
        const v = tile ? .025 + uv.getY(i) * .95 : .5;
        uv.setXY(i, (tile % 4 + u) / 4, (3 - (tile >> 2) + v) / 4);
        const y = pos.getY(i), z = pos.getZ(i);
        const shadow = .47 + Math.min(.53, Math.max(0, y * .43));
        let red = 1, green = 1, blue = 1;
        if (hide) {
          const streak = Math.sin(z * 17 + Math.sin(z * 7 + y * 4) * 1.4 + y * 4);
          const mottling = .22 * Math.sin(z * 36 + y * 26 + Math.abs(pos.getX(i)) * 14);
          const stripe = .24 + .76 * THREE.MathUtils.smoothstep(streak + mottling, -.58, .26);
          red = stripe * (1.1 + variant * .26);
          green = stripe * (1.02 - variant * .18);
          blue = stripe * (1.04 - variant * .28);
        }
        colors[i*3] = c.r * shadow * red;
        colors[i*3+1] = c.g * shadow * green;
        colors[i*3+2] = c.b * shadow * blue;
      }
    }
    geometry.clearGroups();
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    mesh.material = this.material;
  }
}
