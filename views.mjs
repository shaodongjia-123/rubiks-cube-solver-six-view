export const FACE_N={U:[0,1,0],R:[1,0,0],F:[0,0,1],D:[0,-1,0],L:[-1,0,0],B:[0,0,-1]};
export const N2F={}; for(const [f,n] of Object.entries(FACE_N)) N2F[n.join(',')]=f;
const geo=[];
function addFace(n,u,v){ for(let r=0;r<3;r++) for(let c=0;c<3;c++){ const pos=[0,0,0]; for(let k=0;k<3;k++) pos[k]=n[k]+u[k]*(c-1)+v[k]*(r-1); geo.push({pos,n:[...n]}); } }
addFace([0,1,0],[1,0,0],[0,0,1]); addFace([1,0,0],[0,0,-1],[0,-1,0]); addFace([0,0,1],[1,0,0],[0,-1,0]);
addFace([0,-1,0],[1,0,0],[0,0,-1]); addFace([-1,0,0],[0,0,1],[0,-1,0]); addFace([0,0,-1],[-1,0,0],[0,-1,0]);
const key=(p,n)=>p.join(',')+'|'+n.join(',');
const indexOf=new Map(geo.map((g,i)=>[key(g.pos,g.n),i]));
export function rotateRenorm(s,R){
  const out=new Array(54);
  for(let i=0;i<54;i++){ const g=geo[i]; const j=indexOf.get(key(R(g.pos),R(g.n))); out[j]=s[i]; }
  const centers=[4,13,22,31,40,49]; const faces='URFDLB'; const map={};
  centers.forEach((idx,k)=>{ map[out[idx]]=faces[k]; });
  return out.map(ch=>map[ch]).join('');
}
export function mapMovesBack(moves,Rinv){
  return moves.map(m=>{ const face='URFDLB'[(m/3)|0]; const orig=N2F[Rinv(FACE_N[face]).join(',')]; return 'URFDLB'.indexOf(orig)*3+(m%3); });
}
export const ID=([x,y,z])=>[x,y,z];
export const ROTX=([x,y,z])=>[x,-z,y]; export const ROTXinv=([x,y,z])=>[x,z,-y];
export const ROTZ=([x,y,z])=>[-y,x,z]; export const ROTZinv=([x,y,z])=>[y,-x,z];
import { Cube } from './cube.mjs';
export function invertCube(c){
  const inv=new Cube();
  for(let i=0;i<8;i++) inv.cp[c.cp[i]]=i;
  for(let i=0;i<12;i++) inv.ep[c.ep[i]]=i;
  for(let i=0;i<8;i++) inv.co[i]=(3-c.co[inv.cp[i]])%3;
  for(let i=0;i<12;i++) inv.eo[i]=c.eo[inv.ep[i]];
  return inv;
}
export function invertMoves(moves){ return [...moves].reverse().map(m=> ((m/3)|0)*3 + [2,1,0][m%3]); }
