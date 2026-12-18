#include <metal_stdlib>
using namespace metal;
typedef float2 V;
typedef float3 C;
#ifdef PR_STUDIO
typedef array<texture2d<float>,16> Atlas;
#else
typedef array<texture2d<float>,13> Atlas;
#endif
typedef const device float4* Paths;
constant V size=V(1920,1200), mid=V(960,600);
constant C amber=C(1,.384,.042), ice=C(1,.979,.95);
constant float pi=3.14159265;
constexpr sampler smp(coord::normalized,address::clamp_to_edge,filter::linear,mip_filter::linear);
float sq(float x){return x*x;}
float g(float x){return exp(-x*x);}
float s(float a,float b,float v){return smoothstep(a,b,v);}
float ease(float a,float b,float v){float f=saturate((v-a)/(b-a));return f*f*f*(f*(6.*f-15.)+10.);}
float slowOut(float t){return 1.-powr(1.-saturate(t),3.);}
float rnd(V p){C q=fract(p.xyx*C(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
V turn(V p,float a){float c=cos(a),z=sin(a);return V(c*p.x-z*p.y,z*p.x+c*p.y);}
C layer(C c,Atlas atlas,int id,V p,float f=1.){
 if(f<.0001||any(p<0.)||any(p>=size))return c;
 float4 ink=atlas[id].sample(smp,p/size,level(.38));
 return mix(c,ink.rgb,ink.a*saturate(f));
}
float h(Paths lut,float x,int k){
 float px=clamp(x,0.f,1918.99f);
 int i=int(px);return mix(lut[i][k],lut[i+1][k],fract(px));
}
float sdline(V p,V a,V b){V ab=b-a;return length(p-a-ab*saturate(dot(p-a,ab)/dot(ab,ab)));}
float box(V p,V b,float r){V v=abs(p)-b+r;return length(max(v,0.))+min(max(v.x,v.y),0.f)-r;}
float tri(V p,V a,V b,V c){
 V u=b-a,v=c-b,w=a-c;
 float side=sign(u.x*w.y-u.y*w.x);
 V k=p-a,m=p-b,n=p-c;
 float x=min(min(side*(k.x*u.y-k.y*u.x),side*(m.x*v.y-m.y*v.x)),side*(n.x*w.y-n.y*w.x));
 return -sign(x)*min(min(sdline(p,a,b),sdline(p,b,c)),sdline(p,c,a));
}
C mouse(C bg,V p,float opacity,bool white){
 if(opacity<=0.||length(p)>95.)return bg;
 float d=min(tri(p,V(0),V(10,46),V(42,29)),sdline(p,V(19,27),V(36,52))-5.);
 C c=bg*(1.-.17*g(length(p-V(20,33))/26.));
 c=mix(c,white?C(.05):C(1.),1.-s(2.,3.,d));
 c=mix(c,white?ice:C(.094),1.-s(-.5,.55,d));
 return mix(bg,c,opacity);
}
C light(float d,float v){return (amber*(.31*g(d/68.)+.68*g(d/22.))+C(1,.78,.37)*g(d/9.5))*v;}
float halo(float d,float radius,float t){return g((d-radius)/1.6)*saturate(1.-t);}

// Camera over the machined housing. Range rings and the rotating phosphor sweep
// are projected underneath a separate moving specular pass and a raised boss.
C radar(Atlas a,V p,float t,V lens){
 float tt=t>12.?t-16.:t;
 float entry=1.-slowOut((tt+1.05)/.85),push=ease(1.39,2.22,tt);
 float z=1.+1.85*entry+3.6*push+.021*(1.-cos(tt*2.55));
 V hub(1700,609);
 float theta=3.706+.251*(tt-1.34)+.29*s(-1.4,-.19,tt)-.29;
 V center=hub+V(cos(3.706),sin(3.706))*429.;
 V focus=mix(mid,center,s(1.395,1.90,tt));
 focus=mix(focus,V(1210,570),s(.02,1.,entry));
 float rollAngle=-.08*push+.17*entry;
 V bound=V(abs(cos(rollAngle))*960.+abs(sin(rollAngle))*600.,abs(cos(rollAngle))*600.+abs(sin(rollAngle))*960.)/z;
 focus=clamp(focus,bound,size-bound);
 V q=focus+turn((p-mid)/z,rollAngle);
 q+=lens*max(entry,push)*length((p-mid)/1000.)*2.;
 V l=q-hub;
 float r=length(l),an=atan2(l.y,l.x);
 C c=a[0].sample(smp,q/size,level(max(0.f,log2(1.5/z)))).rgb;
 // A rotating signal plane, below the silver bevel.
 V ray=turn(l,-theta);
 float d=abs(ray.y),along=ray.x;
 float burst=g((tt-1.40)/.27)+.17*g(tt/.34);
 if(r<581.){
   float rr=r/571.;
   C face=C(.044,.041,.043)+.029*rr*rr;
   float angle=atan2(ray.y,ray.x);
   float grid=abs(fract((r+5.)/106.+.5)-.5)*106.;
   float radial=abs(sin(6.*an))*r/6.;
   face+=C(.096,.093,.087)*max(g(grid/.8),.62*g(radial/.76));
   float band=s(-.83,-.004,angle)*(1.-s(.0,.005,angle));
   face+=amber*(.33*band*rr+.19*g(d/29.)*s(0.,400.,along));
   face+=C(1.,.43,.09)*(g(d/1.5)*1.34+.35*g(d/6.3))*s(0.,95.,along);
   float lamp=length(q-center);
   face+=light(lamp,.54+burst)+C(1.,.69,.34)*(1.3*g(lamp/10.)+.13*halo(lamp,22.+93.*s(1.24,1.83,tt),1.-burst));
   face+=amber*.36*g((r-558.)/8.)*g((angle+.18)/.32);
   float bar=g((an+1.68+.17*sin(tt*1.9))/.23);
   face+=ice*(.39*g((r-501.)/35.)*bar+.17*g((r-508.)/29.)*g((an+2.15)/.12));
   face+=C(.055,.052,.051)*g((l.y-.4*l.x+380.+tt*88.)/116.);
   face*=1.-.42*s(531.,571.,r);
   c=mix(c,face,(1.-s(551.,581.,r))*s(39.,47.,r));
 }
 float roll=sin(an+tt*.9+.2);
 c+=C(.92,.96,1.)*g((roll-.43)/.18)*s(581.,788.,r)*(1.-s(862.,910.,r))*(.09+.34*c);
 c+=amber*.2*g((r-583.)/23.)*g((an+2*pi-theta)/.2);
 c=layer(c,a,1,p-V(-78.*push,-28.*entry),s(-.73,-.29,tt)*(1.-s(1.34,1.615,tt)));
 return c;
}
// Footage from the simulated watchlist dialog is sampled on its own focal plane.
C controls(Atlas a,V p,float t,V lens){
 float pull=slowOut((t-1.92)/.58),move=ease(2.4,3.46,t),exit=ease(3.68,4.14,t);
 float scale=2.76+.53*(1.-pull)+.26*(1.-move)+1.37*exit;
 V center=V(251.+51.*exit,210.+116.*move+97.*exit);
 V q=center+(p-mid)/scale;
 float depth=abs(q.y-mix(225.f,429.f,move))*(.010*(1.-pull)+.002+.009*exit);
 q+=lens*depth;
 V uv=q/V(502,554.55);
 float f=1.-s(0.,24.,box(q-V(251,277.27),V(225,251.27),21.));

 int id=t<2.48?7:(t<2.68?8:9);
 C c=a[id].sample(smp,uv,level(.12)).rgb;
 c=mix(C(.038,.038,.044)+.022*g((p.x-480.)/490.),c,f);
 float press=g((t-3.625)/.062);
 c*=1.-.25*press*(1.-s(0.,1.,box(q-V(353,479),V(96,22.4),12.)));
 c+=amber*.36*g((t-2.72)/.104)*g(box(q-V(244,347.4),V(177,23.6),13.)/2.2);
 V at=mix(V(156,347),V(393,482),ease(2.77,3.53,t));
 at.y-=25.*g((t-3.15)/.15);
 float since=s(3.6,3.93,t);
 c+=amber*.45*halo(length(q-at),since*48.,since)*s(3.59,3.63,t);
#ifdef PR_STUDIO
 c=mouse(c,(q-at)*(2.3+.33*press),s(2.78,2.99,t)*(1.-s(3.654,3.711,t)),true);
#else
 c=mouse(c,(q-at)*(2.3+.33*press),s(2.78,2.99,t),true);
#endif
 if(p.x>1480.&&p.y>1060.) c=layer(c,a,2,p,s(2.08,2.35,t)*(1.-s(3.63,3.89,t)));

 return c;
}
// Shared camera lock at the cut. Both the heading and the location of the
// illuminated pen tip are constrained, even when the two plate scales differ.
V lockPoint(float t){return V(833.,584.)+V(242.,-69.)*(t-6.32);}
V track(V p,V anchor,float rot,float z,float t){return anchor+turn(p-lockPoint(t),rot)/z;}
C cad(C c,V p,float scale,float f){
 V q=p*scale;
 float a=max(g(q.x/1.2),g(q.y/1.2))*(1.-s(56.,62.,max(abs(q.x),abs(q.y))));
 c=mix(c,C(.115),a*f*.88);
 float b=box(q,V(6.),0.);
 c=mix(c,ice,(1.-s(0.,1.,b))*f);
 c=mix(c,amber,g(b/1.8)*f);
 return mouse(c,(q-9.)*.91,f,false);
}
#ifdef PR_STUDIO
C paper(Atlas a,Paths lut,V p,float t,V lens);
C switchApp(Atlas a,Paths lut,V p,float t,V lens);
#else
C paper(Atlas a,Paths lut,V p,float t,V lens){
 bool back=t>9.;
 float magnify=ease(5.32,6.40,t);
 float start=1.-ease(3.92,5.39,t);
 float resume=ease(13.15,14.74,t);
 float x=back?899.+79.*min(1.f,resume*3.):min(899.f,430.+137.3*(t-4.));
 float y=h(lut,x,0);
 float topX=978.-428.*max(0.f,(resume-1./3.)*1.5);
 if(resume>.33333){x=topX;y=h(lut,x,1);}
 V tip(x,y);
 V q;
 float z;
 if(!back){
   float wide=1.11+.06*s(4.68,5.7,t);
   V widePos=mid+(p-mid)/wide;
   V nearPos=V(430.,h(lut,430.,0))+(p-V(1366,985))/3.36;
   V move=mix(widePos,nearPos,start);
   float ang=atan((h(lut,x+7.,0)-h(lut,x-7.,0))/14.);
   q=mix(move,track(p,tip,ang,3.05,t),magnify);
   z=1./mix(mix(1./wide,1./3.36,start),1./3.05,magnify);
 }else{
   float follow=s(9.64,12.91,t);
   z=1.+.085*follow-.085*ease(13.18,14.66,t);
   q=V(1670,519)+(p-V(1670,519))/z;
 }
 V local=q-tip;
 float blur=(.36*start+.72*magnify+.65*resume)*length(p-mid)/690.;
 q+=lens*blur;
 C c=a[11].sample(smp,q/size,level(0.)).rgb;
 // Raking light over the paper; the orange CAD spline is drawn in object coordinates.
 c*=1.-.078*g((q.x-q.y*.53-600.*(t-5.))/347.)*(1.-s(5.6,6.25,t));
 float first=resume>.33333?978.:x;
 float bottom=abs(q.y-h(lut,q.x,0));
 float d=(1.-s(1.2,1.96,bottom))*(1.-s(first,first+1.,q.x));
 if(resume>.33333)d=max(d,(1.-s(1.1,1.96,abs(q.y-h(lut,q.x,1))))*s(x-.5,x+.5,q.x)*(1.-s(977.,979.,q.x)));
 c=mix(c,C(1,.385,.038),d);
 float fire=back?s(14.28,14.62,t):s(5.5,6.3,t);
 c+=light(length(local)*z,fire*.84);
 c=cad(c,local,z/(1.+.43*start),1.-s(.02,.72,fire));
 if(back)c=layer(c,a,6,p,s(9.68,10.03,t)*(1.-s(12.95,13.29,t)));
 return c;
}
#endif
float chartX(float t){
 // Cubic travel with equal entry velocity on the two different edges.
 if(t<6.32)return 736.+155.*(t-6.32);
 if(t<7.32){float f=t-6.32;return 736.+155.*f+325.*f*f-155.*f*f*f;}
 return 1061.+707.*(1.-sq(1.-saturate((t-7.32)/1.20))*(1.+1.190*saturate((t-7.32)/1.20)));
}
C chartStroke(C c,Paths lut,V q,float head,float z,float strength,float small){
 float h0=h(lut,q.x,3),dx=h(lut,q.x+1.,3)-h(lut,q.x-1.,3);
 float slope=rsqrt(1.+.25*dx*dx);
 float d=(q.y-h0)*slope;
 float visible=(1.-s(head,head+1.,q.x))*strength;
 float narrow=1.-small;
 C glow=amber*(g(d/27.)*.23+g(d/7.)*.54);
 float w=mix(2.45,7.,small);
 float tone=visible*(1.-s(w-.68/z,w+.68/z,abs(d)));
 c+=visible*narrow*glow;
 c=mix(c,mix(C(1.,.682,.29),C(.94,.395,.058),small),tone);
 return c;
}
C chart(Atlas a,Paths lut,V p,float t,V lens){
 float release=ease(6.43,7.89,t);
 float head=chartX(t);
 float headY=head<1061.?h(lut,head,2):h(lut,head,3);
 V tip(head,headY);
 float ang=atan((h(lut,head+7.,2)-h(lut,head-7.,2))/14.);
 V q=mix(track(p,tip,ang,3.05,t),mid+(p-mid)/(1.+.033*(1.-s(7.85,9.38,t))),release);
 float z=1./mix(1./3.05,1.f,release);
 q+=lens*(1.-release)*length(p-lockPoint(t))/930.;
 C c=a[12].sample(smp,q/size,level(0.)).rgb;
 c+=C(.102,.06,.025)*g((q.x+q.y*.38-1160.-530.*(t-6.56))/120.)*s(753.,848.,q.y)*(1.-s(950.,1080.,q.x));
 float d=q.y-h(lut,q.x,2);
 float strength=(1.-s(1015.,1061.,q.x))*(1.-s(head,head+1.,q.x))*(1.-s(6.81,7.57,t));
 c+=strength*(.14*g(d/8.)+.92*g(d/1.6))*C(1.,.53,.09);
 if(q.x>1061.&&q.x<head&&q.y>=h(lut,q.x,3)){
  c+=amber*(1.-s(9.38,9.54,t))*(.23-.17*s(240.,805.,q.y))*(1.-s(778.,950.,q.y));
 }
 float enter=s(7.12,7.58,t);
 float shown=q.x<670.?s(7.4,7.86,t):s(6.99,7.56,t);
 c=layer(c,a,2,q+V(0,27.*(shown-1.)),shown);
 float done=s(8.12,8.54,t);
 c=layer(c,a,3,q+V(0,45.*(done-1.)),done);
 c=layer(c,a,4,q,done);
 c=chartStroke(c,lut,q,head,z,s(781.,1035.,q.x)*enter*(1.-s(9.38,9.42,t)),0.);
 float range=length(q-tip);
 float flash=g((t-7.96)/.105)+.57*g((t-8.54)/.19);
 c+=light(range*powr(z,.62f),(.88+.35*flash)*(1.-s(9.38,9.455,t)));
 c=mix(c,C(1.,.958,.78),1.-s(7.,9.,range*z/(1.+.42*done)));
 c+=amber*(.48*halo(range,43.,0.)*done+.61*halo(range,23.+127.*s(8.52,9.4,t),s(8.52,9.4,t))*s(8.47,8.56,t));
 c+=amber*g((q.x-head)/1.05)*s(210.,260.,q.y)*(.16*done)*(1.-s(936.,950.,q.y));
 return c;
}
// Reframe the volume ratio trace as the miniature sparkline, keeping the same data points.
C notification(C c,Atlas a,Paths lut,V p,float t){
 float enter=slowOut((t-9.61)/.51),leave=ease(12.93,13.41,t);
 float hold=s(9.74,12.89,t);
 V about(1417.,560.);
 float z=.946+.054*enter+.052*hold-.09*leave;
 V q=(p-about-V(60.*(1.-enter)+68.*leave,33.*(1.-enter)-24.*leave))/z+about;
 float alpha=s(9.71,9.97,t)*(1.-s(12.96,13.36,t));
 c=layer(c,a,5,q,alpha);
 float glass=(1.-s(-2.,2.,box(q-V(1417,562),V(412,175),42.)))*alpha;
 c+=glass*.036*g((q.x+q.y*.29-1150.-910.*(t-9.74))/152.);
 float mini=ease(9.405,9.88,t);
 if(t>9.38&&t<13.41){
   V miniTip=about+(V(1759.45,520.1)-about)*z+V(60.*(1.-enter)+68.*leave,33.*(1.-enter)-24.*leave);
   V pos=mix(V(1768.,240.),miniTip,mini);
   V scale=mix(V(1.),V(181./800.,83./730.)*z,mini);
   V v=V(1768.,240.)+(p-pos)/scale;
   if(v.x>1040.&&v.x<1840.){
     float k=s(9.38,9.42,t)*(1.-leave);
     c=chartStroke(c,lut,v,1768.,scale.y,s(1040.,1060.,v.x)*k,mini);
     if(abs(v.y-558.)*scale.y<.6&&fract(v.x/48.)<.53)c=mix(c,C(.59,.54,.46),.67*k*mini);
   }
   float radius=length(p-pos);
   c+=light(radius,(1.-mini)*s(9.38,9.53,t));
   c=mix(c,mix(ice,C(1.,.41,.045),mini),(1.-s(11.-6.*mini,12.-6.*mini,radius))*(1.-leave));
 }
 return c;
}
C shoot(Atlas a,Paths lut,V p,float t,V lens){
#ifdef PR_STUDIO
 if(t>=16.95)return radar(a,p,t-2.,lens);
 if(t<1.89)return radar(a,p,t,lens);
#else
 if(t<1.89||t>=14.95)return radar(a,p,t,lens);
#endif
 if(t<2.15){
   float f=pi*(t-1.89)/.26;
   float y=ease(1.89,2.15,t);
   float w=1.-s(y*2160.-530.,y*2160.+40.,abs(p.x-960.)+.19*abs(p.y-600.));
   return mix(radar(a,p,t,lens),controls(a,p,t,lens),w)+C(.18,.08,.025)*g((y*2500.-105.-length(p-V(960.,600.)))/110.)*sin(f);
 }
#ifdef PR_STUDIO
 if(t<3.71)return controls(a,p,t,lens);
 if(t<4.31)return switchApp(a,lut,p,t,lens);
 t-=2.;
#else
 if(t<3.91667)return controls(a,p,t,lens);
#endif
 if(t<6.12)return paper(a,lut,p,t,lens);
 if(t<6.55){
   // Move from paper to brushed graphite with a travelling light, constrained to the roof tangent.
   V delta=p-lockPoint(t);
   float x=(6.32-t)*6800.+delta.x+.27*delta.y;
   float k=1.-s(-194.,194.,x);
   C c=mix(paper(a,lut,p,t,lens),chart(a,lut,p,t,lens),k);
   return c+amber*g(x/168.)*(.06+.54*g(delta.y/44.));
 }
 if(t<9.38)return chart(a,lut,p,t,lens);
 if(t<14.32){
   C c=paper(a,lut,p,t,lens);
   if(t<9.89){
     float y=ease(9.38,9.79,t);
     V d=p-V(1768,240);
     float wipe=s(-210.,210.,y*2450.-245.-length(d));
     c=mix(chart(a,lut,p,t,lens),c,wipe);
   }
   if(t<13.42)c=notification(c,a,lut,p,t);
   return c;
 }
 // Bring the outer knurled edge through the plane of focus. The edge itself
 // is the matte so the macro move continues onto the glass without an iris.
 float f=ease(14.32,14.97,t);
 V u=p-V(2300.*(1.-f),0);
 V d=turn((u-mid)/2.88,.17)+V(1210.,570.)-V(1700.,609.);
 float dist=length(d)-891.;
 V defocus=lens*sq(1.-f)*16.;
 C front=radar(a,u+defocus,t,lens);
 float matte=1.-s(-5.,28.,dist+defocus.x*.32);
 C rear=paper(a,lut,p,t,lens)*(1.-.5*g(dist/169.)*f);
 return mix(rear,front,max(matte,s(.89,1.,f)));
}
kernel void camera(Atlas a [[texture(0)]],constant uint4 &info [[buffer(0)]],device uchar4 *out [[buffer(1)]],Paths lut [[buffer(2)]],uint2 id [[thread_position_in_grid]]){
 float t=(info.z+.5)/60.;
 float seed=rnd(V(id)+.5);
 float pixels=1920./float(info.x);
 int n=int(info.w);
 C accum=0.;
 for(int j=0;j<n;j++){
   float f=(float(j)+.5)/float(n);
   float angle=2.399963*j+6.283185*seed;
   V lens=V(cos(angle),sin(angle))*sqrt(f);
   V shift=fract(V(j)*V(.75487767,.56984029)+V(seed,seed*.43))-.5;
   V p=(V(id)+.5+shift)*pixels;
   C c=saturate(shoot(a,lut,p,t+(f-.5)*.54/60.,lens));
   accum+=c*c;
 }
 C c=sqrt(accum/float(n));
 V uv=(V(id)+.5)/V(info.xy)-.5;
 c*=1.-.12*dot(uv,uv);
 c+=(rnd(V(id)+float(info.z)*.231)-.5)*(.006+.009*c.g);
 out[id.y*info.x+id.x]=uchar4(uchar3(saturate(c)*255.+.5),255);
}
