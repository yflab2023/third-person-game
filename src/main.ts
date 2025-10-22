import * as THREE from "three";

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;

let cube: THREE.Mesh;
let keys: Record<string, boolean> = {};

let yaw = 0;   // 水平方向角
let pitch = 0; // 垂直方向角
let cameraTarget = new THREE.Vector3();

let velocityY = 0;
const moveSpeed = 0.1;
const jumpPower = 0.3;
const gravity = -0.01;
let onGround = true;

init();
animate();

function init() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);

  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.set(0, 2, 8);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  document.body.appendChild(renderer.domElement);

  // 光源
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(5, 10, 7);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // 地面＋グリッド
  const planeSize = 1000;
  const grid = new THREE.GridHelper(planeSize, planeSize / 10, 0x888888, 0xcccccc);
  scene.add(grid);

  // 立方体
  const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
  const cubeMat = new THREE.MeshStandardMaterial({ color: 0x0077ff });
  cube = new THREE.Mesh(cubeGeo, cubeMat);
  cube.castShadow = true;
  cube.position.y = 0.5;
  scene.add(cube);

  // キー入力
  document.addEventListener("keydown", (e) => (keys[e.code] = true));
  document.addEventListener("keyup", (e) => (keys[e.code] = false));

  // マウス
  document.addEventListener("mousemove", onMouseMove);

  window.addEventListener("resize", onWindowResize);
}

function onMouseMove(event: MouseEvent) {
  const movementX = event.movementX || 0;
  const movementY = event.movementY || 0;

  yaw -= movementX * 0.002;
  pitch -= movementY * 0.002;

  // ピッチ制限
  pitch = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, pitch));
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);

  // カメラ基準の前後左右ベクトル
  const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
//   const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)); // wrong
  const right = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw));

  let moveDir = new THREE.Vector3();
  if (keys["KeyW"]) moveDir.add(forward);
  if (keys["KeyS"]) moveDir.sub(forward);
  if (keys["KeyA"]) moveDir.sub(right);
  if (keys["KeyD"]) moveDir.add(right);
  moveDir.normalize();

  // 移動
  cube.position.addScaledVector(moveDir, moveSpeed);

  // 立方体の回転
  if (moveDir.lengthSq() > 0.0001) {
    // ToDo: Change to quaternions to handle rotations that cross the range
    const targetAngle = Math.atan2(moveDir.x, moveDir.z);
    cube.rotation.y += (targetAngle - cube.rotation.y) * 0.2;
  }

  // ジャンプ・重力
  if (keys["Space"] && onGround) {
    velocityY = jumpPower;
    onGround = false;
  }
  velocityY += gravity;
  cube.position.y += velocityY;
  if (cube.position.y < 0.5) {
    cube.position.y = 0.5;
    velocityY = 0;
    onGround = true;
  }

  // 三人称カメラ追従
  const distance = 6;
  const height = 2;

  const camOffset = new THREE.Vector3(
    -Math.sin(yaw) * distance,
    height,
    -Math.cos(yaw) * distance
  );
  cameraTarget.copy(cube.position).add(camOffset);
  camera.position.lerp(cameraTarget, 0.1);
  camera.lookAt(cube.position.clone().add(new THREE.Vector3(0, 1, 0)));

  renderer.render(scene, camera);
}
