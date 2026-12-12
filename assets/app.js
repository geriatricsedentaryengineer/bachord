/*! bachordview — browser-based sheet music player & editor. Runs entirely on the client. */

{
/* ============================ helpers ============================ */
const $=s=>document.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const num=(el,sel)=>{const e=el.querySelector(sel);return e?parseFloat(e.textContent):0;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let toastT;
function toast(msg,ms=3200){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,ms);}
function busy(on,txt){$('#busy').hidden=!on;if(txt)$('#busyT').textContent=txt;}
const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const STEPS='CDEFGAB';
const SP_S=[['C',0],['C',1],['D',0],['D',1],['E',0],['F',0],['F',1],['G',0],['G',1],['A',0],['A',1],['B',0]];
const SP_F=[['C',0],['D',-1],['D',0],['E',-1],['E',0],['F',0],['G',-1],['G',0],['A',-1],['A',0],['B',-1],['B',0]];
const spell=(m,f)=>{const[s,a]=(f<0?SP_F:SP_S)[((m%12)+12)%12];return{step:s,alter:a,octave:Math.floor(m/12)-1};};
const pname=m=>{const p=spell(m,0);return p.step+(p.alter?'♯':'')+p.octave;};
const TYPEQ={whole:4,half:2,quarter:1,eighth:.5,'16th':.25,'32nd':.125,'64th':.0625,breve:8};
const DYN={pppp:.18,ppp:.25,pp:.33,p:.43,mp:.53,mf:.63,f:.75,ff:.86,fff:.95,ffff:1,sf:.85,sfz:.85,fz:.85,fp:.75};
const lowerBound=(a,q)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m].q<q-1e-7)lo=m+1;else hi=m;}return lo;};
const lastLE=(a,q)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<=q+1e-7)lo=m+1;else hi=m;}return lo-1;};

/* ============================ state ============================ */
const S={doc:null,orig:'',title:'',notes:[],play:[],beats:[],mStart:[],nM:0,endQ:0,
  segQ:[0],segSec:[0],segBpm:[120],baseBpm:120,bpm:120,speed:1,
  sel:null,undo:[],redo:[],muted:new Set(),staves:[],stamps:[],cIdx:0,gmap:new Map(),hot:[],
  loop:{on:false,a:0,b:0,fa:1,fb:1},metro:false,countIn:false,follow:true,transpose:0,zoom:1,
  layout:innerWidth<700?'Endless':'A4_P',partInst:[],parts:[],partVol:[],partPan:[],solo:new Set(),a4:440,swing:.5,human:0,vowelMode:'lyrics',rainbow:false,trainer:{on:false,from:.6,step:.05,to:1},vol:.8,reverb:.22,
  playing:false,A:{q:0,t:0},prevA:null,ni:0,bi:0,pos:0,endAt:0,vis:[],orig:null,origImgs:[],midiOut:null};

/* ============================ OSMD ============================ */
const scoreEl=$('#score');
let osmd=null;
function makeOSMD(){
  osmd=new opensheetmusicdisplay.OpenSheetMusicDisplay(scoreEl,{backend:'svg',autoResize:false,drawTitle:true,
    pageFormat:S.layout,pageBackgroundColor:'#FFFFFF',followCursor:false,
    cursorsOptions:[{type:0,color:'#ff5a36',alpha:0.22,follow:false}]});
}
const serialize=()=>new XMLSerializer().serializeToString(S.doc);

async function loadXml(xml,{fresh=true,keepScroll=false}={}){
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.querySelector('parsererror'))throw new Error('This file is not valid MusicXML.');
  if(doc.documentElement.tagName==='score-timewise')throw new Error('Timewise MusicXML is not supported — export as partwise.');
  if(doc.documentElement.tagName!=='score-partwise')throw new Error('No MusicXML score found in this file.');
  S.doc=doc;
  if(fresh){S.orig=xml;S.undo=[];S.redo=[];S.sel=null;S.transpose=0;S.muted.clear();S.parts=[];}
  await renderDoc(keepScroll);
  if(fresh){
    S.bpm=Math.round(S.baseBpm);$('#bpm').value=S.bpm;updBps();
    S.pos=0;S.loop.fa=1;S.loop.fb=S.nM;$('#lA').value=1;$('#lB').value=S.nM;setLoopRange();
    $('#sheet').scrollTop=0;buildParts();loadUsed();
  }
  updUndo();$('#trV').textContent=(S.transpose>0?'+':'')+S.transpose;
}
async function renderDoc(keepScroll){
  const sc=$('#sheet').scrollTop;
  const wasPlaying=S.playing;
  await osmd.load(serialize());
  osmd.zoom=S.zoom;
  osmd.render();
  afterRender();
  if(keepScroll)$('#sheet').scrollTop=sc;
  if(wasPlaying&&E){const now=E.ac.currentTime;const q=nowQ();S.A={q,t:now};S.prevA=null;S.ni=lowerBound(S.play,qAtTime(now+LOOK));S.bi=lowerBound(S.beats,qAtTime(now+LOOK));}
}
function afterRender(){
  analyze();buildStamps();mapGraphics();applySel();
  const t=S.title||'Untitled score';$('#ttl').textContent=t;document.title=t+' · bachordview';
  $('#pos').max=Math.max(1,Math.round(S.endQ*100));updTime(true);$('#jmp').max=S.nM;saveScore();
}

/* ================= analyze MusicXML → timed notes ================= */
function unitQ(u){return TYPEQ[u]||1;}
function pitchMidi(pe){const st=pe.querySelector('step').textContent.trim();const al=parseFloat(pe.querySelector('alter')?.textContent||0);const oc=parseInt(pe.querySelector('octave').textContent);return (oc+1)*12+STEP[st]+Math.round(al);}
function analyze(){
  const doc=S.doc;
  S.title=(doc.querySelector('work > work-title')?.textContent||doc.querySelector('movement-title')?.textContent||'').trim();
  const names={};doc.querySelectorAll('part-list > score-part').forEach(sp=>names[sp.getAttribute('id')]=(sp.querySelector('part-name')?.textContent||'').trim());
  const parts=[...doc.querySelectorAll('score-partwise > part')];
  const notes=[],tempo=[],tsig=[],xmlLen=[],harm=[];let base=0;const staves=[],pinfo=[];
  parts.forEach((p,pi)=>{
    let div=1,nst=1,chrom=0,fifths=0,vel=.65,maxSt=1;
    const ms=[...p.children].filter(c=>c.tagName==='measure');
    ms.forEach((m,mi)=>{
      let pos=0,last=0,max=0;
      for(const c of m.children){
        const t=c.tagName;
        if(t==='attributes'){
          const d=num(c,'divisions');if(d)div=d;
          const s=num(c,'staves');if(s){nst=s;maxSt=Math.max(maxSt,s);}
          const ch=c.querySelector('transpose > chromatic');if(ch)chrom=parseInt(ch.textContent)+12*parseInt(c.querySelector('transpose > octave-change')?.textContent||0);
          const k=c.querySelector('key > fifths');if(k)fifths=parseInt(k.textContent);
          const tm=c.querySelector('time');
          if(tm&&pi===0&&tm.querySelector('beats')){const b=tm.querySelector('beats').textContent.split('+').reduce((a,x)=>a+(parseInt(x)||0),0);tsig[mi]=[b||4,parseInt(tm.querySelector('beat-type')?.textContent)||4];}
        }else if(t==='note'){
          const chord=!!c.querySelector(':scope > chord'),grace=!!c.querySelector(':scope > grace');
          const dur=num(c,':scope > duration');
          const start=chord?last:pos;
          const pe=c.querySelector(':scope > pitch'),un=c.querySelector(':scope > unpitched');
          const w=pe?pitchMidi(pe):null;
          const st=parseInt(c.querySelector(':scope > staff')?.textContent)||1;
          const ties=[...c.querySelectorAll(':scope > tie')].map(x=>x.getAttribute('type'));
          const ly=c.querySelector(':scope > lyric > text');
          let v=vel;if(c.getAttribute('dynamics'))v=clamp(parseFloat(c.getAttribute('dynamics'))/100*.7,.1,1);
          notes.push({el:c,part:pi,staff:base+st-1,lst:st,mi,off:start/div,dur:dur/div,wmidi:w,midi:w==null?null:w+chrom,chrom,
            rest:!pe&&!un,perc:!!un,grace,chord,lyric:ly?ly.textContent.trim():'',tS:ties.includes('start'),tE:ties.includes('stop'),vel:v,fifths,div});
          if(!chord&&!grace){last=pos;pos+=dur;}
        }else if(t==='harmony'){const rs=c.querySelector('root > root-step');
          if(rs){const bs=c.querySelector('bass > bass-step');harm.push({mi,off:(pos+num(c,':scope > offset'))/div,pc:(STEP[rs.textContent.trim()]+Math.round(num(c,'root > root-alter'))+12)%12,
            kind:(c.querySelector('kind')?.textContent||'major').trim(),bass:bs?(STEP[bs.textContent.trim()]+Math.round(num(c,'bass > bass-alter'))+12)%12:null});}
        }else if(t==='backup'){pos-=num(c,'duration');}
        else if(t==='forward'){pos+=num(c,'duration');}
        else if(t==='direction'||t==='sound'){
          const snd=t==='sound'?c:c.querySelector('sound');const off=num(c,':scope > offset');
          if(snd&&snd.getAttribute('tempo'))tempo.push({mi,off:(pos+off)/div,bpm:parseFloat(snd.getAttribute('tempo'))});
          else if(t==='direction'){const mt=c.querySelector('metronome');if(mt){const pm=parseFloat(mt.querySelector('per-minute')?.textContent);if(pm>0)tempo.push({mi,off:pos/div,bpm:pm*unitQ(mt.querySelector('beat-unit')?.textContent)*(mt.querySelector('beat-unit-dot')?1.5:1)});}}
          if(snd&&snd.getAttribute('dynamics'))vel=clamp(parseFloat(snd.getAttribute('dynamics'))/100*.7,.1,1);
          const dy=c.querySelector('dynamics');if(dy&&dy.firstElementChild&&DYN[dy.firstElementChild.tagName])vel=DYN[dy.firstElementChild.tagName];
        }
        if(pos>max)max=pos;
      }
      xmlLen[mi]=Math.max(xmlLen[mi]||0,max/div);
    });
    const nm=names[p.getAttribute('id')]||('Part '+(pi+1));
    pinfo.push({name:nm,staves:Array.from({length:maxSt},(_,j)=>base+j),sp:S.doc.querySelector('part-list > score-part[id="'+p.getAttribute('id')+'"]')});
    for(let j=0;j<maxSt;j++)staves.push({name:nm+(maxSt>1?' · '+(maxSt===2?['Right hand','Left hand'][j]:'Staff '+(j+1)):''),idx:base+j});
    base+=maxSt;
  });
  pinfo.forEach((p,i)=>{const ns=notes.filter(n=>n.part===i&&n.midi!=null);p.lyr=ns.some(n=>n.lyric);p.avg=ns.length?ns.reduce((a,n)=>a+n.midi,0)/ns.length:60;p.auto=detectInst(p.sp,p);});
  // measure starts — taken from OSMD's own model so cursor and audio stay in sync
  const nM=xmlLen.length;const osm=osmd?.Sheet?.SourceMeasures||[];
  const mStart=[];let acc=0;
  const useO=osm.length===nM&&nM>0;
  for(let i=0;i<nM;i++){if(useO){mStart[i]=osm[i].AbsoluteTimestamp.RealValue*4;}else{mStart[i]=acc;acc+=xmlLen[i]||0;}}
  let lastLen=xmlLen[nM-1]||0;if(useO&&osm[nM-1].Duration)lastLen=Math.max(lastLen,osm[nM-1].Duration.RealValue*4);
  const endQ=nM?mStart[nM-1]+lastLen:0;
  for(const n of notes)n.q=mStart[n.mi]+n.off;
  // ties → one sustained note
  const sorted=notes.slice().sort((a,b)=>a.q-b.q);const open=new Map();
  for(const n of sorted){n.pdur=n.dur;n.skip=false;if(n.rest||n.grace||n.midi==null)continue;
    const k=n.part+'|'+n.staff+'|'+n.midi;
    if(n.tE&&open.has(k)){const o=open.get(k);o.pdur=n.q+n.dur-o.q;n.skip=true;if(!n.tS)open.delete(k);}
    else if(n.tS)open.set(k,n);}
  // lyric vowels for singing voices (melismas keep the previous vowel)
  const lastV={};for(const n of sorted){if(n.rest||n.grace)continue;if(n.lyric){n.vw=vowelOf(n.lyric);n.cons=consOf(n.lyric);lastV[n.part]=n.vw;}else{n.vw=lastV[n.part]||'a';n.cons=null;}}
  // chord symbols → an extra accompaniment part
  const chordNotes=[];
  const hs=harm.map(h=>({...h,q:(mStart[h.mi]||0)+h.off})).sort((a,b)=>a.q-b.q).filter((h,i,a)=>!i||Math.abs(h.q-a[i-1].q)>1e-6);
  if(hs.length){const P=pinfo.length,vst=staves.length;pinfo.push({name:'Chord symbols',staves:[vst],auto:'piano',virtual:true});staves.push({name:'Chord symbols',idx:vst});
    hs.forEach((h,i)=>{const dur=(i+1<hs.length?hs[i+1].q:endQ)-h.q;if(dur<=0||h.kind==='none')return;
      const iv=CHORD[h.kind]||(h.kind.startsWith('minor')?[0,3,7]:[0,4,7]);const tones=[36+(h.bass!=null?h.bass:h.pc)];
      for(const x of iv){if(x===0&&iv.length>2)continue;let m=48+h.pc+x;while(m<55)m+=12;while(m>71)m-=12;if(!tones.includes(m))tones.push(m);}
      for(const m of tones)chordNotes.push({q:h.q,pdur:dur,midi:m,vel:.4,part:P,staff:vst,perc:false,vw:'a'});});}
  if(pinfo.length!==S.parts.length||pinfo.some((x,i)=>x.name!==S.parts[i].name)){S.partInst=pinfo.map(x=>x.auto);S.partVol=[];S.partPan=[];S.solo.clear();}
  S.notes=notes;S.staves=staves;S.parts=pinfo;S.mStart=mStart;S.nM=nM;S.endQ=endQ;
  S.play=sorted.filter(n=>!n.rest&&!n.skip&&!n.grace&&(n.midi!=null||n.perc)).concat(chordNotes).sort((a,b)=>a.q-b.q);
  // metronome beats
  const beats=[];let ts=[4,4];
  for(let i=0;i<nM;i++){if(tsig[i])ts=tsig[i];const u=4/ts[1];const len=(i<nM-1?mStart[i+1]:endQ)-mStart[i];
    for(let b=0;b*u<len-1e-6;b++)beats.push({q:mStart[i]+b*u,acc:b===0});}
  S.beats=beats;S.tsig=tsig;
  // tempo map
  const tq=tempo.map(t=>({q:(mStart[t.mi]||0)+t.off,bpm:t.bpm})).filter(t=>t.bpm>0).sort((a,b)=>a.q-b.q);
  const first=tq.length?tq[0].bpm:120;
  const segs=[{q:0,bpm:first}];for(const t of tq){const l=segs[segs.length-1];if(t.q<=l.q+1e-6)l.bpm=t.bpm;else if(Math.abs(t.bpm-l.bpm)>1e-6)segs.push(t);}
  S.segQ=segs.map(s=>s.q);S.segBpm=segs.map(s=>s.bpm);S.segSec=[0];
  for(let i=1;i<segs.length;i++)S.segSec[i]=S.segSec[i-1]+(segs[i].q-segs[i-1].q)*60/segs[i-1].bpm;
  S.baseBpm=first;
}
function seg(q){let i=lastLE(S.segQ,q);return i<0?0:i;}
function secOf(q){const i=seg(q);return S.segSec[i]+(q-S.segQ[i])*60/S.segBpm[i];}
function qOf(sec){let i=lastLE(S.segSec,sec);if(i<0)i=0;return S.segQ[i]+(sec-S.segSec[i])*S.segBpm[i]/60;}
const fac=()=>(S.bpm/S.baseBpm)*S.speed;
const timeOf=q=>S.A.t+(secOf(q)-secOf(S.A.q))/fac();
const qAtTime=t=>t<=S.A.t?S.A.q:qOf(secOf(S.A.q)+(t-S.A.t)*fac());

/* ================= cursor ================= */
const stepIt=it=>it.moveToNextVisibleVoiceEntry?it.moveToNextVisibleVoiceEntry(false):it.moveToNext();
function buildStamps(){
  S.stamps=[];S.cIdx=0;const c=osmd.cursor;if(!c)return;
  try{c.show();c.reset();const it=c.Iterator;let g=0;
    while(!it.EndReached&&g++<200000){S.stamps.push(it.currentTimeStamp.RealValue*4);stepIt(it);}
    c.reset();}catch(e){S.stamps=[];}
  clearHot();
}
function clearHot(){for(const g of S.hot)g.classList.remove('hot');S.hot=[];}
function moveCursorTo(q,follow){
  const c=osmd?.cursor;if(!c||!S.stamps.length)return;
  const k=Math.max(0,lastLE(S.stamps,q));if(k===S.cIdx)return;
  if(k<S.cIdx){c.reset();S.cIdx=0;}
  while(S.cIdx<k&&!c.Iterator.EndReached){stepIt(c.Iterator);S.cIdx++;}
  c.update();
  clearHot();
  if(S.playing){try{for(const gn of c.GNotesUnderCursor()){const g=gn.getSVGGElement?.();if(g){g.classList.add('hot');S.hot.push(g);}}}catch(e){}}
  if(follow&&S.follow&&c.cursorElement){const r=c.cursorElement.getBoundingClientRect(),w=$('#sheet').getBoundingClientRect();
    if(r.top<w.top+40||r.bottom>w.bottom-30)$('#sheet').scrollBy({top:r.top-w.top-w.height*.28,behavior:'smooth'});}
}

/* ============ map rendered notes ↔ XML <note> elements ============ */
function mapGraphics(){
  S.gmap=new Map();for(const n of S.notes)n.g=null;
  const gs=osmd.GraphicSheet;if(!gs)return;
  const staffs=osmd.Sheet.Staffs;const mIdx=new Map();osmd.Sheet.SourceMeasures.forEach((m,i)=>mIdx.set(m,i));
  const mine=new Map();
  for(const n of S.notes){if(n.grace)continue;const k=n.mi+'|'+n.staff+'|'+n.off.toFixed(3);(mine.get(k)||mine.set(k,[]).get(k)).push(n);}
  const theirs=new Map();
  for(const row of gs.MeasureList||[])for(const gm of row||[]){if(!gm)continue;
    for(const se of gm.staffEntries||[])for(const gve of se.graphicalVoiceEntries||[])for(const gn of gve.notes||[]){
      const sn=gn.sourceNote;if(!sn)continue;
      try{if(sn.ParentVoiceEntry?.IsGrace)continue;
        const mi=sn.SourceMeasure?(sn.SourceMeasure.measureListIndex??mIdx.get(sn.SourceMeasure)):undefined;
        const st=staffs.indexOf(sn.ParentStaff);const ts=(sn.ParentStaffEntry?.Timestamp||sn.ParentVoiceEntry?.Timestamp).RealValue*4;
        const k=mi+'|'+st+'|'+ts.toFixed(3);(theirs.get(k)||theirs.set(k,[]).get(k)).push({gn,rest:sn.isRest(),ht:sn.isRest()?0:sn.halfTone});
      }catch(e){}
    }}
  for(const [k,arr] of theirs){const m=mine.get(k);if(!m)continue;
    const pair=(a,b)=>{for(let i=0;i<Math.min(a.length,b.length);i++){const g=a[i].gn.getSVGGElement?.();if(!g)continue;b[i].g=g;(S.gmap.get(g)||S.gmap.set(g,[]).get(g)).push(b[i]);}};
    pair(arr.filter(x=>x.rest),m.filter(n=>n.rest));
    pair(arr.filter(x=>!x.rest).sort((a,b)=>a.ht-b.ht),m.filter(n=>!n.rest).sort((a,b)=>(a.wmidi??0)-(b.wmidi??0)));
  }
}
scoreEl.addEventListener('click',e=>{
  let el=e.target,recs=null;
  while(el&&el!==scoreEl){if(S.gmap.has(el)){recs=S.gmap.get(el);break;}el=el.parentNode;}
  if(!recs){if(S.sel){S.sel=null;applySel();}return;}
  let rec=recs[0];
  if(recs.length>1){const sorted=recs.slice().sort((a,b)=>(a.wmidi??0)-(b.wmidi??0));
    const heads=[...el.querySelectorAll('.vf-notehead')];const h=e.target.closest('.vf-notehead');const i=heads.indexOf(h);
    rec=i>=0&&sorted[i]?sorted[i]:sorted[sorted.length-1];}
  select(rec,true);
});
function recOf(el){return S.notes.find(n=>n.el===el);}
function select(rec,jump){
  S.sel=rec?rec.el:null;applySel();
  if(!rec)return;
  if(rec.midi!=null)preview(rec.midi,rec.part);
  if(jump)seek(rec.q);
}
function applySel(){
  scoreEl.querySelectorAll('.sel').forEach(x=>x.classList.remove('sel'));
  const r=S.sel&&recOf(S.sel);
  if(!r){$('#edit').hidden=true;S.sel=null;return;}
  if(r.g)r.g.classList.add('sel');
  $('#edit').hidden=false;
  $('#eName').innerHTML=(r.rest?'Rest':esc(pname(r.wmidi)))+'<small>Bar '+(r.mi+1)+'</small>';
}

/* ================= audio engine ================= */
const PARTIALS={glottal:Array.from({length:60},(_,i)=>1/Math.pow(i+1,1.05)),piano:[1,.62,.36,.25,.15,.1,.07,.05,.03,.02],ep:[1,.14,.05,0,0,0,0,.04],organ:[1,.75,.5,0,.35,0,.25,.2],mar:[1,0,0,.35,0,0,0,0,0,.12]};
/* Sampled instruments: real recordings (tonejs-instruments, CC BY 3.0), shipped as samples/<file>.js and loaded on demand.
   sus = sustained (looped while held), rel = release seconds, g = level trim, gm = General MIDI program for MIDI out/export. */
const INS={
  piano:{n:'Grand piano',file:'piano',rel:.25,g:.95,gm:0},
  harp:{n:'Harp',file:'harp',rel:.6,g:.95,gm:46},
  'guitar-nylon':{n:'Classical guitar',file:'guitar-nylon',rel:.3,g:1,gm:24},
  'guitar-acoustic':{n:'Acoustic guitar',file:'guitar-acoustic',rel:.3,g:.95,gm:25},
  'guitar-electric':{n:'Electric guitar',file:'guitar-electric',rel:.2,g:.9,gm:27},
  'bass-electric':{n:'Electric bass',file:'bass-electric',rel:.15,g:1,gm:33},
  violin:{n:'Violin / viola',file:'violin',sus:1,a:.03,rel:.22,g:.8,gm:40},
  cello:{n:'Cello',file:'cello',sus:1,a:.03,rel:.25,g:.85,gm:42},
  contrabass:{n:'Double bass',file:'contrabass',sus:1,a:.03,rel:.25,g:.95,gm:43},
  flute:{n:'Flute',file:'flute',sus:1,a:.03,rel:.15,g:.85,gm:73},
  clarinet:{n:'Clarinet / oboe',file:'clarinet',sus:1,a:.02,rel:.12,g:.85,gm:71},
  saxophone:{n:'Saxophone',file:'saxophone',sus:1,a:.02,rel:.12,g:.8,gm:65},
  bassoon:{n:'Bassoon',file:'bassoon',sus:1,a:.02,rel:.12,g:.9,gm:70},
  trumpet:{n:'Trumpet',file:'trumpet',sus:1,a:.015,rel:.12,g:.8,gm:56},
  'french-horn':{n:'French horn',file:'french-horn',sus:1,a:.03,rel:.18,g:.85,gm:60},
  trombone:{n:'Trombone',file:'trombone',sus:1,a:.02,rel:.15,g:.85,gm:57},
  tuba:{n:'Tuba',file:'tuba',sus:1,a:.02,rel:.15,g:.95,gm:58},
  organ:{n:'Pipe organ',file:'organ',sus:1,a:.01,rel:.12,g:.75,gm:19},
  harmonium:{n:'Harmonium / accordion',file:'harmonium',sus:1,a:.02,rel:.12,g:.75,gm:21},
  xylophone:{n:'Xylophone / mallets',file:'xylophone',rel:.3,g:.9,gm:13},
  'v-soprano':{n:'Soprano',vox:'soprano',g:1,gm:52},'v-mezzo':{n:'Mezzo-soprano',vox:'mezzo',g:1,gm:52},'v-alto':{n:'Alto',vox:'alto',g:1,gm:52},
  'v-tenor':{n:'Tenor',vox:'tenor',g:1,gm:52},'v-baritone':{n:'Baritone',vox:'baritone',g:1.05,gm:52},'v-bass':{n:'Bass',vox:'bass',g:1.1,gm:52},
  choir:{n:'Choir (voice by range)',vox:'auto',ens:3,g:.8,gm:52},
  'syn-piano':{n:'Synth piano',syn:1,w:'piano',a:.003,d:1.1,s:0,r:.09,cut:9,fd:.6,g:.24,gm:0},
  'syn-ep':{n:'Synth electric piano',syn:1,w:'ep',a:.002,d:1.6,s:0,r:.15,cut:6,fd:1,g:.24,gm:4},
  'syn-strings':{n:'Synth strings',syn:1,w:'sawtooth',a:.12,d:0,s:1,r:.32,cut:3.2,det:7,g:.11,gm:48},
  'syn-organ':{n:'Synth organ',syn:1,w:'organ',a:.012,d:0,s:1,r:.05,cut:14,g:.12,gm:16},
  'syn-mar':{n:'Synth marimba',syn:1,w:'mar',a:.002,d:.28,s:0,r:.06,cut:12,g:.34,gm:12},
  'syn-chip':{n:'8-bit lead',syn:1,w:'square',a:.002,d:0,s:1,r:.03,cut:20,g:.08,gm:80}};
const KW=[[/contrabass|double ?bass|kontrabass|string ?bass|upright bass|contrebasse/,'contrabass'],[/bassoon|fagott|basson/,'bassoon'],[/cello|violoncel/,'cello'],
  [/viol|fiddle|geige/,'violin'],[/piccolo|flute|fl[öo]te|recorder|pan ?pipe|fife|whistle/,'flute'],[/clarinet|klarinette|clarinette|oboe|hautbois|english horn|cor anglais|shawm/,'clarinet'],
  [/sax/,'saxophone'],[/trumpet|cornet|flugel|trompete|trompette/,'trumpet'],[/trombone|posaune/,'trombone'],[/tuba|euphonium|sousaphone|baritone horn/,'tuba'],
  [/horn|cor\b/,'french-horn'],[/harp|harfe|harpe/,'harp'],[/nylon|classical guitar/,'guitar-nylon'],[/electric guitar|e-gitarre|guitar\.electric|dist/,'guitar-electric'],
  [/guitar|gitarre|guitare|banjo|mandolin|ukulele|lute/,'guitar-acoustic'],[/harmonium|accordion|akkordeon|accordéon|melodica|concertina|bandoneon/,'harmonium'],
  [/organ|orgel|orgue/,'organ'],[/xylo|marimba|glock|vibraphone|celesta|bells|carillon|mallet/,'xylophone'],[/piano|klavier|keyboard|harpsichord|cembalo|clavecin/,'piano'],
  [/soprano|sopran|mezzo|alto|contralto|countertenor|tenor|baritone|bariton|choir|chorus|voice|vocal|singer|chant|voix|coro|stimme/,'VOICE'],[/bass/,'bass-electric'],[/string/,'violin'],[/brass/,'french-horn'],[/wind|reed/,'clarinet']];
function gmToInst(p){
  const R=[[7,'piano'],[15,'xylophone'],[20,'organ'],[23,'harmonium'],[24,'guitar-nylon'],[25,'guitar-acoustic'],[31,'guitar-electric'],[32,'contrabass'],[39,'bass-electric'],
    [41,'violin'],[42,'cello'],[43,'contrabass'],[45,'violin'],[46,'harp'],[47,'contrabass'],[51,'violin'],[54,'choir'],[55,'violin'],[56,'trumpet'],[57,'trombone'],[58,'tuba'],
    [59,'trumpet'],[63,'french-horn'],[67,'saxophone'],[69,'clarinet'],[70,'bassoon'],[71,'clarinet'],[79,'flute'],[87,'syn-chip'],[95,'syn-strings']];
  for(const [hi,k] of R)if(p<=hi)return k;return 'piano';
}
const VOX=[[/soprano|sopran|treble voice|cantus|superius/,'v-soprano'],[/mezzo/,'v-mezzo'],[/contralto|alto|countertenor|altus/,'v-alto'],[/tenor/,'v-tenor'],[/baritone|bariton/,'v-baritone'],[/bass|basso|bajo/,'v-bass']];
const byRange=a=>a>=67?'v-soprano':a>=63?'v-mezzo':a>=59?'v-alto':a>=55?'v-tenor':a>=51?'v-baritone':'v-bass';
function detectInst(sp,info={}){
  if(!sp)return 'piano';
  const txt=[...sp.querySelectorAll('part-name, part-abbreviation, instrument-name, instrument-sound')].map(x=>x.textContent).join(' ').toLowerCase();
  const sung=/(^|\s)voice/.test(sp.querySelector('instrument-sound')?.textContent||'')||(info.lyr&&!/sax|horn|trumpet|trombone|clarinet|flute|guitar|piano|organ|violin|viola|cello|recorder|oboe|bassoon|harp|tuba/.test(txt));
  const voice=()=>{for(const [re,k] of VOX)if(re.test(txt))return k;return /choir|chorus|coro|chor\b/.test(txt)?'choir':byRange(info.avg||60);};
  if(sung)return voice();
  for(const [re,k] of KW)if(re.test(txt))return k==='VOICE'?voice():k;
  const prog=parseInt(sp.querySelector('midi-program')?.textContent);
  return prog>0?gmToInst(prog-1):'piano';
}
const CHORD={major:[0,4,7],minor:[0,3,7],augmented:[0,4,8],diminished:[0,3,6],dominant:[0,4,7,10],'major-seventh':[0,4,7,11],'minor-seventh':[0,3,7,10],
  'diminished-seventh':[0,3,6,9],'augmented-seventh':[0,4,8,10],'half-diminished':[0,3,6,10],'major-minor':[0,3,7,11],'major-sixth':[0,4,7,9],'minor-sixth':[0,3,7,9],
  'dominant-ninth':[0,4,7,10,14],'major-ninth':[0,4,7,11,14],'minor-ninth':[0,3,7,10,14],'dominant-11th':[0,4,7,10,14,17],'dominant-13th':[0,4,7,10,14,21],
  'suspended-second':[0,2,7],'suspended-fourth':[0,5,7],power:[0,7],pedal:[0],other:[0,4,7]};
function vowelOf(txt){const t=txt.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');const m=t.match(/[aeiouy]+/);if(!m)return 'u';const g=m[0];
  if(g[0]==='a')return g.startsWith('au')||g.startsWith('aw')?'o':'a';if(g[0]==='e')return g==='ee'||g==='ea'?'i':'e';
  if(g[0]==='o')return g.startsWith('oo')||g.startsWith('ou')?'u':'o';if(g[0]==='u')return 'u';return 'i';}
function consOf(txt){const c=txt.toLowerCase().replace(/[^a-zß]/g,'');if(/^(s|z|c[eiy]|sh|sch|f|x|ß|th|h)/.test(c))return 's';if(/^(t|k|p|d|b|g|c|q|ch|j)/.test(c))return 't';return null;}
// Formant tables (Hz, dB, bandwidth) for the five vowels — classic choral singing values
const FMT={
  soprano:{a:[[800,1150,2900,3900,4950],[0,-6,-32,-20,-50],[80,90,120,130,140]],e:[[350,2000,2800,3600,4950],[0,-20,-15,-40,-56],[60,100,120,150,200]],i:[[270,2140,2950,3900,4950],[0,-12,-26,-26,-44],[60,90,100,120,120]],o:[[450,800,2830,3800,4950],[0,-11,-22,-22,-50],[70,80,100,130,135]],u:[[325,700,2700,3800,4950],[0,-16,-35,-40,-60],[50,60,170,180,200]]},
  alto:{a:[[800,1150,2800,3500,4950],[0,-4,-20,-36,-60],[80,90,120,130,140]],e:[[400,1600,2700,3300,4950],[0,-24,-30,-35,-60],[60,80,120,150,200]],i:[[350,1700,2700,3700,4950],[0,-20,-30,-36,-60],[50,100,120,150,200]],o:[[450,800,2830,3500,4950],[0,-9,-16,-28,-55],[70,80,100,130,135]],u:[[325,700,2530,3500,4950],[0,-12,-30,-40,-64],[50,60,170,180,200]]},
  tenor:{a:[[650,1080,2650,2900,3250],[0,-6,-7,-8,-22],[80,90,120,130,140]],e:[[400,1700,2600,3200,3580],[0,-14,-12,-14,-20],[70,80,100,120,120]],i:[[290,1870,2800,3250,3540],[0,-15,-18,-20,-30],[40,90,100,120,120]],o:[[400,800,2600,2800,3000],[0,-10,-12,-12,-26],[40,80,100,120,120]],u:[[350,600,2700,2900,3300],[0,-20,-17,-14,-26],[40,60,100,120,120]]},
  bass:{a:[[600,1040,2250,2450,2750],[0,-7,-9,-9,-20],[60,70,110,120,130]],e:[[400,1620,2400,2800,3100],[0,-12,-9,-12,-18],[40,80,100,120,120]],i:[[250,1750,2600,3050,3340],[0,-30,-16,-22,-28],[60,90,100,120,120]],o:[[400,750,2400,2600,2900],[0,-11,-21,-20,-40],[40,80,100,120,120]],u:[[350,600,2400,2675,2950],[0,-20,-32,-28,-36],[40,80,100,120,120]]}};
(function(){const mix=(A,B)=>{const o={};for(const v in A)o[v]=A[v].map((r,i)=>r.map((x,j)=>(x+B[v][i][j])/2));return o;};FMT.mezzo=mix(FMT.soprano,FMT.alto);FMT.baritone=mix(FMT.tenor,FMT.bass);})();
const BANK={},loading={};
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>{s.remove();rej(new Error('Could not load '+src));};document.head.appendChild(s);});}
async function decodeBank(file){
  const data=window.BACHORDVIEW_SAMPLES[file];const dc=new OfflineAudioContext(1,1,44100);const list=[];
  for(const [m,b64] of Object.entries(data)){
    const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    const buf=await dc.decodeAudioData(u.buffer);const d=buf.getChannelData(0),sr=buf.sampleRate;
    let pk=0;for(let i=0;i<d.length;i++){const v=Math.abs(d[i]);if(v>pk)pk=v;}
    let i0=0;while(i0<d.length&&Math.abs(d[i0])<pk*.02)i0++;          // skip encoder padding → tight timing
    const off=Math.max(0,(i0-66)/sr);
    const zc=t=>{for(let i=Math.floor(t*sr);i<d.length-1;i++)if(d[i]<=0&&d[i+1]>0)return i/sr;return t;};
    const ls=zc(Math.min(off+1.0,buf.duration*.4)),le=zc(buf.duration-.45);
    list.push({m:+m,buf,off,ls,le:le>ls+.25?le:0});
  }
  list.sort((a,b)=>a.m-b.m);BANK[file]=list;delete window.BACHORDVIEW_SAMPLES[file];
}
function ensureBank(key){
  const I=INS[key];if(!I||!I.file||BANK[I.file])return Promise.resolve();
  return loading[I.file]||(loading[I.file]=(async()=>{
    if(!(window.BACHORDVIEW_SAMPLES&&window.BACHORDVIEW_SAMPLES[I.file]))await loadScript('samples/'+I.file+'.js');
    await decodeBank(I.file);
  })().catch(e=>{delete loading[I.file];throw e;}));
}
const instOf=part=>S.partInst[part]||'piano';
const usedInst=()=>[...new Set(S.parts.map((p,i)=>instOf(i)))];
let ldN=0;
async function loadUsed(keys){
  keys=(keys||usedInst()).filter(k=>INS[k]&&INS[k].file&&!BANK[INS[k].file]);if(!keys.length)return true;
  ldN++;$('#ld').hidden=false;$('#ldT').textContent='Loading '+keys.map(k=>INS[k].n.split(' /')[0].toLowerCase()).join(', ')+'…';
  try{await Promise.all(keys.map(ensureBank));return true;}
  catch(e){toast('Some instrument samples could not load — using synth sounds instead.',5000);return false;}
  finally{if(--ldN<=0){ldN=0;$('#ld').hidden=true;}}
}
let E=null;const LOOK=0.12;
function impulse(ac,sec){const len=Math.floor(ac.sampleRate*sec),b=ac.createBuffer(2,len,ac.sampleRate);let seed=12345;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647*2-1;};
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=rnd()*Math.pow(1-i/len,3.2);}return b;}
function mkChain(ac){
  const comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=8;comp.ratio.value=3;comp.attack.value=.004;comp.release.value=.2;comp.connect(ac.destination);
  const master=ac.createGain();master.gain.value=S.vol;master.connect(comp);
  const dry=ac.createGain(),wet=ac.createGain(),cv=ac.createConvolver();cv.buffer=impulse(ac,2.4);
  dry.connect(master);cv.connect(wet);wet.connect(master);
  const waves={};for(const k in PARTIALS){const p=PARTIALS[k];waves[k]=ac.createPeriodicWave(new Float32Array(p.length+1),new Float32Array([0,...p]));}
  const nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const nd=nb.getChannelData(0);let s=777;for(let i=0;i<nd.length;i++){s=(s*16807)%2147483647;nd[i]=s/2147483647*2-1;}
  const e={ac,master,dry,wet,cv,waves,noise:nb,bus:null};setRev(e);newBus(e);return e;
}
function setRev(e){e.dry.gain.value=1-S.reverb*.45;e.wet.gain.value=S.reverb*.9;}
function newBus(e){const b=e.ac.createGain();b.connect(e.dry);b.connect(e.cv);e.bus=b;}
function ensureAudio(){
  if(!E){const AC=window.AudioContext||window.webkitAudioContext;E=mkChain(new AC({latencyHint:'interactive'}));}
  if(E.ac.state==='suspended')E.ac.resume();
}
function voice(e,key,midi,t,dur,vel,out,vw,cons){
  out=out||e.bus;let I=INS[key]||INS.piano;
  if(I.vox){const lyr=S.vowelMode==='lyrics';return formantVoice(e,I,midi,t,dur,vel,out,lyr?(vw||'a'):S.vowelMode,lyr?cons:null);}
  if(I.file){const bank=BANK[I.file];if(bank&&bank.length)return sampleVoice(e,I,bank,midi,t,dur,vel,out);I=INS[I.sus?'syn-strings':'syn-piano'];}
  synthVoice(e,I,midi,t,dur,vel,out);
}
const BOOST=[1,1.1,1.5,1.4,1.1];
function formantVoice(e,I,midi,t,dur,vel,out,vw,cons){
  const ac=e.ac;let type=I.vox;if(type==='auto')type=byRange(midi).slice(2);
  const F=(FMT[type]||FMT.alto)[vw]||FMT[type].a,f=S.a4*Math.pow(2,(midi-69)/12);
  const end=t+Math.max(dur,.05),rel=.14,a=Math.min(.07,Math.max(.01,dur*.35));
  const env=ac.createGain();env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(1,t+a);env.gain.setTargetAtTime(0,end,rel/3);env.connect(out);
  const sum=ac.createGain();sum.gain.value=Math.pow(clamp(vel,.05,1),1.2)*2.4*I.g/Math.sqrt(I.ens||1);sum.connect(env);
  const src=ac.createGain();
  for(let k=0;k<5;k++){const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=F[0][k];bp.Q.value=F[0][k]/F[2][k];
    const g=ac.createGain();g.gain.value=Math.pow(10,F[1][k]/20)*BOOST[k];src.connect(bp);bp.connect(g);g.connect(sum);}
  const lfo=ac.createOscillator();lfo.frequency.value=5.1+(midi%5)*.13;const lg=ac.createGain();
  lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*.0055,t+Math.min(.4,dur*.6)+.05);lfo.connect(lg);
  const n=I.ens||1,stop=end+rel*2.5+.05,oscs=[];
  for(let i=0;i<n;i++){const o=ac.createOscillator();o.setPeriodicWave(e.waves.glottal);o.frequency.value=f;if(n>1)o.detune.value=(i-(n-1)/2)*11;
    lg.connect(o.frequency);o.connect(src);o.start(t);o.stop(stop);oscs.push(o);}
  lfo.start(t);lfo.stop(stop);
  if(cons){const ns=ac.createBufferSource();ns.buffer=e.noise;const hp=ac.createBiquadFilter();hp.type=cons==='s'?'highpass':'bandpass';hp.frequency.value=cons==='s'?5000:2200;
    const ng=ac.createGain(),cl=cons==='s'?.08:.03;ng.gain.setValueAtTime(vel*.22,t);ng.gain.exponentialRampToValueAtTime(.001,t+cl);ns.connect(hp);hp.connect(ng);ng.connect(out);ns.start(t);ns.stop(t+cl+.01);}
  oscs[0].onended=()=>{try{env.disconnect();}catch(_){}};
}
function sampleVoice(e,I,bank,midi,t,dur,vel,out){
  const ac=e.ac;let s=bank[0];for(const x of bank)if(Math.abs(x.m-midi)<Math.abs(s.m-midi))s=x;
  const src=ac.createBufferSource();src.buffer=s.buf;src.playbackRate.value=Math.pow(2,(midi-s.m)/12)*S.a4/440;
  if(I.sus&&s.le){src.loop=true;src.loopStart=s.ls;src.loopEnd=s.le;}
  const g=ac.createGain(),pk=Math.pow(clamp(vel,.05,1),1.3)*I.g;
  const rel=I.rel||.15,end=t+Math.max(dur,.04),a=Math.min(I.a||.003,Math.max(.002,dur*.4));
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+a);g.gain.setTargetAtTime(0,end,rel/3);
  src.connect(g);g.connect(out);src.start(t,s.off);src.stop(end+rel*2.5+.05);
  src.onended=()=>{try{g.disconnect();}catch(_){}};
}
function synthVoice(e,I,midi,t,dur,vel,out){
  const ac=e.ac,f=S.a4*Math.pow(2,(midi-69)/12);
  const mk=()=>{const o=ac.createOscillator();if(e.waves[I.w])o.setPeriodicWave(e.waves[I.w]);else o.type=I.w;o.frequency.value=f;return o;};
  const o=mk();let o2=null;if(I.det){o2=mk();o2.detune.value=I.det;}
  const fl=ac.createBiquadFilter();fl.type='lowpass';fl.Q.value=.7;
  fl.frequency.setValueAtTime(Math.min(18000,f*I.cut*(.5+vel)),t);
  if(I.fd)fl.frequency.setTargetAtTime(Math.max(f*1.2,250),t+.01,I.fd);
  const g=ac.createGain(),pk=vel*I.g*(o2?.7:1);
  const a=Math.min(I.a,Math.max(.002,dur*.4)),end=t+Math.max(dur,.04);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(pk,t+a);
  if(I.d)g.gain.setTargetAtTime(pk*I.s,t+a,I.d*Math.max(.25,1.3-(midi-21)/70));
  g.gain.setTargetAtTime(0,end,I.r);
  o.connect(fl);if(o2)o2.connect(fl);fl.connect(g);g.connect(out||e.bus);
  const stop=end+I.r*7+.02;o.start(t);o.stop(stop);if(o2){o2.start(t);o2.stop(stop);}
  o.onended=()=>{try{g.disconnect();}catch(_){}};
}
function perc(e,t,vel,out){const s=e.ac.createBufferSource();s.buffer=e.noise;const hp=e.ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=1800;const g=e.ac.createGain();
  g.gain.setValueAtTime(vel*.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);s.connect(hp);hp.connect(g);g.connect(out||e.bus);s.start(t);s.stop(t+.1);}
function partOut(e,part){
  if(e.pbBus!==e.bus){e.pb={};e.pbBus=e.bus;}
  let o=e.pb[part];
  if(!o){const g=e.ac.createGain();g.gain.value=S.partVol[part]??1;let p=null;
    if(e.ac.createStereoPanner){p=e.ac.createStereoPanner();p.pan.value=S.partPan[part]||0;g.connect(p);p.connect(e.bus);}else g.connect(e.bus);o=e.pb[part]={g,p};}
  return o.g;
}
const audible=n=>!S.muted.has(n.staff)&&(!S.solo.size||S.solo.has(n.part));
const hash=x=>{const v=Math.sin(x*12.9898+78.233)*43758.5453;return v-Math.floor(v);};
function warp(q){const r=S.swing;if(r<=.5)return q;const b=Math.floor(q),f=q-b;return b+(f<.5?f*r/.5:r+(f-.5)*(1-r)/.5);}
function feel(n,i){let tq=warp(n.q),te=warp(n.q+n.pdur),dt=0,v=n.vel;
  if(S.human>0){const h=hash(n.q*977+(n.midi||0)*13+n.part*7+i);dt=(h-.5)*.026*S.human;v=clamp(v*(1+(hash(h*7919)-.5)*.3*S.human),.05,1);}return {tq,te,dt,v};}
function click(e,t,acc){const o=e.ac.createOscillator(),g=e.ac.createGain();o.frequency.value=acc?1760:1175;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(acc?.4:.25,t+.001);g.gain.exponentialRampToValueAtTime(.0001,t+.05);
  o.connect(g);g.connect(e.master);o.start(t);o.stop(t+.06);}
function preview(m,part=0){ensureAudio();const k=instOf(part);if(INS[k]&&INS[k].file&&!BANK[INS[k].file])loadUsed([k]);voice(E,k,m,E.ac.currentTime+.005,.6,.7,partOut(E,part),'a',null);lightNow(m,.6);midiSend(m,E.ac.currentTime,.6,.7,part);}

/* ================= scheduler (lookahead, worker-timed) ================= */
let worker=null;
try{worker=new Worker(URL.createObjectURL(new Blob(['let id;onmessage=e=>{clearInterval(id);if(e.data>0)id=setInterval(()=>postMessage(0),e.data)}'],{type:'text/javascript'})));worker.onmessage=tick;}catch(e){worker=null;}
let ivl=null;
function timer(on){if(worker)worker.postMessage(on?20:0);else{clearInterval(ivl);if(on)ivl=setInterval(tick,20);}}
function tick(){
  if(!S.playing||!E)return;
  const now=E.ac.currentTime,hor=now+LOOK;
  for(let guard=0;guard<20000;guard++){
    const n=S.play[S.ni],b=S.metro?S.beats[S.bi]:null;
    const nq=Math.min(n?n.q:Infinity,b?b.q:Infinity);
    const limit=S.loop.on?S.loop.b:S.endQ;
    if(nq>=limit-1e-7){
      const tEnd=timeOf(limit);if(tEnd>hor)break;
      if(S.loop.on){S.prevA=S.A;S.A={q:S.loop.a,t:tEnd};S.ni=lowerBound(S.play,S.loop.a);S.bi=lowerBound(S.beats,S.loop.a);
        if(S.trainer.on&&S.speed<S.trainer.to-1e-6){S.speed=Math.min(S.trainer.to,S.speed+S.trainer.step);S.uiDirty=true;}continue;}
      S.endAt=tEnd;break;
    }
    const t=timeOf(nq);if(t>hor)break;
    if(b&&(!n||b.q<=n.q)){if(t>=now-.02)click(E,t,b.acc);S.bi++;continue;}
    if(t>=now-.02&&audible(n)){
      const F=feel(n,S.ni);const ts=Math.max(now,timeOf(F.tq)+F.dt),d=Math.max(.03,timeOf(F.te)-ts),out=partOut(E,n.part);
      if(n.perc)perc(E,ts,F.v,out);else{voice(E,instOf(n.part),n.midi,ts,d,F.v,out,n.vw,n.cons);S.vis.push({t:ts,e:ts+d,m:n.midi,ly:n.lyric});midiSend(n.midi,ts,d,F.v,n.part);}
    }
    S.ni++;
  }
}
function startAt(q,countIn){
  ensureAudio();
  let t0=E.ac.currentTime+.05;
  if(countIn){const mi=Math.max(0,lastLE(S.mStart,q));let ts=[4,4];for(let i=0;i<=mi;i++)if(S.tsig[i])ts=S.tsig[i];
    const sp=60/(S.segBpm[seg(q)]*fac())*(4/ts[1]);for(let i=0;i<ts[0];i++)click(E,t0+i*sp,i===0);t0+=ts[0]*sp;}
  S.A={q,t:t0};S.prevA=null;S.endAt=0;S.ni=lowerBound(S.play,q);S.bi=lowerBound(S.beats,q);
  S.playing=true;timer(true);tick();setPlayIcon();
}
let starting=false;
async function play(){
  if(!S.play.length||starting)return;
  starting=true;ensureAudio();try{await loadUsed();}finally{starting=false;}if(S.playing)return;
  midiPrograms();
  if(S.pos>=S.endQ-1e-6)S.pos=S.loop.on?S.loop.a:0;
  if(S.loop.on&&(S.pos<S.loop.a-1e-6||S.pos>=S.loop.b-1e-6))S.pos=S.loop.a;
  startAt(S.pos,S.countIn);
}
function nowQ(){
  if(!S.playing||!E)return S.pos;
  const t=E.ac.currentTime-(E.ac.outputLatency||E.ac.baseLatency||0);
  let A=S.A;if(t<A.t&&S.prevA)A=S.prevA;if(t<A.t)return A.q;
  return qOf(secOf(A.q)+(t-A.t)*fac());
}
function hush(){
  if(!E)return;const b=E.bus;b.gain.setTargetAtTime(0,E.ac.currentTime,.012);setTimeout(()=>{try{b.disconnect();}catch(_){}},400);newBus(E);
  for(const v of S.vis)if(v.on)lit(v.m,-1);S.vis=[];midiPanic();
}
function pause(){if(!S.playing)return;S.pos=Math.min(nowQ(),S.endQ);S.playing=false;timer(false);hush();clearHot();setPlayIcon();}
function stopAll(){pause();S.pos=S.loop.on?S.loop.a:0;moveCursorTo(S.pos,false);updTime(true);if(osmd?.cursor&&S.pos===0){osmd.cursor.reset();S.cIdx=0;}$('#sheet').scrollTo({top:0,behavior:'smooth'});}
function seek(q){q=clamp(q,0,S.endQ);if(S.playing){hush();startAt(q,false);}else{S.pos=q;moveCursorTo(q,false);updTime(true);}}
function retime(fn){if(S.playing&&E){const q=nowQ();fn();S.A={q,t:E.ac.currentTime};S.prevA=null;}else fn();}
function setPlayIcon(){$('#pIco').innerHTML=S.playing?'<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>':'<path d="M7 4v16l13-8z"/>';}

/* ================= animation frame: cursor, keys, time ================= */
let lastTxt='';
function fmt(s){s=Math.max(0,s);return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');}
function updTime(force){
  const q=S.playing?nowQ():S.pos;const tot=secOf(S.endQ)/fac(),cur=secOf(Math.min(q,S.endQ))/fac();
  const mi=Math.max(0,lastLE(S.mStart,q));let ts=[4,4];for(let i=0;i<=mi;i++)if(S.tsig&&S.tsig[i])ts=S.tsig[i];
  const beat=Math.floor((q-(S.mStart[mi]||0))/(4/ts[1]))+1;
  const txt=fmt(cur)+' / '+fmt(tot)+'|Bar '+(mi+1)+' of '+S.nM+' · beat '+beat;
  if(txt!==lastTxt||force){lastTxt=txt;const [a,b]=txt.split('|');$('#time').innerHTML=esc(a)+'<small>'+esc(b)+'</small>';}
  if(!dragging)$('#pos').value=Math.round(q*100);
}
function frame(){
  if(S.uiDirty){S.uiDirty=false;$('#speed').value=Math.round(S.speed*100);$('#spv').textContent=Math.round(S.speed*100)+'%';updBps();}
  if(S.playing){const q=nowQ();moveCursorTo(q,true);updTime();
    if(S.endAt&&E.ac.currentTime>=S.endAt+.05){S.playing=false;timer(false);S.pos=0;setPlayIcon();clearHot();osmd.cursor?.reset();S.cIdx=0;updTime(true);}}
  if(E&&S.vis.length){const now=E.ac.currentTime-(E.ac.outputLatency||0);
    for(let i=S.vis.length-1;i>=0;i--){const v=S.vis[i];if(!v.on&&now>=v.t){v.on=1;lit(v.m,1);if(v.ly)showLyric(v.ly);}if(v.on&&now>=v.e){lit(v.m,-1);S.vis.splice(i,1);}}}
  requestAnimationFrame(frame);
}

/* ================= on-screen piano ================= */
const keyEl={},keyCnt={};
(function buildKeys(){
  const wrap=$('#keys');const whites=[];for(let m=21;m<=108;m++)if(![1,3,6,8,10].includes(m%12))whites.push(m);
  const W=100/whites.length;let html='';
  whites.forEach((m,i)=>{html+=`<button class="k w" data-m="${m}" style="left:${i*W}%;width:${W}%">${m%12===0?'<span>C'+(m/12-1)+'</span>':''}</button>`;});
  for(let m=21;m<=108;m++)if([1,3,6,8,10].includes(m%12)){const i=whites.indexOf(m-1);html+=`<button class="k b" data-m="${m}" style="left:${(i+1)*W-W*.32}%;width:${W*.64}%"></button>`;}
  wrap.innerHTML=html;wrap.querySelectorAll('.k').forEach(k=>keyEl[k.dataset.m]=k);
  wrap.addEventListener('pointerdown',e=>{const k=e.target.closest('.k');if(!k)return;e.preventDefault();const m=+k.dataset.m;
    if(S.sel){const r=recOf(S.sel);if(r){edit(()=>setPitch(r,m-(r.chrom||0)));return;}}
    preview(m,(S.sel&&recOf(S.sel)?.part)||0);});
})();
function lit(m,d){keyCnt[m]=(keyCnt[m]||0)+d;if(keyCnt[m]<0)keyCnt[m]=0;keyEl[m]?.classList.toggle('on',keyCnt[m]>0);}
function lightNow(m,d){const t=E.ac.currentTime;S.vis.push({t,e:t+d,m});}

/* ================= Web MIDI out ================= */
function midiPrograms(){const o=S.midiOut;if(!o)return;S.parts.forEach((p,i)=>{let ch=i%15;if(ch>=9)ch++;try{o.send([0xC0|ch,INS[instOf(i)].gm||0]);}catch(_){}});}
function midiSend(m,t,d,v,part){const o=S.midiOut;if(!o||!E)return;let ch=part%15;if(ch>=9)ch++;
  const base=performance.now()+(t-E.ac.currentTime)*1000;try{o.send([0x90|ch,m,Math.round(clamp(v,0,1)*127)],base);o.send([0x80|ch,m,0],base+d*1000);}catch(_){}}
function midiPanic(){const o=S.midiOut;if(!o)return;try{o.clear?.();for(let c=0;c<16;c++)o.send([0xB0|c,123,0]);}catch(_){}}
$('#midiB').onclick=async()=>{
  try{if(!navigator.requestMIDIAccess)throw 0;const acc=await navigator.requestMIDIAccess();const outs=[...acc.outputs.values()];
    const sel=$('#midiSel');sel.innerHTML='<option value="">Off</option>'+outs.map((o,i)=>`<option value="${i}">${esc(o.name)}</option>`).join('');
    $('#midiRow').hidden=false;$('#midiHint').textContent=outs.length?outs.length+' device(s) found.':'No MIDI devices found.';
    sel.onchange=()=>{S.midiOut=sel.value===''?null:outs[+sel.value];};
  }catch(e){$('#midiHint').textContent='MIDI is not available in this browser or view. Open the page directly in Chrome or Edge.';}
};

/* ================= editing ================= */
const mk=(tag,txt)=>{const e=S.doc.createElement(tag);if(txt!=null)e.textContent=txt;return e;};
const kid=(el,t)=>el.querySelector(':scope > '+t);
function pushUndo(){S.undo.push(serialize());if(S.undo.length>80)S.undo.shift();S.redo=[];updUndo();}
function updUndo(){$('#undo').disabled=!S.undo.length;$('#redo').disabled=!S.redo.length;}
async function edit(fn){
  if(!S.sel)return;pushUndo();
  let keepSel;try{keepSel=fn();}catch(e){console.error(e);}
  if(keepSel instanceof Element)S.sel=keepSel;
  busy(true,'Updating…');
  try{await renderDoc(true);}catch(e){toast('Could not re-render: '+e.message);}
  busy(false);
  const r=S.sel&&recOf(S.sel);if(r&&r.midi!=null)preview(r.midi,r.part);
}
async function restore(xml){S.sel=null;busy(true,'Updating…');try{S.doc=new DOMParser().parseFromString(xml,'application/xml');await renderDoc(true);buildParts();}finally{busy(false);}updUndo();}
$('#undo').onclick=()=>{if(!S.undo.length)return;S.redo.push(serialize());restore(S.undo.pop());};
$('#redo').onclick=()=>{if(!S.redo.length)return;S.undo.push(serialize());restore(S.redo.pop());};
function prevNote(e){let p=e.previousElementSibling;while(p&&p.tagName!=='note'){if(p.tagName==='backup'||p.tagName==='forward')return null;p=p.previousElementSibling;}return p;}
function nextNote(e){let p=e.nextElementSibling;while(p&&p.tagName!=='note'){if(p.tagName==='backup'||p.tagName==='forward')return null;p=p.nextElementSibling;}return p;}
function chordGroup(el){let s=el;while(s&&kid(s,'chord')){const p=prevNote(s);if(!p)break;s=p;}const g=[s];let n=nextNote(s);while(n&&kid(n,'chord')){g.push(n);n=nextNote(n);}return g;}
function stripTies(el){el.querySelectorAll(':scope > tie').forEach(x=>x.remove());el.querySelectorAll(':scope > notations > tied').forEach(x=>x.remove());const n=kid(el,'notations');if(n&&!n.children.length)n.remove();}
function writePitch(pe,m,f){while(pe.firstChild)pe.removeChild(pe.firstChild);const p=spell(m,f);pe.appendChild(mk('step',p.step));if(p.alter)pe.appendChild(mk('alter',p.alter));pe.appendChild(mk('octave',p.octave));}
function setPitch(r,wm){
  const el=r.el;let pe=kid(el,'pitch');
  if(!pe){pe=mk('pitch');const rs=kid(el,'rest')||kid(el,'unpitched');if(rs)el.replaceChild(pe,rs);else el.insertBefore(pe,kid(el,'duration'));}
  writePitch(pe,clamp(wm,12,120),r.fifths);
  el.querySelectorAll(':scope > accidental').forEach(x=>x.remove());stripTies(el);
}
function defaultPitch(r){return r.lst>=2?48:71;}
function toRest(r){
  const el=r.el,g=chordGroup(el);
  if(g.length>1){delNote(r);return null;}
  const pe=kid(el,'pitch')||kid(el,'unpitched');if(pe)el.replaceChild(mk('rest'),pe);
  el.querySelectorAll(':scope > accidental, :scope > stem, :scope > notehead').forEach(x=>x.remove());stripTies(el);
}
function delNote(r){
  const el=r.el,g=chordGroup(el);
  if(g.length>1){const i=g.indexOf(el);if(i===0){const nx=g[1];kid(nx,'chord')?.remove();}const nb=g[i===0?1:i-1];el.remove();return nb;}
  return toRest(r);
}
function addThird(r){
  if(r.wmidi==null)return;
  const g=chordGroup(r.el),last=g[g.length-1],c=r.el.cloneNode(true);
  c.querySelectorAll(':scope > lyric, :scope > notations, :scope > beam, :scope > tie, :scope > accidental, :scope > chord').forEach(x=>x.remove());
  const gr=kid(c,'grace');gr?gr.after(mk('chord')):c.insertBefore(mk('chord'),c.firstChild);
  // diatonic third above in the current key
  const sc=[0,2,4,5,7,9,11].map(x=>((x+[0,7,2,9,4,11,5,10,3,8,1,6][(r.fifths%12+12)%12])%12));
  let m=r.wmidi+3;if(!sc.includes(m%12))m=r.wmidi+4;
  writePitch(kid(c,'pitch'),m,r.fifths);last.after(c);return c;
}
function scalePart(el,k){const part=el.closest('part');part.querySelectorAll('divisions, duration, offset').forEach(x=>x.textContent=String(Math.round(parseFloat(x.textContent)*k)));}
function setDur(r,type,dots){
  let g=chordGroup(r.el);const q=TYPEQ[type]*(dots?1.5:1);
  let div=r.div;let k=1;while(Math.abs(q*div*k-Math.round(q*div*k))>1e-6&&k<64)k*=2;
  if(k>1){scalePart(r.el,k);div*=k;}
  for(const el of g){
    let d=kid(el,'duration');if(!d&&!kid(el,'grace')){d=mk('duration');const ref=kid(el,'pitch')||kid(el,'rest')||kid(el,'unpitched');ref.after(d);}
    if(d)d.textContent=String(Math.round(q*div));
    let t=kid(el,'type');if(!t){t=mk('type');const ref=kid(el,'voice')||el.querySelector(':scope > tie:last-of-type')||d;ref.after(t);}t.textContent=type;
    el.querySelectorAll(':scope > dot, :scope > time-modification').forEach(x=>x.remove());
    if(dots)t.after(mk('dot'));
    if(TYPEQ[type]>=1)el.querySelectorAll(':scope > beam').forEach(x=>x.remove());
    const rs=kid(el,'rest');if(rs)rs.removeAttribute('measure');
  }
}
function curType(r){const t=kid(r.el,'type')?.textContent;if(t&&TYPEQ[t])return t;let best='quarter',bd=9;for(const k in TYPEQ){const d=Math.abs(TYPEQ[k]-r.dur);if(d<bd){bd=d;best=k;}}return best;}
function transposeAll(n){
  const norm=f=>{let x=((f%12)+12)%12;if(x>6)x-=12;return x;};
  S.doc.querySelectorAll('key > fifths').forEach(k=>k.textContent=String(norm(parseInt(k.textContent)+7*n)));
  for(const part of S.doc.querySelectorAll('score-partwise > part')){let f=0;
    for(const el of part.querySelectorAll('attributes key > fifths, note > pitch')){
      if(el.tagName==='fifths'){f=parseInt(el.textContent);continue;}
      writePitch(el,pitchMidi(el)+n,f);}
  }
  S.doc.querySelectorAll('note > accidental').forEach(x=>x.remove());
  S.transpose+=n;$('#trV').textContent=(S.transpose>0?'+':'')+S.transpose;
}
async function docEdit(fn){pushUndo();fn();busy(true,'Updating…');try{await renderDoc(true);}finally{busy(false);}}
$('#edit').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const r=S.sel&&recOf(S.sel);if(!r)return;
  if(b.dataset.d){edit(()=>setDur(r,b.dataset.d,false));return;}
  editAct(b.dataset.e,r);
});
function editAct(a,r){
  switch(a){
    case 'up':case 'down':case 'o+':case 'o-':{const d={up:1,down:-1,'o+':12,'o-':-12}[a];edit(()=>setPitch(r,(r.wmidi??defaultPitch(r))+(r.wmidi==null?0:d)));break;}
    case 'dot':{const has=!!kid(r.el,'dot');edit(()=>setDur(r,curType(r),!has));break;}
    case 'rest':edit(()=>r.rest?setPitch(r,defaultPitch(r)):toRest(r));break;
    case 'chord':edit(()=>addThird(r));break;
    case 'del':edit(()=>delNote(r));break;
    case 'loopbar':S.loop.fa=S.loop.fb=r.mi+1;$('#lA').value=$('#lB').value=r.mi+1;setLoopRange();if(!S.loop.on)toggleLoop();break;
    case 'play':if(r.midi!=null)preview(r.midi,r.part);break;
    case 'close':S.sel=null;applySel();break;
  }
}
function neighbor(dir){
  const r=S.sel&&recOf(S.sel);if(!r)return;
  const list=S.notes.filter(n=>n.staff===r.staff&&!n.grace&&n.g).sort((a,b)=>a.q-b.q||(a.wmidi??0)-(b.wmidi??0));
  const i=list.indexOf(r);const n=list[clamp(i+dir,0,list.length-1)];if(n&&n!==r){select(n,!S.playing);n.g?.scrollIntoView?.({block:'nearest',behavior:'smooth'});}
}

/* ================= loading files ================= */
function decodeText(buf){const b=new Uint8Array(buf);if(b[0]===0xFF&&b[1]===0xFE)return new TextDecoder('utf-16le').decode(b);if(b[0]===0xFE&&b[1]===0xFF)return new TextDecoder('utf-16be').decode(b);return new TextDecoder('utf-8').decode(b);}
async function unzipMxl(buf){
  const z=await JSZip.loadAsync(buf);let path=null;const c=z.file('META-INF/container.xml');
  if(c){const m=/full-path\s*=\s*"([^"]+)"/.exec(await c.async('string'));if(m)path=m[1];}
  if(!path||!z.file(path))path=Object.keys(z.files).find(p=>!p.startsWith('META-INF')&&/\.(xml|musicxml)$/i.test(p));
  if(!path)throw new Error('No score inside this .mxl file.');
  return decodeText(await z.file(path).async('arraybuffer'));
}
let pending=null;
async function openFile(f){
  if(!f)return;pause();const name=f.name.toLowerCase();
  try{
    if(/\.mxl$/.test(name)){busy(true,'Unpacking…');await loadXml(await unzipMxl(await f.arrayBuffer()));clearOrig();}
    else if(/\.(musicxml|xml)$/.test(name)){busy(true,'Engraving…');await loadXml(decodeText(await f.arrayBuffer()));clearOrig();}
    else if(/\.midi?$/.test(name)){busy(true,'Converting MIDI…');const md=parseMidi(await f.arrayBuffer());await loadXml(midiToXml(md,f.name.replace(/\.[^.]+$/,'')));clearOrig();toast('MIDI quantized to sixteenths and split into treble and bass.');}
    else if(/\.pdf$/.test(name)||f.type==='application/pdf'){pending={kind:'pdf',file:f};openOmr();}
    else if(/\.(png|jpe?g|webp|bmp|gif)$/.test(name)||f.type.startsWith('image/')){pending={kind:'img',file:f};openOmr();}
    else toast('Unsupported file. Use MusicXML, MXL, MIDI, PDF or an image.');
  }catch(e){console.error(e);toast(e.message||'Could not open this file.',5000);}
  busy(false);
}
$('#file').onchange=e=>{openFile(e.target.files[0]);e.target.value='';};
let dragN=0;
addEventListener('dragenter',e=>{e.preventDefault();dragN++;$('#drop').hidden=false;});
addEventListener('dragleave',e=>{if(--dragN<=0){dragN=0;$('#drop').hidden=true;}});
addEventListener('dragover',e=>e.preventDefault());
addEventListener('drop',e=>{e.preventDefault();dragN=0;$('#drop').hidden=true;openFile(e.dataTransfer.files[0]);});

/* ================= MIDI file import ================= */
function parseMidi(buf){
  const d=new DataView(buf);let p=0;const u32=()=>{const v=d.getUint32(p);p+=4;return v;},u16=()=>{const v=d.getUint16(p);p+=2;return v;};
  const vlq=()=>{let v=0,b;do{b=d.getUint8(p++);v=(v<<7)|(b&127);}while(b&128);return v;};
  if(String.fromCharCode(...new Uint8Array(buf,0,4))!=='MThd')throw new Error('Not a MIDI file.');
  p=4;const hl=u32();u16();const ntr=u16();const tpq=u16();p=8+hl;
  if(tpq&0x8000)throw new Error('SMPTE-timed MIDI is not supported.');
  const notes=[];let bpm=0,beats=4,btype=4,fifths=0,gotTS=false,gotK=false;
  for(let tr=0;tr<ntr&&p<buf.byteLength;tr++){
    const id=String.fromCharCode(...new Uint8Array(buf,p,4));p+=4;const len=u32();const end=p+len;
    if(id!=='MTrk'){p=end;continue;}
    let t=0,run=0;const on={},prog={};
    while(p<end){t+=vlq();let st=d.getUint8(p);if(st<0x80)st=run;else{p++;if(st<0xF0)run=st;}
      if(st===0xFF){const ty=d.getUint8(p++);const l=vlq();
        if(ty===0x51&&!bpm)bpm=60e6/((d.getUint8(p)<<16)|(d.getUint8(p+1)<<8)|d.getUint8(p+2));
        if(ty===0x58&&!gotTS){beats=d.getUint8(p);btype=1<<d.getUint8(p+1);gotTS=true;}
        if(ty===0x59&&!gotK){fifths=d.getInt8(p);gotK=true;}
        p+=l;}
      else if(st===0xF0||st===0xF7){p+=vlq();}
      else{const hi=st&0xF0,ch=st&15;const a=d.getUint8(p++);const b=(hi===0xC0||hi===0xD0)?0:d.getUint8(p++);
        if(hi===0xC0)prog[ch]=a;
        if(hi===0x90&&b>0)(on[ch*128+a]||(on[ch*128+a]=[])).push({t,v:b,p:prog[ch]||0});
        else if(hi===0x80||(hi===0x90&&b===0)){const s=on[ch*128+a]?.shift();if(s&&ch!==9)notes.push({q:s.t/tpq,d:(t-s.t)/tpq,m:a,p:s.p});}}
    }p=end;}
  if(!notes.length)throw new Error('No notes found in this MIDI file.');
  const pc={};notes.forEach(n=>pc[n.p]=(pc[n.p]||0)+1);const program=+Object.keys(pc).sort((a,b)=>pc[b]-pc[a])[0]||0;
  return {notes,bpm:Math.round(bpm||120),beats,btype,fifths,program};
}
function midiToXml(md,title){
  const ns=md.notes.map(n=>({on:Math.round(n.q*4)*2,d:Math.max(2,Math.round(n.d*4)*2),m:n.m}));
  const lo=ns.some(n=>n.m<60),hi=ns.some(n=>n.m>=60);const K=lo&&hi?2:1;
  const seqs=[];
  for(let st=0;st<K;st++){
    const mine=ns.filter(n=>K===1||(st===0?n.m>=60:n.m<60)).sort((a,b)=>a.on-b.on);
    const gr=[];for(const n of mine){const g=gr[gr.length-1];if(g&&g.on===n.on){if(!g.ms.includes(n.m))g.ms.push(n.m);g.d=Math.max(g.d,n.d);}else gr.push({on:n.on,d:n.d,ms:[n.m]});}
    const seq=[];let t=0;
    gr.forEach((g,i)=>{if(g.on>t){seq.push({u:g.on-t,rest:true});t=g.on;}const nx=gr[i+1];const d=nx?Math.min(g.d,nx.on-g.on):g.d;
      seq.push({u:d,notes:g.ms.sort((a,b)=>a-b).map(m=>spell(m,md.fifths))});t+=d;});
    seqs.push(seq);
  }
  const clefs=K===2?['G','F']:[ns.reduce((a,n)=>a+n.m,0)/ns.length<57?'F':'G'];
  return buildXml({title,K,clefs,fifths:md.fifths,beats:md.beats,btype:md.btype,bpm:md.bpm,seqs,program:md.program});
}

/* ======== MusicXML writer (shared by MIDI import and OMR), units = 1/8 quarter ======== */
const DEC=[[32,'whole',0],[24,'half',1],[16,'half',0],[12,'quarter',1],[8,'quarter',0],[6,'eighth',1],[4,'eighth',0],[3,'16th',1],[2,'16th',0],[1,'32nd',0]];
function decomp(u){const out=[];for(const d of DEC){while(u>=d[0]){out.push(d);u-=d[0];}}return out;}
function pack(seq,M){
  const out=[[]];let pos=0;
  for(const ev of seq){let rem=ev.u,first=true;
    while(rem>0){const take=Math.min(rem,M-pos);const pcs=decomp(take);
      pcs.forEach((d,j)=>{const lastPiece=rem-take===0&&j===pcs.length-1;out[out.length-1].push({d,rest:ev.rest,notes:ev.notes,tE:!ev.rest&&!first,tS:!ev.rest&&!lastPiece});first=false;});
      rem-=take;pos+=take;if(pos>=M){pos=0;out.push([]);}}}
  if(!out[out.length-1].length)out.pop();
  else for(const d of decomp(M-pos))out[out.length-1].push({d,rest:true});
  return out;
}
function buildXml({title,K,clefs,fifths,beats,btype,bpm,seqs,program=0}){
  const iname=INS[gmToInst(program)].n.split(' /')[0];
  const M=Math.round(beats*32/btype);
  const packed=seqs.map(s=>pack(s,M));const nM=Math.max(1,...packed.map(p=>p.length));
  packed.forEach(p=>{while(p.length<nM)p.push([{d:[M,'whole',0],rest:true,full:true}]);});
  let x='<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="3.1"><work><work-title>'+esc(title)+'</work-title></work>'+
    '<part-list><score-part id="P1"><part-name>'+esc(iname)+'</part-name><score-instrument id="P1-I1"><instrument-name>'+esc(iname)+'</instrument-name></score-instrument><midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>'+(program+1)+'</midi-program></midi-instrument></score-part></part-list><part id="P1">';
  for(let mi=0;mi<nM;mi++){
    x+='<measure number="'+(mi+1)+'">';
    if(mi===0){x+='<attributes><divisions>8</divisions><key><fifths>'+fifths+'</fifths></key><time><beats>'+beats+'</beats><beat-type>'+btype+'</beat-type></time>'+(K>1?'<staves>'+K+'</staves>':'');
      clefs.forEach((c,i)=>{x+='<clef number="'+(i+1)+'"><sign>'+c+'</sign><line>'+(c==='F'?4:2)+'</line></clef>';});
      x+='</attributes><direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>'+bpm+'</per-minute></metronome></direction-type><sound tempo="'+bpm+'"/></direction>';}
    for(let st=0;st<K;st++){
      if(st>0)x+='<backup><duration>'+M+'</duration></backup>';
      const items=packed[st][mi];
      if(items.length===1&&items[0].rest&&items[0].d[0]===M){x+='<note><rest measure="yes"/><duration>'+M+'</duration><voice>'+(st+1)+'</voice><staff>'+(st+1)+'</staff></note>';continue;}
      for(const it of items){const [u,type,dot]=it.d;const tail='<voice>'+(st+1)+'</voice><type>'+type+'</type>'+(dot?'<dot/>':'');
        if(it.rest){x+='<note><rest/><duration>'+u+'</duration>'+tail+'<staff>'+(st+1)+'</staff></note>';continue;}
        it.notes.forEach((p,i)=>{x+='<note>'+(i?'<chord/>':'')+'<pitch><step>'+p.step+'</step>'+(p.alter?'<alter>'+p.alter+'</alter>':'')+'<octave>'+p.octave+'</octave></pitch><duration>'+u+'</duration>'+
          (it.tE?'<tie type="stop"/>':'')+(it.tS?'<tie type="start"/>':'')+tail+'<staff>'+(st+1)+'</staff>'+
          ((it.tS||it.tE)?'<notations>'+(it.tE?'<tied type="stop"/>':'')+(it.tS?'<tied type="start"/>':'')+'</notations>':'')+'</note>';});}
    }
    x+='</measure>';
  }
  return x+'</part></score-partwise>';
}

/* ================= OMR: printed music → MusicXML ================= */
(function(){const k=$('#oKey');let h='';for(let f=-7;f<=7;f++){const n=['C♭','G♭','D♭','A♭','E♭','B♭','F','C','G','D','A','E','B','F♯','C♯'][f+7];h+=`<option value="${f}"${f===0?' selected':''}>${n} major (${f===0?'no accidentals':Math.abs(f)+(f>0?' ♯':' ♭')})</option>`;}k.innerHTML=h;})();
function openOmr(){$('#omr').hidden=false;$('#oBar').style.width='0';$('#oMsg').textContent=pending.file.name;$('#oRun').disabled=false;}
$('#oCancel').onclick=()=>{$('#omr').hidden=true;pending=null;};
function prog(p,msg){$('#oBar').style.width=Math.round(p*100)+'%';if(msg)$('#oMsg').textContent=msg;}
async function toCanvases(){
  const out=[];
  if(pending.kind==='pdf'){
    if(!window.pdfjsLib)throw new Error('PDF reader failed to load.');
    pdfjsLib.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.js';
    const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await pending.file.arrayBuffer())}).promise;const N=Math.min(pdf.numPages,16);
    for(let i=1;i<=N;i++){prog((i-1)/N*.4,'Rendering page '+i+' of '+N+'…');const pg=await pdf.getPage(i);const v0=pg.getViewport({scale:1});const vp=pg.getViewport({scale:2000/v0.width});
      const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);const cx=cv.getContext('2d',{willReadFrequently:true});cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
      await pg.render({canvasContext:cx,viewport:vp}).promise;out.push(cv);}
  }else{
    const bmp=await createImageBitmap(pending.file);let w=bmp.width,h=bmp.height;const sc=w<1400?1600/w:w>2400?2400/w:1;w=Math.round(w*sc);h=Math.round(h*sc);
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d',{willReadFrequently:true});cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(bmp,0,0,w,h);out.push(cv);
  }
  return out;
}
function otsu(h,n){let sum=0;for(let i=0;i<256;i++)sum+=i*h[i];let sB=0,wB=0,best=0,thr=128;for(let i=0;i<256;i++){wB+=h[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*h[i];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;thr=i;}}return thr;}
function omrPage(cv,layout){
  const W=cv.width,H=cv.height,im=cv.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data;
  const hist=new Uint32Array(256),gray=new Uint8Array(W*H);
  for(let i=0,j=0;i<gray.length;i++,j+=4){const v=(im[j]*77+im[j+1]*150+im[j+2]*29)>>8;gray[i]=v;hist[v]++;}
  const thr=Math.min(otsu(hist,gray.length),200);const bin=new Uint8Array(W*H);for(let i=0;i<bin.length;i++)bin[i]=gray[i]<thr?1:0;
  // staff lines from row projection
  const rs=new Int32Array(H);for(let y=0;y<H;y++){let c=0;const o=y*W;for(let x=0;x<W;x++)c+=bin[o+x];rs[y]=c;}
  let mx=0;for(let y=0;y<H;y++)if(rs[y]>mx)mx=rs[y];
  const lines=[];for(let y=0;y<H;){if(rs[y]>=mx*.45&&mx>W*.2){let y2=y;while(y2+1<H&&rs[y2+1]>=mx*.45)y2++;lines.push({y:(y+y2)/2,a:y,b:y2});y=y2+1;}else y++;}
  const staves=[];
  for(let i=0;i+4<lines.length;){const L=lines.slice(i,i+5);const g=[0,1,2,3].map(j=>L[j+1].y-L[j].y);const md=g.slice().sort((a,b)=>a-b)[2];
    if(md>4&&g.every(v=>Math.abs(v-md)<=Math.max(2,md*.25))){
      const yc=Math.round(L[2].y),o=yc*W;let best=[0,0],run=0,st=0,gap=0;
      for(let x=0;x<W;x++){if(bin[o+x]||bin[o+x-W]||bin[o+x+W]){if(!run)st=x;run=x-st+1;gap=0;if(run>best[1]-best[0])best=[st,x];}else if(++gap>md*.5){run=0;}}
      staves.push({L,s:(L[4].y-L[0].y)/4,top:L[0].a,bot:L[4].b,xL:best[0],xR:best[1]});i+=5;}
    else i++;}
  if(!staves.length)return {systems:[],staves:0,heads:0};
  // remove staff lines except where something crosses them
  const cl=bin.slice();
  for(const S_ of staves)for(const l of S_.L){const ya=l.a-2,yb=l.b+2;if(ya<0||yb>=H)continue;
    for(let x=Math.max(0,S_.xL-3);x<=Math.min(W-1,S_.xR+3);x++){if(!(bin[ya*W+x]&&bin[yb*W+x]))for(let y=l.a-1;y<=l.b+1;y++)cl[y*W+x]=0;}}
  // integral image
  const W1=W+1,I=new Int32Array(W1*(H+1));
  for(let y=0;y<H;y++){let r=0;for(let x=0;x<W;x++){r+=cl[y*W+x];I[(y+1)*W1+x+1]=I[y*W1+x+1]+r;}}
  const D=(x0,y0,x1,y1)=>{x0=clamp(Math.round(x0),0,W);x1=clamp(Math.round(x1),0,W);y0=clamp(Math.round(y0),0,H);y1=clamp(Math.round(y1),0,H);const a=(x1-x0)*(y1-y0);if(a<=0)return 0;return (I[y1*W1+x1]-I[y0*W1+x1]-I[y1*W1+x0]+I[y0*W1+x0])/a;};
  const box=(cx,cy,hw,hh)=>D(cx-hw,cy-hh,cx+hw,cy+hh);
  const px=(x,y)=>(x>=0&&x<W&&y>=0&&y<H)?cl[y*W+x]:0;
  let total=0;
  staves.forEach((st,si)=>{
    const s=st.s,tol=Math.max(1,Math.round(s*.1));
    const ring=(cx,cy,rx,ry)=>{let hit=0;for(let k=0;k<24;k++){const a=k*Math.PI/12,x=Math.round(cx+rx*Math.cos(a)),y=Math.round(cy+ry*Math.sin(a));let f=0;for(let dy=-tol;dy<=tol&&!f;dy++)for(let dx=-tol;dx<=tol;dx++)if(px(x+dx,y+dy)){f=1;break;}hit+=f;}return hit/24;};
    const prev=staves[si-1],next=staves[si+1];
    const y0=Math.max(st.top-3.5*s,prev?(prev.bot+st.top)/2:0),y1=Math.min(st.bot+3.5*s,next?(st.bot+next.top)/2:H-1);
    const x0=st.xL+3.4*s,x1=st.xR-.4*s,stp=Math.max(1,Math.round(s/8));
    const cands=[];
    for(let y=Math.round(y0);y<=y1;y+=stp)for(let x=Math.round(x0);x<=x1;x+=stp){
      const f=box(x,y,.5*s,.3*s);
      if(f>=.88){cands.push({x,y,sc:f,k:'f'});continue;}
      if(f<.5){if(box(x,y,.18*s,.1*s)>.1)continue;const ob=box(x,y,.6*s,.42*s);if(ob<.2||ob>.7)continue;
        const r=ring(x,y,.52*s,.38*s);if(r>=.8){cands.push({x,y,sc:.5+r*.3,k:'h'});continue;}
        const r2=ring(x,y,.7*s,.4*s);if(r2>=.8)cands.push({x,y,sc:.45+r2*.3,k:'w'});}
    }
    cands.sort((a,b)=>b.sc-a.sc);const acc=[];
    for(const c of cands)if(!acc.some(a=>Math.abs(a.x-c.x)<.9*s&&Math.abs(a.y-c.y)<.45*s))acc.push(c);
    const hrun=(y,x)=>{let l=x,r=x,g=0;while(l>0&&g<=1){if(px(l-1,y))g=0;else g++;l--;}g=0;while(r<W-1&&g<=1){if(px(r+1,y))g=0;else g++;r++;}return r-l;};
    const vrun=(x,y,dir,maxL)=>{let gap=0,tip=y;const gm=Math.max(2,Math.round(.3*s));for(let k=0,yy=y;k<maxL;k++,yy+=dir){if(yy<0||yy>=H)break;if(px(x,yy)||px(x+1,yy)){tip=yy;gap=0;}else if(++gap>gm)break;}return tip;};
    const findStem=(cx,cy)=>{let best=null;const ml=Math.round(5*s);
      for(let x=Math.round(cx+.3*s);x<=Math.round(cx+.9*s);x++){const tip=vrun(x,Math.round(cy),-1,ml),run=cy-tip;if(run>=2.3*s&&(!best||run>best.run))best={dir:-1,x,tip,run};}
      for(let x=Math.round(cx-.9*s);x<=Math.round(cx-.3*s);x++){const tip=vrun(x,Math.round(cy),1,ml),run=tip-cy;if(run>=2.3*s&&(!best||run>best.run))best={dir:1,x,tip,run};}
      return best;};
    const flags=sm=>{let n=0;for(let k=0;k<3;k++){let ya,yb;if(sm.dir<0){ya=sm.tip+k*.72*s;yb=ya+.42*s;}else{yb=sm.tip-k*.72*s;ya=yb-.42*s;}
      if(Math.max(D(sm.x-1.0*s,ya,sm.x-.2*s,yb),D(sm.x+.3*s,ya,sm.x+1.1*s,yb))>.5)n++;else break;}return n;};
    const dotted=(cx,cy)=>{const r=.17*s;for(let x=cx+.95*s;x<=cx+1.7*s;x+=Math.max(1,s/8))for(const y of [cy-.5*s,cy-.25*s,cy])if(box(x,y,r,r)>.75&&box(x,y,2.2*r,2.2*r)<.4)return true;return false;};
    st.heads=[];
    for(const c of acc){
      // refine center by centroid
      let sx=0,sy=0,n=0;for(let y=Math.round(c.y-.5*s);y<=c.y+.5*s;y++)for(let x=Math.round(c.x-.7*s);x<=c.x+.7*s;x++)if(px(x,y)){sx+=x;sy+=y;n++;}
      const cx=c.k==='f'&&n?sx/n:c.x,cy=c.k==='f'&&n?sy/n:c.y;
      if(c.k==='f'&&hrun(Math.round(cy-.2*s),Math.round(cx))>2.1*s&&hrun(Math.round(cy+.2*s),Math.round(cx))>2.1*s)continue; // beam
      const sm=findStem(cx,cy);let q;
      if(c.k==='f'){if(!sm)continue;q=[1,.5,.25,.125][flags(sm)];}
      else{if(ring(cx,cy,.95*s,.62*s)>.4&&!sm)continue;q=sm?2:4;}
      if(dotted(cx,cy))q*=1.5;
      const steps=Math.round((st.L[4].y-cy)/(s/2));
      st.heads.push({x:cx,y:cy,q,steps,stem:sm?sm.run:0});
    }
    total+=st.heads.length;
  });
  // group staves into systems (joined at the left edge by a system barline)
  const joined=(a,b)=>{let best=0;for(let x=Math.min(a.xL,b.xL)-3;x<=Math.min(a.xL,b.xL)+3;x++){if(x<0)continue;let c=0,n=0;for(let y=a.bot;y<=b.top;y++){n++;c+=bin[y*W+x];}if(n)best=Math.max(best,c/n);}return best>.85;};
  const systems=[];
  if(layout==='single')staves.forEach(s=>systems.push([s]));
  else if(layout==='grand')for(let i=0;i<staves.length;i+=2)systems.push(staves.slice(i,i+2));
  else{let cur=[staves[0]];for(let i=1;i<staves.length;i++){if(joined(staves[i-1],staves[i]))cur.push(staves[i]);else{systems.push(cur);cur=[staves[i]];}}systems.push(cur);}
  return {systems,staves:staves.length,heads:total};
}
function omrToXml(pages,opt){
  const sys=pages.flatMap(p=>p.systems);
  const cnt={};sys.forEach(s=>cnt[Math.min(4,s.length)]=(cnt[Math.min(4,s.length)]||0)+1);
  const K=+Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||b-a)[0]||1;
  const clefs=Array.from({length:K},(_,i)=>K>=2&&i===K-1?'F':'G');
  const [beats,btype]=opt.time.split('/').map(Number);const M=Math.round(beats*32/btype);
  const SH=[3,0,4,1,5,2,6],FL=[6,2,5,1,4,0,3];
  const toP=(dia)=>{const si=((dia%7)+7)%7,oc=Math.floor(dia/7);let al=0;if(opt.fifths>0&&SH.slice(0,opt.fifths).includes(si))al=1;if(opt.fifths<0&&FL.slice(0,-opt.fifths).includes(si))al=-1;return{step:STEPS[si],alter:al,octave:oc};};
  const seqs=Array.from({length:K},()=>[]);
  for(const system of sys){
    const chords=[];
    system.slice(0,K).forEach((st,k)=>{
      const baseDia=clefs[k]==='F'?18:30; // bottom line: G2 (bass) / E4 (treble)
      const hs=st.heads.slice().sort((a,b)=>a.x-b.x);
      for(const h of hs){const c=chords.find(c=>c.k===k&&Math.abs(c.x-h.x)<.7*st.s);
        if(c){c.hs.push(h);}else chords.push({k,x:h.x,s:st.s,hs:[h]});}
      chords.filter(c=>c.k===k).forEach(c=>c.base=baseDia);
    });
    for(const c of chords){const lead=c.hs.reduce((a,b)=>b.stem>a.stem?b:a);c.u=Math.max(1,Math.round(lead.q*8));
      const dias=[...new Set(c.hs.map(h=>c.base+h.steps))].sort((a,b)=>a-b);c.notes=dias.map(toP);}
    chords.sort((a,b)=>a.x-b.x);
    const cols=[];for(const c of chords){const col=cols[cols.length-1];if(col&&c.x-col.x<.9*c.s&&!col.items.some(i=>i.k===c.k))col.items.push(c);else cols.push({x:c.x,items:[c]});}
    let t=0;const ts=Array(K).fill(0),loc=Array.from({length:K},()=>[]);
    for(const col of cols){
      for(const c of col.items){const sq=loc[c.k];
        if(ts[c.k]<t){sq.push({u:t-ts[c.k],rest:true});ts[c.k]=t;}
        else if(ts[c.k]>t){const l=sq[sq.length-1];const cut=ts[c.k]-t;if(l&&l.u>cut){l.u-=cut;ts[c.k]=t;}}
        sq.push({u:c.u,notes:c.notes});ts[c.k]+=c.u;}
      const nxt=col.items.map(c=>ts[c.k]);t=Math.max(t,Math.min(...nxt));
    }
    let T=Math.max(0,...ts);if(T%M)T+=M-T%M; // systems end on a barline
    for(let k=0;k<K;k++){if(ts[k]<T)loc[k].push({u:T-ts[k],rest:true});seqs[k].push(...loc[k]);}
  }
  return buildXml({title:opt.title,K,clefs,fifths:opt.fifths,beats,btype,bpm:opt.bpm,seqs});
}
$('#oRun').onclick=async()=>{
  if(!pending)return;$('#oRun').disabled=true;
  try{
    const cvs=await toCanvases();const pages=[];
    for(let i=0;i<cvs.length;i++){prog(.4+i/cvs.length*.55,'Reading page '+(i+1)+' of '+cvs.length+'…');await sleep(16);pages.push(omrPage(cvs[i],$('#oLay').value));}
    const nSt=pages.reduce((a,p)=>a+p.staves,0),nH=pages.reduce((a,p)=>a+p.heads,0);
    if(!nSt||!nH)throw new Error('No staves or notes were found. Try a sharper, straight, digitally engraved page.');
    prog(.97,'Engraving…');
    const xml=omrToXml(pages,{fifths:+$('#oKey').value,time:$('#oTime').value,bpm:+$('#oBpm').value||100,title:pending.file.name.replace(/\.[^.]+$/,'')});
    S.origImgs=cvs.map(c=>{const t=document.createElement('canvas');const sc=1000/c.width;t.width=1000;t.height=Math.round(c.height*sc);t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',.75);});
    await loadXml(xml);$('#omr').hidden=true;pending=null;
    $('#origRow').hidden=false;$('#cmpImgs').innerHTML=S.origImgs.map(u=>`<img src="${u}" alt="Scanned page">`).join('');
    toast('Read '+nSt+' staves and '+nH+' notes. Tap any note to fix it, or compare with the original in Settings.',6000);
  }catch(e){console.error(e);prog(0,e.message||'Recognition failed.');$('#oRun').disabled=false;}
};
function clearOrig(){S.origImgs=[];$('#origRow').hidden=true;$('#cmp').hidden=true;}
$('#origB').onclick=()=>{$('#cmp').hidden=false;closeDrawer();};
$('#partsB').onclick=()=>openDrawer('parts');$('#cmpX').onclick=()=>$('#cmp').hidden=true;

/* ================= export ================= */
async function saveFile(name,blob){
  try{
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  }catch(e){toast('Download failed. Try Copy MusicXML instead.',5000);}
}
function midiFile(){
  const tpq=480,ev=[];
  S.segQ.forEach((q,i)=>{const us=Math.round(60e6/(S.segBpm[i]*fac()));ev.push({t:Math.round(q*tpq),o:0,d:[0xFF,0x51,3,(us>>16)&255,(us>>8)&255,us&255]});});
  S.parts.forEach((p,i)=>{let ch=i%15;if(ch>=9)ch++;ev.push({t:0,o:0,d:[0xC0|ch,INS[instOf(i)].gm||0]});});
  for(const n of S.play){if(n.perc||!audible(n))continue;let ch=n.part%15;if(ch>=9)ch++;const v=Math.round(clamp(n.vel,0,1)*127);
    ev.push({t:Math.round(n.q*tpq),o:2,d:[0x90|ch,n.midi,v]});ev.push({t:Math.round((n.q+n.pdur)*tpq),o:1,d:[0x80|ch,n.midi,0]});}
  ev.sort((a,b)=>a.t-b.t||a.o-b.o);
  const tr=[];let last=0;const vl=v=>{const b=[v&127];while(v>>=7)b.unshift((v&127)|128);return b;};
  for(const e of ev){tr.push(...vl(e.t-last),...e.d);last=e.t;}tr.push(0,0xFF,0x2F,0);
  const L=tr.length;return new Uint8Array([0x4D,0x54,0x68,0x64,0,0,0,6,0,0,0,1,tpq>>8,tpq&255,0x4D,0x54,0x72,0x6B,(L>>>24)&255,(L>>16)&255,(L>>8)&255,L&255,...tr]);
}
const safeName=()=>(S.title||'score').replace(/[^\p{L}\p{N} _.-]/gu,'').trim()||'score';
$('#exS').onclick=async()=>{const z=new JSZip();z.file(safeName()+'.musicxml',serialize());z.file(safeName()+'.mid',midiFile());scoreEl.querySelectorAll('svg').forEach((sv,i)=>z.file(safeName()+' page '+(i+1)+'.svg',new XMLSerializer().serializeToString(sv)));await saveFile(safeName()+'.zip',await z.generateAsync({type:'blob'}));};
$('#exC').onclick=async()=>{try{await navigator.clipboard.writeText(serialize());toast('MusicXML copied.');}catch(e){toast('Clipboard blocked in this view.');}};
$('#exA').onclick=async()=>{
  if(!S.play.length)return;await loadUsed();busy(true,'Rendering audio…');
  try{const dur=secOf(S.endQ)/fac()+2.6,sr=44100;const oac=new OfflineAudioContext(2,Math.ceil(dur*sr),sr);const e=mkChain(oac);
    const t0=.1;S.play.forEach((n,i)=>{if(!audible(n))return;const F=feel(n,i);const t=Math.max(0,t0+secOf(F.tq)/fac()+F.dt);const d=Math.max(.03,t0+secOf(F.te)/fac()-t);const out=partOut(e,n.part);if(n.perc)perc(e,t,F.v,out);else voice(e,instOf(n.part),n.midi,t,d,F.v,out,n.vw,n.cons);});
    const buf=await oac.startRendering();const wav=toWav(buf);const z=new JSZip();z.file(safeName()+'.wav',wav);
    busy(true,'Packing…');await saveFile(safeName()+' audio.zip',await z.generateAsync({type:'blob'}));
  }catch(e){console.error(e);toast('Audio render failed: '+e.message);}busy(false);
};
function toWav(b){const ch=b.numberOfChannels,n=b.length,o=new DataView(new ArrayBuffer(44+n*ch*2));const w=(p,s)=>{for(let i=0;i<s.length;i++)o.setUint8(p+i,s.charCodeAt(i));};
  w(0,'RIFF');o.setUint32(4,36+n*ch*2,true);w(8,'WAVE');w(12,'fmt ');o.setUint32(16,16,true);o.setUint16(20,1,true);o.setUint16(22,ch,true);o.setUint32(24,b.sampleRate,true);o.setUint32(28,b.sampleRate*ch*2,true);o.setUint16(32,ch*2,true);o.setUint16(34,16,true);w(36,'data');o.setUint32(40,n*ch*2,true);
  const cs=[...Array(ch)].map((_,i)=>b.getChannelData(i));let p=44;for(let i=0;i<n;i++)for(let c=0;c<ch;c++){const v=clamp(cs[c][i],-1,1);o.setInt16(p,v<0?v*32768:v*32767,true);p+=2;}return new Blob([o.buffer],{type:'audio/wav'});}

/* ================= UI wiring ================= */
$('#play').onclick=()=>{ensureAudio();S.playing?pause():play();};
$('#stop').onclick=stopAll;
let dragging=false;const pos=$('#pos');
pos.addEventListener('pointerdown',()=>dragging=true);
pos.addEventListener('input',()=>{if(!S.playing){S.pos=pos.value/100;moveCursorTo(S.pos,false);updTime(true);}});
pos.addEventListener('change',()=>{dragging=false;seek(pos.value/100);});
function updBps(){$('#bps').textContent=(S.bpm*S.speed/60).toFixed(2)+' beats/s';}
function setBpm(v){v=clamp(Math.round(v)||S.bpm,20,400);retime(()=>S.bpm=v);$('#bpm').value=v;updBps();updTime(true);}
$('#bpm').onchange=e=>setBpm(+e.target.value);$('#bpmM').onclick=()=>setBpm(S.bpm-2);$('#bpmP').onclick=()=>setBpm(S.bpm+2);
$('#speed').oninput=e=>{const v=+e.target.value/100;retime(()=>S.speed=v);$('#spv').textContent=e.target.value+'%';updBps();updTime(true);};
function toggleMetro(){S.metro=!S.metro;$('#metro').classList.toggle('on',S.metro);if(S.playing)S.bi=lowerBound(S.beats,qAtTime(E.ac.currentTime+LOOK));}
$('#metro').onclick=()=>{ensureAudio();toggleMetro();};
function setLoopRange(){let a=clamp(+$('#lA').value||1,1,S.nM||1),b=clamp(+$('#lB').value||1,1,S.nM||1);if(b<a)[a,b]=[b,a];S.loop.fa=a;S.loop.fb=b;S.loop.a=S.mStart[a-1]||0;S.loop.b=b<S.nM?S.mStart[b]:S.endQ;if(S.loop.b<=S.loop.a)S.loop.b=S.endQ;
  $('#loopL').textContent=S.loop.on?a+'–'+b:'Loop';}
function toggleLoop(){setLoopRange();S.loop.on=!S.loop.on;$('#loop').classList.toggle('on',S.loop.on);setLoopRange();
  if(S.playing&&S.loop.on){const q=nowQ();if(q<S.loop.a||q>=S.loop.b)seek(S.loop.a);}}
$('#loop').onclick=toggleLoop;$('#lA').onchange=$('#lB').onchange=setLoopRange;
$('#kbdB').onclick=()=>{const k=$('#kbd');k.hidden=!k.hidden;$('#kbdB').classList.toggle('on',!k.hidden);if(!k.hidden)k.scrollLeft=(k.scrollWidth-k.clientWidth)*.42;measureTp();};
// drawer
function openDrawer(tab){$('#drawer').classList.add('open');$('#shade').hidden=false;if(typeof tab==='string')showTab(tab);}
function showTab(t){document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));document.querySelectorAll('.pane').forEach(p=>p.hidden=p.dataset.pane!==t);}
document.querySelector('.tabs').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b)showTab(b.dataset.tab);});
function closeDrawer(){$('#drawer').classList.remove('open');$('#shade').hidden=true;}
$('#gear').onclick=openDrawer;$('#dClose').onclick=closeDrawer;$('#shade').onclick=closeDrawer;
const instOptions=sel=>'<optgroup label="Recorded instruments">'+Object.entries(INS).filter(([,v])=>v.file).map(([k,v])=>`<option value="${k}"${k===sel?' selected':''}>${v.n}</option>`).join('')+
  '</optgroup><optgroup label="Singing voices">'+Object.entries(INS).filter(([,v])=>v.vox).map(([k,v])=>`<option value="${k}"${k===sel?' selected':''}>${v.n}</option>`).join('')+'</optgroup><optgroup label="Synthesized">'+Object.entries(INS).filter(([,v])=>v.syn).map(([k,v])=>`<option value="${k}"${k===sel?' selected':''}>${v.n}</option>`).join('')+'</optgroup>';
$('#inst').innerHTML='<option value="">Per part (from score)</option><option value="auto">Reset to score\'s instruments</option>'+instOptions('');
$('#inst').onchange=e=>{const v=e.target.value;if(!v)return;S.partInst=v==='auto'?S.parts.map(p=>p.auto):S.parts.map(()=>v);e.target.value='';buildParts();loadUsed().then(()=>preview(60,0));};
$('#vol').oninput=e=>{S.vol=e.target.value/100;if(E)E.master.gain.setTargetAtTime(S.vol,E.ac.currentTime,.02);};
$('#rev').oninput=e=>{S.reverb=e.target.value/100;if(E)setRev(E);};
$('#cin').onclick=e=>{S.countIn=!S.countIn;e.target.classList.toggle('on',S.countIn);e.target.textContent=S.countIn?'On':'Off';};
$('#fol').onclick=e=>{S.follow=!S.follow;e.target.classList.toggle('on',S.follow);e.target.textContent=S.follow?'On':'Off';};
function buildParts(){
  const box=$('#parts');box.textContent='';box.className='';
  S.parts.forEach((p,pi)=>{
    const row=document.createElement('div');row.className='part';row.style.flexWrap='wrap';
    const nm=document.createElement('b');nm.textContent=p.name;nm.style.flex='1 1 100%';
    const sel=document.createElement('select');sel.innerHTML=instOptions(instOf(pi));sel.setAttribute('aria-label','Instrument for '+p.name);
    sel.style.cssText='height:40px;border-radius:10px;border:1px solid var(--line);background:transparent;padding:0 8px;font-size:16px;flex:1';
    sel.onchange=()=>{S.partInst[pi]=sel.value;loadUsed([sel.value]).then(()=>preview(p.name&&S.play.find(n=>n.part===pi)?.midi||60,pi));};
    row.append(nm,sel);
    p.staves.forEach((idx,j)=>{const b=document.createElement('button');const lab=p.staves.length>1?(p.staves.length===2?['RH','LH'][j]:'S'+(j+1)):'';
      const upd=()=>{const m=S.muted.has(idx);b.className='ib'+(m?'':' on');b.textContent=(lab?lab+' ':'')+(m?'muted':'on');};
      b.onclick=()=>{if(S.muted.has(idx))S.muted.delete(idx);else S.muted.add(idx);upd();};upd();row.appendChild(b);});
    const so=document.createElement('button');const updS=()=>{so.className='ib'+(S.solo.has(pi)?' on':'');so.textContent='Solo';};updS();
    so.onclick=()=>{if(S.solo.has(pi))S.solo.delete(pi);else S.solo.add(pi);buildParts();};row.appendChild(so);
    const mix=document.createElement('div');mix.className='grp';mix.style.cssText='flex:1 1 100%;align-items:center;gap:8px;font-size:13px;color:var(--mute)';
    const vol=document.createElement('input');vol.type='range';vol.min=0;vol.max=150;vol.value=Math.round((S.partVol[pi]??1)*100);vol.style.flex='1';vol.setAttribute('aria-label','Volume for '+p.name);
    const pan=document.createElement('input');pan.type='range';pan.min=-100;pan.max=100;pan.value=Math.round((S.partPan[pi]||0)*100);pan.style.flex='1';pan.setAttribute('aria-label','Pan for '+p.name);
    vol.oninput=()=>{S.partVol[pi]=vol.value/100;const o=E&&E.pb&&E.pb[pi];if(o)o.g.gain.setTargetAtTime(S.partVol[pi],E.ac.currentTime,.02);};
    pan.oninput=()=>{S.partPan[pi]=pan.value/100;const o=E&&E.pb&&E.pb[pi];if(o&&o.p)o.p.pan.setTargetAtTime(S.partPan[pi],E.ac.currentTime,.02);};
    pan.ondblclick=()=>{pan.value=0;pan.oninput();};
    mix.append('Vol',vol,'L',pan,'R');row.appendChild(mix);
    box.appendChild(row);
  });
}
$('#trM').onclick=()=>docEdit(()=>transposeAll(-1));$('#trP').onclick=()=>docEdit(()=>transposeAll(1));
async function setZoom(z){S.zoom=clamp(Math.round(z*100)/100,.4,2.5);$('#zV').textContent=Math.round(S.zoom*100)+'%';busy(true,'Engraving…');await sleep(10);osmd.zoom=S.zoom;osmd.render();afterRender();busy(false);}
$('#zM').onclick=()=>setZoom(S.zoom-.1);$('#zP').onclick=()=>setZoom(S.zoom+.1);
async function setLayout(l){S.layout=l;$('#lyP').classList.toggle('on',l==='A4_P');$('#lyS').classList.toggle('on',l!=='A4_P');if(!S.doc)return;busy(true,'Engraving…');await sleep(10);osmd.setOptions({pageFormat:l});osmd.render();afterRender();busy(false);}
$('#lyP').onclick=()=>setLayout('A4_P');$('#lyS').onclick=()=>setLayout('Endless');
$('#revert').onclick=async()=>{if(!S.orig)return;pause();pushUndo();S.transpose=0;await restore(S.orig);$('#trV').textContent='0';toast('Reverted to the file as opened. Undo brings your edits back.');};
$('#demo').onclick=()=>{pause();loadDemo();};
// keyboard shortcuts
addEventListener('keydown',e=>{
  if(e.target.closest('input,select,textarea'))return;
  const r=S.sel&&recOf(S.sel);const k=e.key;
  if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='z'){e.preventDefault();(e.shiftKey?$('#redo'):$('#undo')).click();return;}
  if((e.ctrlKey||e.metaKey)&&k.toLowerCase()==='y'){e.preventDefault();$('#redo').click();return;}
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(k===' '){e.preventDefault();$('#play').click();return;}
  if(k==='m'||k==='M'){$('#metro').click();return;}
  if(k==='l'||k==='L'){toggleLoop();return;}
  if(k==='k'||k==='K'){$('#kbdB').click();return;}
  if(k==='f'||k==='F'){setFocus(!document.body.classList.contains('focus'));return;}
  if((k==='t'||k==='T')&&!S.sel){tap();return;}
  if(k==='Escape'){if(S.sel){S.sel=null;applySel();}closeDrawer();setFocus(false);return;}
  if(!r)return;
  const map={ArrowUp:e.shiftKey?'o+':'up',ArrowDown:e.shiftKey?'o-':'down','.':'dot',r:'rest',R:'rest',c:'chord',C:'chord',Delete:'del',Backspace:'del',Enter:'play'};
  if(map[k]){e.preventDefault();editAct(map[k],r);return;}
  if(k==='ArrowRight'){e.preventDefault();neighbor(1);return;}
  if(k==='ArrowLeft'){e.preventDefault();neighbor(-1);return;}
  const d={1:'whole',2:'half',3:'quarter',4:'eighth',5:'16th'}[k];if(d){edit(()=>setDur(r,d,false));}
});
// layout: keep edit chip above transport, re-engrave on width change
function measureTp(){document.documentElement.style.setProperty('--tb',($('#tp').offsetHeight+($('#kbd').hidden?0:$('#kbd').offsetHeight))+'px');}
let lastW=0,rT;const ro=new ResizeObserver(()=>{measureTp();const w=scoreEl.clientWidth;if(!S.doc||Math.abs(w-lastW)<8)return;lastW=w;clearTimeout(rT);rT=setTimeout(()=>{osmd.render();afterRender();},250);});
ro.observe($('#sheet'));ro.observe($('#tp'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&E&&E.ac.state==='suspended'&&S.playing)E.ac.resume();});

/* ================= extra features ================= */
let lyT;function showLyric(t){const el=$('#lyr');el.textContent='♪ '+t;clearTimeout(lyT);lyT=setTimeout(()=>el.textContent='',2500);}
$('#vow').onchange=e=>{S.vowelMode=e.target.value;};
$('#a4').onchange=e=>{S.a4=clamp(+e.target.value||440,400,480);e.target.value=S.a4;preview(69,0);};
const swLab=()=>{$('#swV').textContent=S.swing<=.5?'Straight':Math.round(S.swing*100)+'%';};
$('#swing').oninput=e=>{S.swing=+e.target.value/100;swLab();};
$('#hum').oninput=e=>{S.human=+e.target.value/100;};
function setTrainer(on){S.trainer.on=on;const b=$('#trn');b.classList.toggle('on',on);b.textContent=on?'On':'Off';
  if(on){S.trainer.from=clamp(+$('#trF').value||60,25,100)/100;S.trainer.step=clamp(+$('#trS').value||5,1,25)/100;retime(()=>S.speed=S.trainer.from);S.uiDirty=true;if(!S.loop.on)toggleLoop();
    toast('Speed trainer: starts at '+Math.round(S.trainer.from*100)+'%, adds '+Math.round(S.trainer.step*100)+'% each loop until full speed.');}}
$('#trn').onclick=()=>setTrainer(!S.trainer.on);
$('#jmpB').onclick=()=>{const b=clamp(+$('#jmp').value||1,1,S.nM||1);seek(S.mStart[b-1]||0);closeDrawer();};
let taps=[];function tap(){const t=performance.now();taps=taps.filter(x=>t-x<2500);taps.push(t);if(taps.length>=3){const iv=(taps[taps.length-1]-taps[0])/(taps.length-1);setBpm(60000/iv);}$('#tap').textContent=taps.length>=3?'Tap ✓':'Tap '+taps.length;clearTimeout(tap.t);tap.t=setTimeout(()=>$('#tap').textContent='Tap',2600);}
$('#tap').onclick=tap;
function setFocus(on){document.body.classList.toggle('focus',on);$('#unfocus').hidden=!on;
  try{if(on&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(()=>{});if(!on&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});}catch(_){}}
$('#focus').onclick=()=>setFocus(true);$('#unfocus').onclick=()=>setFocus(false);
async function setRainbow(on){S.rainbow=on;const b=$('#rain');b.classList.toggle('on',on);b.textContent=on?'On':'Off';if(!osmd||!S.doc)return;
  busy(true,'Engraving…');await sleep(10);try{osmd.setOptions({coloringMode:on?1:0,coloringEnabled:true});osmd.render();afterRender();}catch(e){toast('Note coloring is not supported by this notation engine version.');}busy(false);}
$('#rain').onclick=()=>setRainbow(!S.rainbow);
// remember settings and the last score in this browser
const LS={get(k){try{return JSON.parse(localStorage.getItem('bachordview:'+k));}catch(e){return null;}},set(k,v){try{localStorage.setItem('bachordview:'+k,JSON.stringify(v));}catch(e){}}};
function saveSettings(){LS.set('settings',{zoom:S.zoom,layout:S.layout,vol:S.vol,reverb:S.reverb,a4:S.a4,swing:S.swing,human:S.human,follow:S.follow,countIn:S.countIn,vowelMode:S.vowelMode,rainbow:S.rainbow});}
let svT;function saveScore(){clearTimeout(svT);svT=setTimeout(()=>{if(!S.doc)return;const x=serialize();if(x.length<1.8e6)LS.set('score',{xml:x,orig:S.orig.length<1.8e6?S.orig:x,inst:S.partInst});},900);}
setInterval(saveSettings,3000);
function applySettings(){const st=LS.get('settings');if(!st)return;
  if(st.zoom)S.zoom=st.zoom;if(st.layout)S.layout=st.layout;if(st.vol!=null)S.vol=st.vol;if(st.reverb!=null)S.reverb=st.reverb;if(st.a4)S.a4=st.a4;if(st.swing)S.swing=st.swing;
  if(st.human!=null)S.human=st.human;if(st.follow!=null)S.follow=st.follow;if(st.countIn!=null)S.countIn=st.countIn;if(st.vowelMode)S.vowelMode=st.vowelMode;S.rainbow=!!st.rainbow;
  $('#vol').value=Math.round(S.vol*100);$('#rev').value=Math.round(S.reverb*100);$('#a4').value=S.a4;$('#swing').value=Math.round(S.swing*100);swLab();$('#hum').value=Math.round(S.human*100);
  $('#vow').value=S.vowelMode;$('#zV').textContent=Math.round(S.zoom*100)+'%';
  $('#fol').classList.toggle('on',S.follow);$('#fol').textContent=S.follow?'On':'Off';$('#cin').classList.toggle('on',S.countIn);$('#cin').textContent=S.countIn?'On':'Off';
  $('#rain').classList.toggle('on',S.rainbow);$('#rain').textContent=S.rainbow?'On':'Off';}
async function boot(){
  const sv=LS.get('score');
  if(sv&&sv.xml){busy(true,'Restoring your last score…');
    try{await loadXml(sv.xml);S.orig=sv.orig||sv.xml;if(sv.inst&&sv.inst.length===S.parts.length){S.partInst=sv.inst;buildParts();loadUsed();}busy(false);return;}catch(e){busy(false);}}
  await loadDemo();
}

/* ================= demo score: Ode to Joy (Beethoven / Schiller, public domain) ================= */
function demoXml(){
  const mel=['E4:q E4:q F4:q G4:q','G4:q F4:q E4:q D4:q','C4:q C4:q D4:q E4:q','E4:q. D4:e D4:h',
    'E4:q E4:q F4:q G4:q','G4:q F4:q E4:q D4:q','C4:q C4:q D4:q E4:q','D4:q. C4:e C4:h',
    'D4:q D4:q E4:q C4:q','D4:q E4:e F4:e E4:q C4:q','D4:q E4:e F4:e E4:q D4:q','C4:q D4:q G3:h',
    'E4:q E4:q F4:q G4:q','G4:q F4:q E4:q D4:q','C4:q C4:q D4:q E4:q','D4:q. C4:e C4:h'].map(m=>m.replace(/([A-G])(\d)/g,(x,a,o)=>a+(+o+1)));
  const lyr=[['Freu-','de','schö-','ner'],['Göt-','ter-','fun-','ken,'],['Toch-','ter','aus','E-'],['ly-','si-','um!'],['Wir','be-','tre-','ten'],['feu-','er-','trun-','ken,'],
    ['Himm-','li-','sche,','dein'],['Hei-','lig-','tum!'],['Dei-','ne','Zau-','ber'],['bin-','den','_','wie-','der,'],['was','die','_','Mo-','de'],['streng','ge-','teilt;'],
    ['Al-','le','Men-','schen'],['wer-','den','Brü-','der,'],['wo','dein','sanf-','ter'],['Flü-','gel','weilt.']];
  const chords=[['C','C'],['G','G7'],['Am','C'],['G','G'],['C','C'],['G','G7'],['Am','F'],['G7','C'],['G','C'],['G','Am'],['G','G'],['C','G/B'],['C','C'],['G','G7'],['Am','F'],['G7','C']];
  const bass=['C3:h C3:h','G2:h G2:h','A2:h C3:h','G2:h G2:h','C3:h C3:h','G2:h G2:h','A2:h F2:h','G2:h C3:h','G2:h C3:h','G2:h A2:h','G2:h G2:h','C3:h B2:h','C3:h C3:h','G2:h G2:h','A2:h F2:h','G2:q D3:q C3:h'];
  const DU={w:[8,'whole',0],h:[4,'half',0],'q.':[3,'quarter',1],q:[2,'quarter',0],e:[1,'eighth',0]};
  const harmony=c=>{const [r,b]=c.split('/');const root=r[0],kind=r.endsWith('m')?'minor':r.endsWith('7')?'dominant':'major';
    return `<harmony><root><root-step>${root}</root-step></root><kind${kind==='dominant'?' text="7"':kind==='minor'?' text="m"':''}>${kind}</kind>${b?`<bass><bass-step>${b}</bass-step></bass>`:''}</harmony>`;};
  let cont=false;
  const note=(tok,ly)=>{const [p,du]=tok.split(':');const [d,ty,dot]=DU[du];let l='';
    if(ly&&ly!=='_'){const more=ly.endsWith('-'),txt=ly.replace(/-$/,'');const syl=more?(cont?'middle':'begin'):(cont?'end':'single');cont=more;
      l=`<lyric number="1"><syllabic>${syl}</syllabic><text>${esc(txt)}</text></lyric>`;}
    return `<note><pitch><step>${p[0]}</step><octave>${p.slice(1)}</octave></pitch><duration>${d}</duration><voice>1</voice><type>${ty}</type>${dot?'<dot/>':''}${l}</note>`;};
  let x='<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><work><work-title>Ode to Joy</work-title></work><identification><creator type="composer">Ludwig van Beethoven</creator><creator type="lyricist">Friedrich Schiller</creator></identification>'+
    '<part-list><score-part id="P1"><part-name>Soprano</part-name><score-instrument id="P1-I1"><instrument-name>Soprano</instrument-name><instrument-sound>voice.soprano</instrument-sound></score-instrument></score-part>'+
    '<score-part id="P2"><part-name>Cello</part-name><score-instrument id="P2-I1"><instrument-name>Violoncello</instrument-name></score-instrument></score-part></part-list><part id="P1">';
  const attr=(clef,line)=>`<attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>${clef}</sign><line>${line}</line></clef></attributes>`;
  mel.forEach((m,i)=>{x+=`<measure number="${i+1}">`;
    if(!i)x+=attr('G',2)+'<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>104</per-minute></metronome></direction-type><sound tempo="104"/></direction><direction placement="below"><direction-type><dynamics><mf/></dynamics></direction-type></direction>';
    if(i===8)x+='<direction placement="below"><direction-type><dynamics><p/></dynamics></direction-type></direction>';
    if(i===12)x+='<direction placement="below"><direction-type><dynamics><f/></dynamics></direction-type></direction>';
    let pos=0;x+=harmony(chords[i][0]);
    m.split(' ').forEach((t,j)=>{if(pos===4)x+=harmony(chords[i][1]);x+=note(t,lyr[i][j]);pos+=DU[t.split(':')[1]][0];});
    if(i===mel.length-1)x+='<barline location="right"><bar-style>light-heavy</bar-style></barline>';
    x+='</measure>';});
  x+='</part><part id="P2">';
  bass.forEach((m,i)=>{x+=`<measure number="${i+1}">`+(i?'':attr('F',4)+'<direction placement="below"><direction-type><dynamics><p/></dynamics></direction-type></direction>')+m.split(' ').map(t=>note(t)).join('')+
    (i===bass.length-1?'<barline location="right"><bar-style>light-heavy</bar-style></barline>':'')+'</measure>';});
  return x+'</part></score-partwise>';
}
async function loadDemo(){busy(true,'Engraving…');try{await loadXml(demoXml());clearOrig();}catch(e){toast(e.message);}busy(false);}

/* ================= boot ================= */
applySettings();measureTp();setLayout(S.layout);
if(!window.opensheetmusicdisplay){$('#ttl').textContent='Could not load the notation engine';toast('The notation library failed to load. Check your connection and reload.',8000);}
else{makeOSMD();if(S.rainbow){try{osmd.setOptions({coloringMode:1,coloringEnabled:true});}catch(_){}}boot();}
requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol==='https:')addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}
