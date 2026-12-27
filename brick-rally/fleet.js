// All numbers are arcade tuning values on the game's snow, not road-test or factory data.
// Model coordinates in each recipe are proportions in the common brick grid.
export const groups=['1990s','Group B','Classics','WRC','Rally1 & Rally2','Original'];
const W=0xfffdfa,R=0xeb2026,B=0x0747cb,K=0x172134,Y=0xffcc00,L=0x53bdff,G=0x10ac58,N=0x132c58,S=0xc7d7e4,O=0xff6818,A=0xe6a13c;
const body={
 // roof height, windscreen base/top, rear glass top/base, length, width, belt height
 saloon:[1.85,-.91,-.246,.80,1.48,1.055,1,1.18],
 square:[1.92,-.82,-.36,1.20,1.69,.963,.996,1.17],
 hatch:[1.88,-1.03,-.21,1.20,1.75,.97,1,1.20],
 proto:[1.80,-1.05,-.36,.91,1.58,.99,1.05,1.09],
 coupe:[1.65,-.91,-.16,.60,1.46,1.03,1.015,1.06],
 retro:[1.84,-.81,-.40,.82,1.31,1.035,.961,1.11],
 mini:[1.98,-.885,-.64,1.47,1.72,.845,.92,1.14],
 aero:[1.88,-1.18,-.34,1.17,1.84,.995,1.05,1.24],
};
function entry(id,brand,name,era,drive,number,tune,shape,front,wing,decor,colors,adjust={},voice=1){
 const [top,zero,grip,brake,agility]=tune;
 const [h,f,a,b,r,l,w,belt]=body[shape],cap=top/3.6;
 const [color,accent,trim,roof,rim]=colors;
 return {id,brand,name,full:brand+' '+name,era,drive,number,top,zero,grip,brake,agility,cap,power:cap*Math.atanh((100/3.6)/cap)/zero,
  h,f,a,b,r,l,w,belt,shape,front,wing,decor,color,accent,trim,roof,rim,voice,...adjust};
}
export const cars=[
 entry('impreza','Subaru','Impreza WRC',0,'4WD',3,[168,2.7,93,85,91],'saloon','scoops','deck','comet',[0x0643da,Y,0xbeed24,0x0643da,A],{b:.73,h:1.82},.83),
 entry('evo','Mitsubishi','Lancer Evo VI',0,'4WD',1,[172,2.6,87,89,85],'saloon','evo','tall','bolt',[R,W,K,W,W],{f:-.83,a:-.31,b:.89,l:1.065},.97),
 entry('hf','Lancia','Delta HF Integrale',0,'4WD',4,[162,2.8,96,88,96],'square','quad','lip','bands',[W,0x1369e0,R,W,W],{a:-.42,b:1.22,r:1.75},1.06),
 entry('gt4','Toyota','Celica GT-Four',0,'4WD',5,[177,2.9,84,86,80],'coupe','celica','deck','swirl',[W,G,R,W,W],{h:1.70,b:.62,r:1.79,l:1.078},.93),
 entry('cossie','Ford','Escort RS Cosworth',0,'4WD',8,[171,2.8,87,85,95],'hatch','escort','whale','bands',[0x0075cf,W,Y,0x0075cf,W],{h:1.84,a:-.31,b:1.07,r:1.87,l:1.015},1.04),
 entry('corolla','Toyota','Corolla WRC',0,'4WD',2,[164,2.7,92,95,98],'hatch','swept','lip','swirl',[W,R,G,W,S],{l:.942,b:1.11},1.14),
 entry('legacy','Subaru','Legacy RS',0,'4WD',9,[170,3.0,94,83,84],'saloon','block','low','comet',[0x174cb9,0xffdd02,0xffab0b,0x174cb9,A],{h:1.89,b:.94,r:1.46,l:1.085},.79),
 entry('sierra','Ford','Sierra RS Cosworth',0,'RWD',7,[178,3.1,76,79,89],'saloon','block','whale','sprint',[W,B,0x58c7ff,W,W],{l:1.09,r:1.89,h:1.79},.88),
 entry('s1','Audi','Sport quattro S1',1,'4WD',5,[182,2.55,77,77,78],'retro','audi','stack','quattro',[W,Y,0x303743,W,W],{a:-.29,b:.71,r:1.55,h:1.79,l:1,w:1.065},.78),
 entry('t16','Peugeot','205 Turbo 16',1,'4WD',2,[169,2.5,84,82,96],'square','block','shelf','bands',[W,B,Y,W,W],{l:.936,f:-.98,h:1.86,b:1.22,r:1.84,w:1.04},1.13),
 entry('s4','Lancia','Delta S4',1,'4WD',6,[178,2.4,78,78,84],'square','quad','shelf','bands',[W,0x144fb9,R,W,W],{h:1.92,b:1.06,r:1.78,l:.98,w:1.075},.98),
 entry('037','Lancia','Rally 037',1,'RWD',1,[176,2.9,76,89,94],'coupe','quad','duck','bands',[W,0x1671cc,R,W,S],{h:1.62,a:-.29,b:.59,l:1.055,w:1.056},1.09),
 entry('rs200','Ford','RS200',1,'4WD',6,[180,2.6,80,81,82],'proto','round','arch','sprint',[W,0x155ec6,L,W,W],{h:1.69,f:-1.32,a:-.65,b:.59,r:1.31},1.14),
 entry('r5','Renault','5 Turbo',1,'RWD',9,[160,2.9,78,90,100],'square','block','lowroof','sprint',[Y,W,K,Y,S],{h:1.86,l:.902,b:1.35,r:1.86,w:1.052},1.25),
 entry('metro','MG','Metro 6R4',1,'4WD',3,[166,2.6,81,84,98],'square','escort','stack','bolt',[0x1465ca,W,R,W,W],{l:.893,h:1.99,a:-.42,b:1.15,r:1.76,w:1.08},.9),
 entry('mini','Mini','Cooper S',2,'FWD',7,[147,3.5,97,96,100],'mini','mini','none','twin',[0xd81219,W,W,W,S],{w:.899},1.29),
 entry('a110','Alpine','A110',2,'RWD',4,[162,3.2,80,90,99],'coupe','alpine','none','twin',[0x0080e8,W,0xfac400,0x0080e8,S],{h:1.53,b:.46,r:1.39,l:.968,w:.948,belt:1.016},1.22),
 entry('stratos','Lancia','Stratos HF',2,'RWD',4,[173,2.95,75,87,98],'coupe','wedge','duck','chevron',[W,0x00a55f,R,0x039354,Y],{l:.971,w:1.054,h:1.58,f:-1.26,a:-.49,b:.45,r:1.13,belt:1.02},.91),
 entry('mk2','Ford','Escort RS1800',2,'RWD',5,[160,3.35,81,88,96],'retro','round','low','sprint',[W,0x0b59b4,L,W,W],{l:1.01,h:1.82},1.16),
 entry('131','Fiat','131 Abarth',2,'RWD',1,[165,3.3,82,85,91],'retro','quad','low','bands',[0x2085ed,W,0x112f71,0x2085ed,W],{h:1.91,a:-.50,b:.99,r:1.38},1.04),
 entry('911','Porsche','911 SC',2,'RWD',8,[179,3.2,73,90,85],'coupe','porsche','duck','twin',[0xffb501,K,R,0xffb501,K],{l:1.053,h:1.71,b:.40,r:1.80,w:.975},.81),
 entry('206','Peugeot','206 WRC',3,'4WD',2,[167,2.7,95,90,98],'hatch','swept','lip','chevron',[S,R,K,S,S],{l:.91,h:1.83,b:1.08,r:1.74},1.18),
 entry('focus','Ford','Focus RS WRC',3,'4WD',4,[175,2.8,89,87,87],'hatch','swept','shelf','swirl',[W,B,0x99d708,W,W],{l:1.03,r:1.91,h:1.92},1.02),
 entry('xsara','Citroën','Xsara WRC',3,'4WD',3,[171,2.85,94,93,89],'coupe','swept','low','chevron',[0xe11921,0xfdd801,W,0xe11921,W],{h:1.78,b:.92,r:1.89,l:1.035},1.01),
 entry('c4','Citroën','C4 WRC',3,'4WD',1,[174,2.65,89,96,85],'hatch','v','shelf','comet',[R,W,N,W,W],{h:1.84,b:.91,r:1.9,l:1.036},.96),
 entry('polo','Volkswagen','Polo R WRC',3,'4WD',1,[176,2.7,92,92,93],'hatch','slit','double','bolt',[W,0x1555cc,0x4abaff,N,W],{h:1.91,l:.978,b:1.33},1.08),
 entry('fiesta','Ford','Fiesta WRC',3,'4WD',8,[173,2.55,88,89,97],'aero','wide','double','bolt',[N,0x09a1e6,W,N,W],{h:1.93,l:.97,b:1.14},1.17),
 entry('fabia','Škoda','Fabia RS Rally2',4,'4WD',2,[168,2.9,98,94,96],'hatch','split','shelf','bolt',[0x58c711,K,W,K,0x42495a],{h:1.93,b:1.33,r:1.8},1.12),
 entry('yaris','Toyota','GR Yaris Rally1',4,'4WD',1,[179,2.5,87,92,90],'aero','wide','double','chevron',[W,R,K,K,0x384353],{l:.998,w:1.075,h:1.86,r:1.86},1.11),
 entry('i20','Hyundai','i20 N Rally1',4,'4WD',8,[178,2.55,89,95,86],'aero','slit','double','bolt',[0x79c4f6,0xff371d,N,N,0x243450],{h:1.90,l:1.025,b:1.15,w:1.067},.92),
 entry('puma','Ford','Puma Rally1',4,'4WD',9,[181,2.65,85,88,92],'aero','v','double','comet',[0x202c72,0xff367d,0x59d5ff,0x2844be,W],{b:.88,r:1.87,h:1.84,l:1.048},1.02),
 entry('brick','Brick','Rally 07',5,'4WD',7,[162,2.39,88,86,88],'square','block','deck','twin',[0xf32321,W,0xffbc0b,W,W],{l:1,h:1.91,w:1,b:1,r:1.41},1)
];
export const carById=id=>cars.find(v=>v.id===id)||cars[0];
export const base=cars.at(-1);

export const orders={grid:'Sort by',name:'Make A–Z',top:'Top speed',zero:'Acceleration',grip:'Grip',brake:'Braking',best:'Best time'};
export const transmission={FWD:'Front-wheel drive',RWD:'Rear-wheel drive','4WD':'Four-wheel drive'};
export const toCSS=c=>'#'+c.toString(16).padStart(6,'0');
export function ranked(era='all',sort='grid',scores={}){
 const a=cars.filter(c=>era==='all'||c.era===Number(era));
 if(sort==='name')return a.sort((x,y)=>x.full.localeCompare(y.full,'en'));
 if(sort==='best')return a.sort((x,y)=>(scores[x.id]||1e6)-(scores[y.id]||1e6));
 if(sort!=='grid')a.sort((x,y)=>sort==='zero'?x.zero-y.zero:y[sort]-x[sort]);
 return a;
}
