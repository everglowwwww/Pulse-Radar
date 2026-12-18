// The v2 work shot. Local time at the match cut remains identical to v1.
// u is wall time in the 18s version; t is the locked clock of the radar cut.
C nib(C c,V delta,float tilt,float fade) {
 if(fade<.001||length(delta)>109.)return c;
 V p=turn(delta,2.33+tilt);
 float body=min(tri(p,V(0),V(-21,35),V(21,35)),box(p-V(0,39),V(21,6),1.3));
 float collar=box(p-V(0,52),V(23,5),1.75);
 float grip=box(p-V(0,66),V(15,10),2.);
 float d=min(min(body,collar),grip);
 C ink=mix(C(.071),C(.92),1.-s(.1,1.,min(length(p-V(0,24))-5.,sdline(p,V(0,2),V(0,21))-1.3)));
 ink=mix(ink,amber,1.-s(.1,1.,collar));
 c*=1.-.21*fade*g(length(delta-V(30,-20))/33.);
 c=mix(c,C(.995),fade*(1.-s(1.9,3.,d)));
 return mix(c,ink,fade*(1.-s(-.25,.75,d)));
}
C pin(C c,V delta,float radius,float opacity,bool square) {
 float d=(square?max(abs(delta.x),abs(delta.y)):length(delta))-radius;
 c=mix(c,C(1.,.99,.94),opacity*(1.-s(1.,2.,d)));
 return mix(c,C(1.,.34,.024),opacity*(1.-s(1.65,2.8,abs(d))));
}
C snap(C c,V delta,float age) {
 float k=saturate(age/.34);
 return c+amber*(age>0.)*.64*halo(length(delta),11.+63.*slowOut(k),k);
}
V curvePoint(Paths lut,float x){return V(x,h(lut,x,0));}
C paper(Atlas a,Paths lut,V p,float t,V lens) {
 float u=t+2.;
 bool back=t>9.;
 V start=curvePoint(lut,275.),knot=curvePoint(lut,540.);
 float extend=s(5.18,5.93,u),drag=ease(5.97,6.46,u);
 float take=s(6.49,7.13,u);
 float x=mix(start.x,knot.x,extend);
 x=mix(x,430.+137.3*(t-4.),take);
 float resume=ease(13.15,14.74,t);
 if(back)x=899.+79.*min(1.f,resume*3.);
 V tip=curvePoint(lut,x);
 if(resume>.33333){
   x=978.-428.*max(0.f,(resume-1./3.)*1.5);
   tip=V(x,h(lut,x,1));
 }
 // Track the paper and its glancing contour as one plane. At the tracked cut
 // its position, tangent and direction of travel match the dark metal edge.
 float push=ease(5.30,6.97,u),magnify=ease(5.28,6.4,t);
 float wide=1.+.18*push;
 V q;
 float z;
 if(!back) {
   float ang=atan((h(lut,x+7.,0)-h(lut,x-7.,0))/14.);
   V pivot=V(245,661);
   q=mix(pivot+(p-pivot)/wide,track(p,tip,ang,3.05,t),magnify);
   z=1./mix(1./wide,1./3.05,magnify);
 }else{
   z=1.+.085*s(9.64,12.91,t)-.085*ease(13.18,14.66,t);
   q=V(1670,519)+(p-V(1670,519))/z;
 }
 V local=q-tip;
 q+=lens*((.72*magnify+.65*resume)*length(p-mid)/690.);
 float project=back?1.:s(-320.,320.,(u-6.22)*2620.-p.x-.12*p.y);
 C c=a[11].sample(smp,q/size,level(0.)).rgb;
 c*=1.-.078*g((q.x-q.y*.53-600.*(t-5.))/347.)*(1.-s(5.6,6.25,t));
 if(project<.9999){
    C draft=a[13].sample(smp,q/size,level(.38)).rgb;
    c=mix(draft,c,project);
 }
 float ui=back?1.-s(13.92,14.55,t):1.-s(6.66,7.52,u);
 float easeOut=1.-ui;
 // The bold rubber band goes from a straight chord to the selected spline
 // as the user pulls the tangent handle. The next anchor starts on release.
 float speed=back?1.:s(5.12,5.21,u);
 float first=resume>.33333?978.:x;
 float stroke=h(lut,q.x,0);
 if(q.x>start.x&&q.x<knot.x&&!back) {
   float lin=mix(start.y,knot.y,(q.x-start.x)/(knot.x-start.x));
   float handle=sin(pi*(q.x-start.x)/(knot.x-start.x));
   stroke=mix(lin,stroke,drag)+handle*37.*sin(drag*pi);
 }
 float cut=back?1.:mix(s(start.x-2.,start.x,q.x),1.,s(6.18,6.75,u));
 float thick=back?1.58:mix(4.0,1.55,s(6.25,7.73,u));
 float near=abs(q.y-stroke);
 float d=(1.-s(thick-.65,thick+.5,near))*(1.-s(first,first+1.,q.x))*speed*cut;
 if(resume>.33333)d=max(d,(1.-s(1.1,1.96,abs(q.y-h(lut,q.x,1))))*s(x-.5,x+.5,q.x)*(1.-s(977.,979.,q.x)));
 c=mix(c,C(1,.353,.026),d);
 float fire=back?s(14.28,14.62,t):s(5.5,6.3,t);
 c+=light(length(local)*z,fire*.84);
 if(ui>0.){
    V screen=p;
    if(p.y<128.) {
      screen.y+=easeOut*106.;
      if(screen.y>119.)screen=V(-1.);
    }
    else if(p.x<400.)screen.x+=easeOut*210.;
    else if(back||p.x<1270.)screen=V(-1.);
    else screen.x-=easeOut*475.;
    c=layer(c,a,u<4.65?14:15,screen,ui);
 }
 if(!back){
   V a0=V(112.,400.);
   V mx=mix(V(1240.,797.),a0,ease(3.90,4.63,u));
   mx.y-=158.*g((u-4.28)/.143);
   mx=mix(mx,start,ease(4.73,5.15,u));
   mx.y-=62.*g((u-4.94)/.092);
   V cursor=mix(mx,tip,s(5.12,5.19,u));
   if(u>5.18&&u<5.97)cursor=mix(start,knot,extend);
   float nodes=1.-s(6.77,7.41,u);
   c=pin(c,(q-start)*z,11.,speed*nodes,true);
   c=pin(c,(q-knot)*z,10.,s(5.855,5.941,u)*nodes,true);
   V arm=V(186.,-76.)*drag;
   if(drag>.0001){
     V dp=q-knot;
     c=mix(c,C(.91,.30,.02),nodes*(1.-s(1.,2.,sdline(dp,-arm,arm))));
     c=pin(c,(dp-arm)*z,7.2,nodes,false);
     c=pin(c,(dp+arm)*z,7.2,nodes,false);
     c=pin(c,dp*z,10.,nodes,true);
     cursor=mix(knot+arm,tip,s(6.46,6.91,u));
   }
   c=snap(c,p-a0,u-4.65);
   c=snap(c,q-start,u-5.155);
   c=snap(c,q-knot,u-5.94);
   float pen=s(4.68,4.78,u)*(1.-s(7.32,7.69,u));
   V offset=(q-cursor)*z;
   c=mouse(c,offset*.84, (1.-s(4.68,4.78,u))*s(4.04,4.16,u),false);
   c=nib(c,offset*.86,-.17+.32*drag,pen);
   c=pin(c,local*z,6.5,s(6.71,7.03,u)*(1.-s(.02,.72,fire)),true);
 }else{
   float pinAlpha=1.-s(13.30,13.96,t);
   c=pin(c,(q-knot)*z,7.,pinAlpha,true);
   c=pin(c,(q-start)*z,7.,pinAlpha,true);
   c=pin(c,local*z,8.,1.-s(.02,.72,fire),true);
   c=nib(c,local*z-V(5,-5),-.06-.38*resume,1.-s(.02,.72,fire));
   c=layer(c,a,6,p,s(9.68,10.03,t)*(1.-s(12.95,13.29,t)));
 }
 return c;
}
C switchApp(Atlas a,Paths lut,V p,float u,V lens) {
 // Take the dialog and desktop out together, revealing the work already underneath.
 float f=ease(3.71,4.28,u);
 float sc=1.-.74*f;
 V center=mid+V(1470.*f,142.*f);
 V xy=(p-center)/sc;
 float edge=box(xy,mid,43.*f);
 float matte=1.-s(-1.,1.,edge);
 C c=paper(a,lut,p,u-2.,lens);
 c*=1.-.37*g(max(edge,0.)*sc/70.);
 if(matte>0.)c=mix(c,controls(a,xy+mid,3.71,lens),matte);
 return c;
}
