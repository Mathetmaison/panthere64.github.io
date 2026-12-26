"use strict";
const GEO={"g1": {"pts": [[0, 0], [4, 0], [2, 2]], "c": [2.0, 0.6666666666666666], "a": -45, "dx": -0.7354, "dy": 0.5979, "f": 0.78}, "g2": {"pts": [[0, 0], [2, 2], [0, 4]], "c": [0.6666666666666666, 2.0], "a": 135, "dx": 2.0687, "dy": -0.7354, "f": 0.78}, "m": {"pts": [[4, 4], [2, 4], [4, 2]], "c": [3.3333333333333335, 3.3333333333333335], "a": -135, "dx": -1.3333, "dy": 0.5051, "f": 0.78}, "p1": {"pts": [[4, 0], [4, 2], [3, 1]], "c": [3.6666666666666665, 1.0], "a": 135, "dx": -0.9313, "dy": 2.4708, "f": 0.78}, "q": {"pts": [[2, 2], [3, 1], [4, 2], [3, 3]], "c": [3.0, 2.0], "a": 45, "dx": -0.4485, "dy": 0.5515, "f": 0.78}, "p2": {"pts": [[2, 2], [3, 3], [1, 3]], "c": [2.0, 2.6666666666666665], "a": -45, "dx": -0.7354, "dy": -0.299, "f": 0.78}, "l": {"pts": [[0, 4], [1, 3], [3, 3], [2, 4]], "c": [1.5, 3.5], "a": -45, "dx": -0.0515, "dy": -0.3969, "f": 0.78}}, NIV=[{"id": "6e", "court": "6e", "nom": "Sixième", "piece": "g1", "couleur": "#7db4ec"}, {"id": "5e", "court": "5e", "nom": "Cinquième", "piece": "g2", "couleur": "#8bd275"}, {"id": "4e", "court": "4e", "nom": "Quatrième", "piece": "m", "couleur": "#f6a07b"}, {"id": "3e", "court": "3e", "nom": "Troisième", "piece": "q", "couleur": "#f8d25f"}, {"id": "2de", "court": "2de", "nom": "Seconde", "piece": "l", "couleur": "#bda3ec"}, {"id": "1re", "court": "1re", "nom": "Première", "piece": "p1", "couleur": "#63cfc2"}, {"id": "tle", "court": "Tle", "nom": "Terminale", "piece": "p2", "couleur": "#f29ab6"}];
const $=i=>document.getElementById(i), el=(t,p,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;p&&p.append(e);return e};
const SVG="http://www.w3.org/2000/svg", sv=(t,p,a)=>{const e=document.createElementNS(SVG,t);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e};
const calme=matchMedia("(prefers-reduced-motion:reduce)").matches, attendre=ms=>new Promise(r=>setTimeout(r,ms));
const pts=P=>P.map(p=>p.join()).join(" ");
let moi=null, cat=null, cours=null;

// ---- dessin de l'accueil : un tangram, une pièce par niveau
for(const n of NIV){
  const o=GEO[n.piece], g=sv("g",$("tangram"),{});
  g.dataset.p=n.piece; g.style.transformOrigin=`${o.c[0]}px ${o.c[1]}px`;
  sv("polygon",g,{points:pts(o.pts),fill:n.couleur});
  sv("text",g,{x:o.c[0],y:o.c[1],class:/^p/.test(n.piece)?"petit":""}).textContent=n.court;
}
function maison(oui){
  $("tangram").classList.toggle("maison",oui);
  for(const g of $("tangram").children){const o=GEO[g.dataset.p];g.style.transform=oui?`translate(${o.dx}px,${o.dy}px) rotate(${o.a}deg) scale(${o.f})`:""}
}

// ---- code d'accès et déchiffrement
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const net=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
async function clair(cle,buf){const u=new Uint8Array(buf);return crypto.subtle.decrypt({name:"AES-GCM",iv:u.subarray(0,12)},cle,u.subarray(12))}
const cleDe=o=>crypto.subtle.importKey("raw",o,"AES-GCM",false,["decrypt"]);
async function lire(url){const r=await fetch(url,{cache:"no-cache"});if(!r.ok)throw new Error("reseau");return r}
async function verifier(code){
  const a=await (await lire("acces.json")).json();
  const m=await crypto.subtle.importKey("raw",new TextEncoder().encode(net(code)),"PBKDF2",false,["deriveBits"]);
  const k=await cleDe(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:b64(a.sel),iterations:a.tours},m,256));
  for(const c of a.codes){try{return JSON.parse(new TextDecoder().decode(await clair(k,b64(c))))}catch{}}
  return null;
}
const memo={
  lire(){for(const s of ["sessionStorage","localStorage"])try{const v=JSON.parse(window[s].getItem("acces"));if(v)return v}catch{}return null},
  ecrire(v,garder){try{window[garder?"localStorage":"sessionStorage"].setItem("acces",JSON.stringify(v))}catch{}},
  vider(){for(const s of ["sessionStorage","localStorage"])try{window[s].removeItem("acces")}catch{}}
};

$("form").onsubmit=async e=>{
  e.preventDefault(); const err=$("erreur"), b=$("entrer"); err.textContent="";
  const ch=["prenom","nom","code"].map($); ch.forEach(c=>c.removeAttribute("aria-invalid"));
  const v=ch.find(c=>!c.value.trim());
  if(v){v.setAttribute("aria-invalid","true");err.textContent={prenom:"Écris ton prénom.",nom:"Écris ton nom.",code:"Écris le code de ta classe."}[v.id];v.focus();return}
  b.disabled=true; b.textContent="Vérification…";
  try{
    const r=await verifier($("code").value);
    if(!r){$("code").setAttribute("aria-invalid","true");err.textContent="Ce code n’est pas le bon. Vérifie chaque mot et le nombre à la fin.";$("code").focus();$("code").select();return}
    moi={prenom:$("prenom").value.trim(),nom:$("nom").value.trim(),niveaux:r};
    memo.ecrire(moi,$("garder").checked); $("code").value="";
    if(!calme){maison(true);await attendre(1350)}
    await entrer(true);
  }catch{memo.vider();maison(false);err.textContent="Le site ne répond pas. Vérifie ta connexion puis réessaie."}
  finally{b.disabled=false;b.textContent="Entrer"}
};
$("sortir").onclick=()=>{memo.vider();moi=cat=cours=null;$("liste").replaceChildren();$("espace").hidden=true;$("accueil").hidden=false;$("form").reset();maison(false);history.replaceState(null,"",location.pathname);scrollTo(0,0);$("prenom").focus()};

// ---- espace de l'élève
async function entrer(focus){
  const h=location.hash.slice(1); await montrer(moi.niveaux.some(n=>n.id===h)?h:moi.niveaux[0].id);
  $("accueil").hidden=true; $("espace").hidden=false; scrollTo(0,0); if(focus)$("titre").focus({preventScroll:true});
}
async function montrer(id){
  const a=moi.niveaux.find(n=>n.id===id), n=NIV.find(n=>n.id===id), cle=await cleDe(b64(a.cle));
  const c=JSON.parse(new TextDecoder().decode(await clair(cle,await (await lire(a.f)).arrayBuffer())));
  cat=c; cours={id,cle};
  document.documentElement.style.setProperty("--c",n.couleur);
  $("bonjour").textContent="Bonjour "+moi.prenom; $("titre").textContent=n.nom;
  const P=GEO[n.piece].pts, X=P.map(p=>p[0]), Y=P.map(p=>p[1]), p=$("piece"); p.replaceChildren();
  p.setAttribute("viewBox",[Math.min(...X),Math.min(...Y),Math.max(...X)-Math.min(...X),Math.max(...Y)-Math.min(...Y)].join(" ")); sv("polygon",p,{points:pts(P)});
  const nav=$("niveaux"); nav.hidden=moi.niveaux.length<2; nav.replaceChildren();
  if(!nav.hidden)for(const x of moi.niveaux){const y=NIV.find(n=>n.id===x.id),b=el("button",nav,"",y.court);b.type="button";if(x.id===id)b.setAttribute("aria-current","page");b.onclick=()=>{history.replaceState(null,"","#"+x.id);montrer(x.id).catch(()=>avis("Le site ne répond pas. Vérifie ta connexion puis réessaie."))}}
  $("source").hidden=!["2de","1re","tle"].includes(id); $("q").value=""; lister();
}
const plat=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function lister(){
  const q=plat($("q").value).split(/\s+/).filter(Boolean), L=$("liste"); L.replaceChildren(); let nb=0;
  for(const s of cat.sections){
    const D=s.docs.filter(d=>{const t=plat([d.num,d.titre,d.detail,s.titre].join(" "));return q.every(m=>t.includes(m))});
    if(!D.length)continue; nb+=D.length;
    el("h2",L,"",s.titre); const u=el("ul",L);
    for(const d of D){
      const li=el("li",u); el("span",li,d.num?"num":"",d.num); const t=el("span",li,"t",d.titre); if(d.detail)el("small",t,"",d.detail);
      const A=el("div",li,"actes");
      for(const f of d.fichiers){
        const a=el("div",A,"acte"), o=el("button",a,"",f.nom), g=el("button",a); o.type=g.type="button";
        o.setAttribute("aria-label",`${f.nom} : ${d.titre}`); g.setAttribute("aria-label",`Télécharger ${f.pdf}`); g.title="Télécharger";
        const s=sv("svg",g,{viewBox:"0 0 24 24","aria-hidden":"true"}); sv("path",s,{d:"M12 4v11m-5-5 5 5 5-5M5 20h14"});
        o.onclick=()=>doc(f,a,true); g.onclick=()=>doc(f,a,false);
      }
    }
  }
  $("vide").hidden=nb>0; $("vide").textContent=nb?"":`Aucun document pour « ${$("q").value} ». Essaie un seul mot, par exemple « ${cat.exemple} ».`;
}
$("q").oninput=lister;
let tAvis; const avis=t=>{$("avis").textContent=t;clearTimeout(tAvis);tAvis=setTimeout(()=>$("avis").textContent="",5000)};
async function doc(f,boite,ouvrir){
  if(boite.getAttribute("aria-busy")==="true")return;
  // la fenêtre s'ouvre tout de suite, sinon le navigateur la bloque
  const w=ouvrir?window.open("","_blank"):null; if(w)w.document.title="Ouverture…";
  boite.setAttribute("aria-busy","true");
  try{
    const u=URL.createObjectURL(new Blob([await clair(cours.cle,await (await lire(f.f)).arrayBuffer())],{type:"application/pdf"}));
    if(w)w.location.replace(u); else{const a=el("a",document.body);a.href=u;a.download=f.pdf;a.click();a.remove()}
    setTimeout(()=>URL.revokeObjectURL(u),6e5);
  }catch{if(w)w.close();avis("Ce document ne s’ouvre pas. Vérifie ta connexion puis réessaie.")}
  finally{boite.removeAttribute("aria-busy")}
}
moi=memo.lire(); if(moi)entrer(false).catch(()=>{memo.vider();moi=null});
