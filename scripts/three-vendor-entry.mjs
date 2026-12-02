// Only the Three.js classes the tycoon 3D renderer (public/tycoon-renderer.js) uses.
// Rebuild public/vendor/three/three.min.js with: node scripts/build-three-vendor.mjs
export {
  WebGLRenderer, Scene, Color, Fog, OrthographicCamera,
  Vector2, Vector3, Matrix4, Quaternion, Euler, Plane, Raycaster, Object3D, Group, Mesh, InstancedMesh, InstancedBufferAttribute,
  DirectionalLight, HemisphereLight, PointLight,
  MeshStandardMaterial, MeshBasicMaterial,
  BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, IcosahedronGeometry, DodecahedronGeometry,
  PlaneGeometry, TorusGeometry, CircleGeometry, CapsuleGeometry,
  PCFShadowMap, SRGBColorSpace, NeutralToneMapping, DoubleSide, DynamicDrawUsage, MathUtils, REVISION,
} from "three";
