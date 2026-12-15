/* The manager face bank.

   Every manager is a real face: ten portraits shot the same way (same studio, same light, same
   framing) and cut to one 3:4 bust, so a head looks like a person at 400px on the create screen
   and still reads at 28px in a mail row. The bank is art, not logic: build.cjs inlines the images
   and this module only decides which face a profile wears. */
(function(g){
'use strict';
const BANK=/* @MANAGER_FACES@ */ [];
const BY_ID=BANK.reduce((m,f)=>(m[f.id]=f,m),{});
/* A profile without a face id (a save from before the bank) still gets the same face every time:
   the same name and background always land on the same portrait. */
function seedOf(v){let h=2166136261;const s=String(v||'');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function list(gender){const want=gender==='Female'?'Female':'Male';const out=BANK.filter(f=>f.gender===want);return out.length?out:BANK;}
function byId(id){return BY_ID[id]||null;}
function of(p){
  const prof=p||{};
  if(prof.faceId&&BY_ID[prof.faceId])return BY_ID[prof.faceId];
  const pool=list(prof.gender);
  if(!pool.length)return null;
  const seed=seedOf([prof.name,prof.nation,prof.skin,prof.face,prof.hair,prof.beard].join('|'));
  return pool[seed%pool.length];
}
g.TLManagerFaces={bank:BANK,list,of,byId,seedOf};
})(window);
