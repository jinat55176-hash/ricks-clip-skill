// ink.js — thin black ink outlines on 3D geometry (inverted hull), the reference's signature line.
import { THREE, C, V, LU } from './engine.js';

export function ink(mesh, w = 0.022, col = '#1b1517', o = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { w: { value: w }, c: { value: C(col) }, fogC: LU.fogC, fogD: LU.fogD },
    vertexShader: `uniform float w;varying vec3 vW;
      void main(){vec3 p=position+normal*w;vec4 wp=modelMatrix*vec4(p,1.);vW=wp.xyz;
      gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader: `uniform vec3 c,fogC;uniform float fogD;varying vec3 vW;
      void main(){float fz=length(cameraPosition-vW)*fogD;vec3 o=mix(fogC,c,exp(-fz*fz));
      gl_FragColor=vec4(o,1.);}`,
    side: THREE.BackSide, depthWrite: true, fog: false,
  });
  const out = new THREE.Mesh(mesh.geometry, m);
  out.position.copy(mesh.position); out.rotation.copy(mesh.rotation); out.scale.copy(mesh.scale);
  out.castShadow = false; out.receiveShadow = false; out.frustumCulled = false;
  out.renderOrder = (o.order ?? -1);
  if (mesh.parent) mesh.parent.add(out); else mesh.userData.inkTo = out;
  return out;
}

// outline every mesh inside a group (recursively)
export function inkAll(root, w = 0.022, col = '#1b1517') {
  const list = [];
  root.traverse(o => { if (o.isMesh && !o.userData.noInk) list.push(o); });
  for (const m of list) ink(m, w, col);
  return root;
}
