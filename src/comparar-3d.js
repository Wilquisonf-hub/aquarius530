import * as THREE from '../vendor/three.module.js';
import {OrbitControls} from '../vendor/OrbitControls.js';
import {GLTFLoader} from '../vendor/GLTFLoader.js';

const variants = {
  atual: {name:'A · Atual documental',url:'../assets/model/atual-f11.glb'},
  proposta: {name:'B · Mockup neoclássico',url:'../assets/model/proposta-f11.glb'},
};
const host=document.querySelector('#compare-host');
const status=document.querySelector('#compare-status');
const versionButtons=[...document.querySelectorAll('[data-version]')];
const viewButtons=[...document.querySelectorAll('[data-view]')];
const loader=new GLTFLoader();
const models=new Map();
const scene=new THREE.Scene();
scene.background=new THREE.Color('#e8e6dd');
const camera=new THREE.PerspectiveCamera(40,1,.05,1200);
scene.add(new THREE.HemisphereLight(0xffffff,0x999485,2.5));
const sun=new THREE.DirectionalLight(0xfff6df,2);
sun.position.set(12,28,18);
scene.add(sun);

let renderer, controls, visible, activeModel, pending, ticket=0, raf=0, siteCenter, siteRadius;
function invalidate(){
  if(!renderer||raf)return;
  raf=requestAnimationFrame(()=>{
    raf=0;
    // OrbitControls' change event schedules another frame only while moving.
    controls.update();
    renderer.render(scene,camera);
  });
}
function initRenderer(){
  if(renderer)return;
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  host.append(renderer.domElement);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;
  controls.addEventListener('change',invalidate);
  const resize=()=>{
    const {clientWidth:w,clientHeight:h}=host;
    if(!w||!h)return;
    renderer.setSize(w,h);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    invalidate();
  };
  new ResizeObserver(resize).observe(host);
  resize();
}
function setInitialFrame(model){
  const bounds=new THREE.Box3().setFromObject(model);
  if(bounds.isEmpty())throw new Error('Modelo sem geometria');
  siteCenter=bounds.getCenter(new THREE.Vector3());
  siteRadius=bounds.getBoundingSphere(new THREE.Sphere()).radius;
  controls.maxDistance=Math.max(siteRadius*7,20);
  controls.minDistance=.4;
  showView(new URLSearchParams(location.search).get('vista')==='fundos'?'fundos':'frente');
}
function showView(view){
  if(!siteCenter)return;
  controls.target.copy(siteCenter);
  const d=siteRadius*Math.max(2.8,2.3/camera.aspect);
  const outward=new THREE.Vector3(view==='frente'?-1:1,0,0);
  const across=new THREE.Vector3(-outward.z,0,outward.x);
  const dir=view==='topo'?new THREE.Vector3(0,1,.0002):outward.addScaledVector(across,.31).setY(.43).normalize();
  if(view==='fundos'){
    controls.target.set(10,2.6,-5);
    camera.position.set(33,8,-5);
    if(camera.aspect<1)camera.position.sub(controls.target).multiplyScalar(Math.min(1.7,1/camera.aspect)).add(controls.target);
  }else{
    camera.position.copy(siteCenter).addScaledVector(dir,d);
  }
  controls.update();
  invalidate();
}
function setStatus(message,state){
  status.textContent=message;
  host.dataset.state=state;
}
function paintButtons(){
  for(const button of versionButtons){
    button.setAttribute('aria-pressed',String(button.dataset.version===visible));
    button.dataset.pending=String(button.dataset.version===pending);
  }
}
async function getModel(key){
  if(!models.has(key)){
    const url=new URL(variants[key].url,import.meta.url);
    models.set(key,loader.loadAsync(url.href).then(gltf=>gltf.scene).catch(error=>{models.delete(key);throw error;}));
  }
  return models.get(key);
}
async function selectVersion(key){
  if(visible===key && !pending)return;
  const request=++ticket;
  pending=key;
  paintButtons();
  setStatus('Carregando '+variants[key].name+'…','loading');
  try{
    initRenderer();
    const model=await getModel(key);
    if(request!==ticket)return;
    if(!visible)setInitialFrame(model);
    if(activeModel)scene.remove(activeModel);
    scene.add(model);
    activeModel=model;
    visible=key;
    host.dataset.version=visible;
    for(const button of viewButtons)button.disabled=false;
    setStatus(variants[key].name+' · Exterior','ready');
    invalidate();
  }catch(error){
    if(request!==ticket)return;
    console.warn('Comparador Aquarius 530:',error);
    setStatus('Não foi possível abrir '+variants[key].name+'. '+(visible?'A vista anterior continua aberta. ':'')+'Tente novamente ou consulte as imagens por setor.',visible?'ready':'failed');
  }finally{
    if(request===ticket){pending=null;paintButtons();}
  }
}
for(const button of versionButtons)button.addEventListener('click',()=>selectVersion(button.dataset.version));
for(const button of viewButtons)button.addEventListener('click',()=>showView(button.dataset.view));

// A página do comparador abre no existente; o mockup só baixa na primeira troca.
selectVersion('atual');
