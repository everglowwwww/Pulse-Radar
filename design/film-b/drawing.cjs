// Vector construction of the pavilion from the eaves in watch-v2/art.html.
const {chromium}=require('playwright')
const fs=require('node:fs')
const out='build/film-b/'
fs.mkdirSync(out,{recursive:true})
const curve=new Float32Array(new Uint8Array(fs.readFileSync('build/film-a/layers/curves.bin')).buffer)
const lines=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const cross=(x,y)=>`<path d="M${x-16} ${y}h32m-16 -16v32"/>`
const plan=`
<svg viewBox="0 0 1586 992" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">
 <defs>
  <pattern id="minor" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" stroke="#8e877a" stroke-width=".6" fill="none" opacity=".36"/></pattern>
  <pattern id="major" width="110" height="110" patternUnits="userSpaceOnUse"><path d="M110 0H0V110" stroke="#8e877a" stroke-width="1.1" fill="none" opacity=".44"/></pattern>
  <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(31)"><path d="M0 0V6" stroke="#66635e" stroke-width="1.15"/></pattern>
  <clipPath id="inner"><path d="M-1 450C113 215 595 167 661 271Q692 320 615 368C405 479 187 482 -1 450Z"/></clipPath>
  <clipPath id="treads"><path d="M291 846L574 533L684 478Q662 589 841 671V722Z"/></clipPath>
 </defs>
 <rect width="1586" height="992" fill="#f5f3ed"/>
 <rect width="1586" height="992" fill="url(#minor)"/><rect width="1586" height="992" fill="url(#major)"/>
 <g fill="none" stroke="#88867f" stroke-width="1">
   <path d="M-40 439L1002 11 M-20 787L1011 224 M50 080L957 249 M-80 932L1011 724 M132 1032L981 786 M0 253L1080 406"/>
   <path d="M-130 580L1201 954 M322 -30L395 429L274 1010M266 1000L969 751L989 91M-80 499L1084 316" stroke-dasharray="15 8 3 8"/>
   <path d="M460 1050L917 775C1034 687 961 480 370 338 M-90 976L949 737 M858 728H1126M832 335H1126M901 771H1092M971 672L1130 717 M669 0L797 341"/>
   <path d="M1054 335V728M1047 342l14 -14 M1047 735l14 -14" stroke="#524f48" stroke-width="1.4"/>
   <g stroke="#454441" stroke-width="1.5">${cross(960,772)}${cross(783,226)}${cross(973,690)}</g>
   <path d="M395 430H1214 M395 140V1030" stroke-dasharray="17 7 2 7"/>
 </g>
 <g font-family="Menlo" font-size="17" fill="#54524e" text-anchor="middle">
   <text transform="translate(1040,529) rotate(-90)">12 600</text>
   <text transform="translate(642,835) rotate(-17)">18 000</text>
 </g>
 <g stroke="#3d3b38" stroke-linejoin="round" stroke-width="1.4" fill="#f6f5f0">
   <path d="M0 133V21L77 41L475 197Z" fill="#e6e5de"/><path d="M0 144V21L77 41V125Z" fill="url(#hatch)"/>
   <path d="M0 135 L475 197C697 209 803 214 808 286 C808 350 676 387 435 480 C268 549 201 627 -10 670Z"/>
   <g clip-path="url(#inner)">
    <rect x="-2" y="140" width="790" height="380" fill="#dfded8"/>
    <path d="M-10 485Q326 258 657 386L650 500H-10Z"/>
    ${lines(32,i=>{const u=i/31;const x=22+652*u;const top=234+269*(u-.71)**2;const bot=342+215*(u-.58)**2;return `<path d="M${x} ${top-43}V${bot}l4 1V${top-41}Z" fill="#f2f1ea" stroke-width=".9"/>`})}
    <path d="M-32 473Q43 284 350 234C508 208 667 229 686 306L724 206L-34 123Z" fill="#f6f5f0"/>
    <ellipse cx="395" cy="429" rx="76" ry="44" stroke-width=".8" fill="none"/>${cross(395,429)}
   </g>
   <path d="M-1 450C113 215 595 167 661 271Q692 320 615 368C405 479 187 482 -1 450Z" fill="none"/>
   <path d="M-10 340C176 330 406 145 649 244C750 296 686 364 508 420" fill="none" stroke-width="1.05"/>
   <path d="M840 721L848 720V665Q656 578 726 436L709 431Q624 586 840 671Z" fill="#eceae3"/>
   <g clip-path="url(#treads)">
    <rect x="235" y="418" width="652" height="435" fill="#fbfaf6"/>
    ${lines(19,i=>{const y=721-12*i;return `<path d="M195 ${y+123}L860 ${y-5}v4L195 ${y+127}Z" fill="#dddcd5" stroke-width="1"/>`})}
   </g>
   <path d="M-10 670C201 627 268 549 435 480C554 423 674 398 743 361 Q791 334 808 286L720 427L334 829L-12 1015Z" fill="#e0dfd9"/>
   <path d="M-10 670C201 627 268 549 435 480C554 423 674 398 743 361Q791 334 808 286L720 427L334 829L-12 1015Z" fill="url(#hatch)"/>
   ${lines(46,i=>{
    const u=i/45, x=14+785*(1.34*u-.34*u*u)
    const top=curve[Math.round(x*1920/1586)*4]*1586/1920+2
    const low=x<342?1002-x*.51:Math.max(top+31,827-(x-342)*1.035)
    const dx=x<372?0:-Math.min(55,(x-372)*.17)
    return `<path d="M${x} ${top+5}L${x+dx} ${low} l${6-u*3} -2 L${x+6-u*3} ${top+4}Z" stroke-width="1.2"/>`})}

   <path d="M-10 670C201 627 268 549 435 480C554 423 674 398 743 361C784 340 808 318 808 286L807 302Q798 337 743 368C674 405 554 430 435 487C268 556 201 634 -10 677Z" fill="#f2f1eb"/>
 </g>
 <g fill="none" stroke="#595750" stroke-width=".93">
  <path d="M-12 692 L924 287M101 761L1001 241M-10 415L1012 892" stroke-dasharray="13 6 2 6"/>
  <path d="M465 1043L915 760 Q1100 598 617 406 M0 685L984 454 M735 121V775 M400 205H908 M783 104V490"/>
  ${cross(783,226)}${cross(657,407)}
 </g>
</svg>`
const icons={
 arrow:'M8 6l34 20-15 3-7 14Z',
 pen:'M6 6l29 9 5 15-11 11-15-6Z M7 7l14 14 M29 41l11-11 4 4-11 11Z M26 23a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 pencil:'M6 42l4-12L34 6l8 8-24 24-12 4Z M29 11l8 8M10 30l8 8',
 square:'M8 8h32v32H8Z', text:'M7 13V8h34v5 M24 9v31M18 40h12',
 zoom:'M35 21a14 14 0 1 0-28 0 14 14 0 1 0 28 0M31 31l12 12',
 eye:'M3 24Q24 -3 45 24Q24 51 3 24ZM31 24a7 7 0 1 0-14 0 7 7 0 1 0 14 0',
 undo:'M16 9L5 20l11 10 M7 20h22q13 0 11 17',
 curve:'M7 38C15 37 23 10 39 10M4 34h7v7H4ZM35 6h7v7h-7Z',
 stack:'M4 18l20-11 20 11-20 11Z M4 26l20 11 20-11 M4 34l20 11 20-11',
 plus:'M10 24h28M24 10v28',
 file:'M12 4h16l10 10v30H12Z M28 4v11h10 M17 23h15M17 31h10',
 fit:'M6 17V6h11 M31 6h11v11 M6 31v11h11M31 42h11V31'
}
const icon=(name,n=40)=>`<svg width="${n}" height="${n}" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3"><path d="${icons[name]}"/></svg>`
function chrome(selected){
return `<style>
*{box-sizing:border-box}
body{margin:0;color:#242420;font:34px 'Helvetica Neue','PingFang SC',sans-serif}
header,.left,.right,article,aside>div,aside>header,aside>p,.tools,.tools div{display:flex;align-items:center}
header{height:100px;justify-content:space-between;background:#242426;color:#f5f4f1;padding:0 47px;position:relative}
.left,.right{gap:30px;font-size:30px}
article{position:absolute;left:50%;transform:translateX(-50%);gap:20px;font-size:36px;font-weight:500}
article i{font-style:normal;color:#868686}header small{font:30px Menlo;color:#efefef}
.dots{display:flex;gap:14px;margin-right:30px}
.dots i{width:21px;height:21px;border-radius:50%;background:#fc625a}
.dots i:nth-child(2){background:#ffbe35}.dots i:nth-child(3){background:#31c94b}
aside,.tools{box-shadow:0 6px 15px #16130d14,0 12px 42px #16130d17;border:1px solid #0002;position:absolute}
aside{top:186px;right:57px;width:426px;border-radius:28px;background:#fffefbfa;padding:0 13px 16px}
aside p,aside div{height:81px;padding:0 22px;gap:20px;margin:0;font-size:31px;letter-spacing:1px}
aside p{font-weight:580;font-size:32px;height:93px;border-bottom:1px solid #0002;margin-bottom:14px}
aside div svg:last-child,aside p svg:last-child{margin-left:auto;color:#888783}
aside div:nth-child(2){color:#af4100;background:#ffecda;border-radius:12px;font-weight:570}
.tools{left:60px;top:259px;padding:11px;flex-direction:column;gap:7px;background:#222225;border-radius:27px;color:#faf9f4}
.tools div{width:82px;height:82px;justify-content:center;border-radius:18px}
.tools div:nth-child(${selected?2:1}){background:#ff741d;color:#171716}
.tools b{height:44px;width:44px;background:#ff701c;border-radius:50%;border:3px solid white}
</style>
<header><div class="left"><span class="dots"><i></i><i></i><i></i></span>${icon('undo')}<span style="transform:scaleX(-1);opacity:.5;display:flex">${icon('undo')}</span></div>
<article>${icon('file',38)}滨水美术馆<i>/</i>屋顶详图</article>
<div class="right"><small>125%</small>${icon('fit',36)}</div></header>
<div class="tools">${['arrow','pen','pencil','square','text','zoom'].map(n=>'<div>'+icon(n,47)+'</div>').join('')}<div><b></b></div></div>
<aside><p>${icon('stack',37)}图层${icon('plus',38)}</p>${['檐口曲线','立面格栅','建筑轮廓','参考线'].map((text,i)=>'<div>'+icon(['curve','stack','square','pencil'][i],37)+text+icon('eye',33)+'</div>').join('')}</aside>`
}
async function exportArt(){
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:1920,height:1200},deviceScaleFactor:1.5})
 for(const [name,html] of [['drawing',plan],['arrow',chrome(false)],['pen',chrome(true)]]){
  await p.setContent('<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden}</style>'+html)
  await p.evaluate(()=>document.fonts.ready)
  await p.screenshot({omitBackground:true,path:out+name+'.png'})
 }
 }finally{await b.close()}
}
exportArt().catch(e=>{console.error(e);process.exitCode=1})
