// quatre gerbes de neige vues de près : une nuée de grains de toutes tailles, plus serrés au coeur. sortie : pente (rg), creux (b), densite (a)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 512
static unsigned hs(int i,int j,int k){unsigned n=i*374761393u+j*668265263u+k*1442695041u;n=(n^(n>>13))*1274126177u;return n^(n>>16);}
static float h(int i,int j,int k){return hs(i,j,k)/4294967296.f;}
static float br(float x,float y,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);float p=h(i,j,s),q=h(i+1,j,s),r=h(i,j+1,s),t=h(i+1,j+1,s);return p+(q-p)*a+(r-p)*b+(p-q-r+t)*a*b;}
static float fb(float x,float y,int o,int s){float r=0,a=1,t=0;for(int i=0;i<o;i++){r+=a*br(x,y,s+i*17);t+=a;a*=.55f;x*=2.03f;y*=2.03f;}return r/t;}
static float cl(float v,float a,float b){return v<a?a:v>b?b:v;}
static float sm(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
static float D[N][N],A[N][N],C[N][N],G[N][N][2];static unsigned char O[2*N][2*N][4];
int main(){srand48(11);for(int q=0;q<4;q++){
  // densité : boule rongée par la turbulence, filaments qui partent vers le haut
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){float X=(x+.5f)/N*2-1,Y=1-(y+.5f)/N*2,r=hypotf(X,Y);float w=fb(X*1.8f+q*9,Y*1.8f,4,q*50)-.5f,z=fb(X*2.1f+3,Y*2.1f+q*5,4,q*50+20)-.5f;float n=fb((X+w*.9f)*3.1f+q*3,(Y+z*.9f)*2.2f,6,q*50+40),f=1-fabsf(2*fb((X+w*.6f)*4.5f,(Y+z*.5f)*2.6f+q,5,q*50+60)-1);
    D[y][x]=cl((.86f-r*1.02f+(n-.5f)*1.75f+(f-.75f)*.55f)*1.5f,0,1)*sm(1.f,.72f,r);A[y][x]=0;C[y][x]=0;G[y][x][0]=G[y][x][1]=0;}
  // voile fin au coeur
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){float d=D[y][x];A[y][x]=sm(.25f,1.f,d)*.80f;C[y][x]=.42f+.38f*fb(x*.045f,y*.045f,4,q*9+300);}
  // grains : beaucoup de petits, quelques gros
  int ng=0;for(long k=0;k<900000;k++){float x=drand48()*N,y=drand48()*N,d=D[(int)y][(int)x];float ta=drand48();float r=.45f+.75f*powf(ta,5.f)*4.2f;float p=d*d*.55f+.10f*sm(.02f,.4f,d);if(r>1.8f)p*=.35f;if(drand48()>p*.42f/(r*r*.9f))continue;ng++;
    float lum=.55f+.45f*drand48(),op=cl(.55f+.45f*drand48(),0,1);int R=ceilf(r+1);for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){int X=(int)x+i,Y=(int)y+j;if(X<1||Y<1||X>=N-1||Y>=N-1)continue;float dx=X+.5f-x,dy=Y+.5f-y,e=hypotf(dx,dy)*(1+.35f*(h((int)(atan2f(dy,dx)*1.6f+9),k,3)-.5f)),a=cl(r+.5f-e,0,1)*op;if(a<=0)continue;
        A[Y][X]=1-(1-A[Y][X])*(1-a);C[Y][X]=C[Y][X]*(1-a)+lum*a;G[Y][X][0]=G[Y][X][0]*(1-a)+a*dx/(r+.5f);G[Y][X][1]=G[Y][X][1]*(1-a)-a*dy/(r+.5f);}}
  fprintf(stderr,"%d grains\n",ng);
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){int s=9;int x0=x-s<0?0:x-s,x1=x+s>=N?N-1:x+s,y0=y-s<0?0:y-s,y1=y+s>=N?N-1:y+s;float X=(x+.5f)/N*2-1,Y=1-(y+.5f)/N*2;float gx=(D[y][x0]-D[y][x1])*.9f+X*.22f+G[y][x][0]*.40f,gy=(D[y1][x]-D[y0][x])*.9f+Y*.22f+G[y][x][1]*.40f;
    unsigned char*o=O[(q>>1)*N+y][(q&1)*N+x];float e=sm(1.f,.90f,hypotf(X,Y));o[0]=cl(.5f+gx*.5f,0,1)*255;o[1]=cl(.5f+gy*.5f,0,1)*255;o[2]=cl(C[y][x],0,1)*255;o[3]=cl(A[y][x]*e,0,1)*255;}}
 fwrite(O,1,sizeof O,stdout);return 0;}
