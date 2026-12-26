// affine le relief des montagnes lointaines : deux fois plus de points, couloirs et arêtes creusés dans le sens de la pente.
// gcc -O3 -march=native -ffast-math affine.c -o affine -lm ; ./affine sortie/relief.bin sortie/relief2.bin
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define N 1400
#define M 2800
static float H[N][N],O[M][M],B[M][M],T[M][M];
static float h(int i,int j,int k){unsigned n=i*374761393u+j*668265263u+k*1442695041u;n=(n^(n>>13))*1274126177u;n^=n>>16;return n/4294967296.f;}
static float br(float x,float y,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);float p=h(i,j,s),q=h(i+1,j,s),r=h(i,j+1,s),t=h(i+1,j+1,s);return p+(q-p)*a+(r-p)*b+(p-q-r+t)*a*b;}
static float cr(float a,float b,float c,float d,float t){return b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));}
static float at(int j,int i){return H[j<0?0:j>=N?N-1:j][i<0?0:i>=N?N-1:i];}
int main(int c,char**v){FILE*f=fopen(v[1],"rb");if(fread(H,4,N*N,f)!=N*N)return 1;fclose(f);const float P=24000.f/M;
 for(int j=0;j<M;j++)for(int i=0;i<M;i++){float x=(i+.5f)*.5f-.5f,y=(j+.5f)*.5f-.5f;int a=floorf(x),b=floorf(y);float u=x-a,w=y-b,q[4];for(int k=0;k<4;k++)q[k]=cr(at(b-1+k,a-1),at(b-1+k,a),at(b-1+k,a+1),at(b-1+k,a+2),u);O[j][i]=cr(q[0],q[1],q[2],q[3],w);}
 // relief lissé : donne le sens de la pente
 for(int j=0;j<M;j++)for(int i=0;i<M;i++)B[j][i]=O[j][i];
 for(int p=0;p<3;p++){int r=5;for(int j=0;j<M;j++){float s=0;for(int k=-r;k<=r;k++)s+=B[j][k<0?0:k];for(int i=0;i<M;i++){T[j][i]=s/(2*r+1);int a=i+r+1,b=i-r;s+=B[j][a>=M?M-1:a]-B[j][b<0?0:b];}}for(int i=0;i<M;i++){float s=0;for(int k=-r;k<=r;k++)s+=T[k<0?0:k][i];for(int j=0;j<M;j++){B[j][i]=s/(2*r+1);int a=j+r+1,b=j-r;s+=T[a>=M?M-1:a][i]-T[b<0?0:b][i];}}}
 for(int j=0;j<M;j++)for(int i=0;i<M;i++){int a=i?i-1:0,b=i<M-1?i+1:i,d=j?j-1:0,e=j<M-1?j+1:j;float gx=(B[j][b]-B[j][a])/(2*P),gz=(B[e][i]-B[d][i])/(2*P),g=hypotf(gx,gz),k=(g-.35f)/.7f;k=k<0?0:k>1?1:k;if(k<=0)continue;float X=i*P,Z=j*P,wx=60*(br(X/170,Z/170,7)-.5f),wz=60*(br(X/170+9,Z/170,8)-.5f);
   // couloirs : le bruit change vite en travers de la pente, lentement dans le sens de la pente. Sens arrondi pour rester continu
   float s=0,am=1,A=0;float ang=atan2f(gz,gx);for(int o=0;o<4;o++){float L=190.f/(1<<o)*1.05f,r=0,tw=0;for(int q=0;q<8;q++){float t=q*.785398f,dd=cosf(ang-t);if(dd<=0)continue;float w=dd*dd;w*=w;w*=w;float ct=cosf(t),st=sinf(t),U=((X+wx)*ct+(Z+wz)*st)/(L*3.4f),V=(-(X+wx)*st+(Z+wz)*ct)/L;float n=1-fabsf(2*br(U+q*13,V+q*7,o*10+q)-1);r+=w*n;tw+=w;}r/=tw;s+=am*(r-.62f);A+=am;am*=.56f;}
   O[j][i]+=s/A*105*k*(.55f+.45f*k);}
 f=fopen(v[2],"wb");fwrite(O,4,(size_t)M*M,f);fclose(f);return 0;}
