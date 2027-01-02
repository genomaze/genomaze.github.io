function art(){if(!document.querySelector("canvas"))return;const c=document.querySelector('canvas'),g=c.getContext('2d');
function draw(){
let w=c.clientWidth,h=c.clientHeight;c.width=w*2;c.height=h*2;g.scale(2,2);
let seed=20,r=()=>((seed=seed*16807%2147483647)/2147483647);
function dot(x,y,s,col,a){g.fillStyle=col;g.globalAlpha=Math.min(1,a);g.beginPath();g.arc(x,y,s,0,7);g.fill()}
g.translate(w*.54,h*.5);g.rotate(w/h>1.49?-.34:-.69);let size=Math.min(w/710,h/510);g.scale(size,size);
g.globalCompositeOperation='lighter';
for(let i=0;i<2500;i++)dot(r()*1300-650,r()*1200-600,r()**4*1.5+.2,'#a6baff',r()*.45)
for(let j=-320;j<=320;j++){
let x=j*2.25,t=j*.027+1.05,mid=28*Math.sin(x/117),y=133*Math.sin(t),z=Math.cos(t)
if(j%9===0)for(let k=-32;k<=32;k++)dot(x,mid+y*k/32,1.1,k>0?'#ff536a':'#bbcaff',.19+.35*Math.abs(k/32));
for(let k of [-1,1]){
let col=k>0?'#ff263d':'#cedaff',intensity=.58+.31*z*k;
for(let q=0;q<64;q++){
let a=r()*6.28,d=7+r()**3*29;
if(q>56)d+=r()**2*108;
let X=x+d*Math.cos(a),Y=mid+k*y+d*Math.sin(a);
dot(X,Y,.35+r()**3*1.55,col,intensity*(.35+r()*.65));
if(q%7===0)dot(X,Y,5+r()*9,col,.014)
}
if(j%9===0){dot(x,mid+k*y,3.6,col,.9);dot(x,mid+k*y,2,'white',.83)}
}}
}
draw()}