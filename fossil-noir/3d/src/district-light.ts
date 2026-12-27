import * as THREE from 'three';

/** Bake the small fittings together. Diffuse light and lamp colours cost no
 * per-pixel point lights. Map-based surfaces and movable parts stay separate. */
export function paintFitting(geometry: THREE.BufferGeometry, material: THREE.MeshLambertMaterial | THREE.MeshBasicMaterial) {
  const pos = geometry.getAttribute('position'), n = geometry.getAttribute('normal');
  const data = new Float32Array(pos.count * 3);
  const c = material.color, a = material instanceof THREE.MeshLambertMaterial ? material.emissive : null;
  for (let i=0; i<pos.count; i++) {
    const k = a ? .39 + .27 * n.getY(i) + .61 * Math.max(0, .35*n.getZ(i) + .83*n.getY(i) - .42*n.getX(i)) : 1;
    const foot = .72 + .28 * Math.min(1, Math.max(0, pos.getY(i)));
    data[i*3] = c.r * k * foot + (a?.r ?? 0);
    data[i*3+1] = c.g * k * foot * 1.03 + (a?.g ?? 0);
    data[i*3+2] = c.b * k * foot * 1.10 + (a?.b ?? 0);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
}

/** Single-pass, view-dependent reflections of the amber, teal and red signs.
 * The road roughness breaks up the reflected strips at grazing angles. */
export function wetStreet(material: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial) {
  material.color.setRGB(.26, .36, .44);
  if (material instanceof THREE.MeshStandardMaterial) material.roughness = .68;
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 streetPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n streetPosition = (modelMatrix * vec4(position,1.)).xyz;');
    shader.fragmentShader = 'varying vec3 streetPosition;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec2 st = streetPosition.xz;
        vec3 viewDir = normalize(cameraPosition - streetPosition);
        float mask = smoothstep(-21.,-18.,st.y) * (1.-smoothstep(3.,4.,st.y));
        float bits = texture2D(map,st * vec2(.24,1.96)).r;
        vec2 ray = st - viewDir.xz * (3.4 / max(.17,viewDir.y) + (bits-.12)*8.);
        vec2 pool = ray - vec2(-11.5,-2.);
        vec2 rose = ray - vec2(11.5,-6.);
        vec2 teal = ray - vec2(0.,-19.);
        vec3 neon = vec3(.9,.32,.07)/(1.+dot(pool,pool)*.11)
                  + vec3(.86,.06,.22)/(1.+dot(rose,rose)*.12)
                  + vec3(.025,.43,.45)/(1.+dot(teal,teal)*.11);
        float grain = texture2D(map,st*.83).r;
        float wetPatch = smoothstep(.099,.156,texture2D(map,st*.067).r);
        float gloss = (1.-viewDir.y) * (.16 + smoothstep(.087,.174,bits)) * (.68+.55*wetPatch);
        outgoingLight *= .77 + .30 * smoothstep(.071,.171,grain) - .18*wetPatch;
        outgoingLight += mask * gloss * (neon * 1.65 + vec3(.009,.025,.042));
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'vesper-asphalt-2';
}

/** Painted scenery on phones keeps the high-resolution albedo. A fixed key,
 * local pools of light and a vertical occlusion ramp replace per-pixel PBR.
 * No normal/roughness texture uploads or extra full-screen passes. */
export function mobileFinish(source: THREE.MeshStandardMaterial, kind: string, district: boolean) {
  const mat = new THREE.MeshBasicMaterial({map: source.map?.clone() ?? null, color: source.color});
  const street = district && kind === 'road';
  if (street) wetStreet(mat);
  const finish = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    finish(shader, renderer);
    shader.vertexShader = 'varying vec3 interiorPos; varying vec3 keyNormal;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n interiorPos = (modelMatrix * vec4(position,1.)).xyz; keyNormal = mat3(modelMatrix)*normal;');
    shader.fragmentShader = 'varying vec3 interiorPos; varying vec3 keyNormal;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `
        #include <map_fragment>
        vec3 n = normalize(keyNormal);
        float key = max(0., dot(n,vec3(-.44,.75,.49)));
        float ao = mix(.34,1.,smoothstep(.0,1.4,interiorPos.y) + max(0.,n.y)*(1.-smoothstep(.0,1.4,interiorPos.y)));
        vec3 fill = vec3(.34,.45,.57) + key * vec3(.43,.48,.54);
        ${district ? `
        vec3 desk = interiorPos - vec3(-2.65,2.52,5.75);
        vec3 lamp = interiorPos - vec3(2.4,2.6,5.85);
        fill += vec3(3.55,1.25,.25)/(1.+dot(desk,desk));
        fill += vec3(.15,1.5,2.1)/(1.+dot(lamp,lamp));
        vec3 lab = interiorPos - vec3(0.,2.2,-26.);
        fill += vec3(.1,.84,.72)/(1.+.06*dot(lab,lab));
        ` : 'fill *= 1.22;'}
        diffuseColor.rgb *= fill * ao;
      `);
  };
  mat.customProgramCacheKey = () => 'mobile-finish-' + district + '-' + street;
  return mat;
}
