#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
typedef void*P; typedef int I; typedef unsigned U;
#define F(r,n,...) typedef r (WINAPI*n##_t)(__VA_ARGS__); static n##_t n;
F(P,eglGetPlatformDisplayEXT,U,P,const I*) F(U,eglInitialize,P,I*,I*) F(U,eglChooseConfig,P,const I*,P*,I,I*) F(P,eglCreateContext,P,P,P,const I*) F(P,eglCreatePbufferSurface,P,P,const I*) F(U,eglMakeCurrent,P,P,P,P) F(I,eglGetError,void) F(P,eglGetProcAddress,const char*)
F(U,glCreateShader,U) F(void,glShaderSource,U,I,const char**,const I*) F(void,glCompileShader,U) F(void,glGetShaderiv,U,U,I*) F(void,glGetShaderInfoLog,U,I,I*,char*) F(U,glCreateProgram,void) F(void,glAttachShader,U,U) F(void,glLinkProgram,U) F(void,glGetProgramiv,U,U,I*) F(void,glGetProgramInfoLog,U,I,I*,char*) F(const char*,glGetString,U) F(void,glUseProgram,U) F(void,glDrawArrays,U,I,I) F(void,glFinish,void) F(U,glGetError,void)
static char*rd(const char*p){FILE*f=fopen(p,"rb");if(!f)return 0;fseek(f,0,2);long n=ftell(f);rewind(f);char*b=malloc(n+1);fread(b,1,n,f);b[n]=0;fclose(f);return b;}
static double now(){LARGE_INTEGER a,b;QueryPerformanceCounter(&a);QueryPerformanceFrequency(&b);return 1000.*a.QuadPart/b.QuadPart;}
int main(int c,char**v){setvbuf(stdout,0,_IONBF,0);HMODULE g=LoadLibraryA("libGLESv2.dll"),e=LoadLibraryA("libEGL.dll");
#define E(n) n=(P)GetProcAddress(e,#n);
#define G(n) n=(P)GetProcAddress(g,#n);
E(eglInitialize)E(eglChooseConfig)E(eglCreateContext)E(eglCreatePbufferSurface)E(eglMakeCurrent)E(eglGetError)E(eglGetProcAddress) eglGetPlatformDisplayEXT=(P)eglGetProcAddress("eglGetPlatformDisplayEXT");
G(glCreateShader)G(glShaderSource)G(glCompileShader)G(glGetShaderiv)G(glGetShaderInfoLog)G(glCreateProgram)G(glAttachShader)G(glLinkProgram)G(glGetProgramiv)G(glGetProgramInfoLog)G(glGetString)G(glUseProgram)G(glDrawArrays)G(glFinish)G(glGetError)
I da[]={0x3203,0x3208,0x3038};P d=eglGetPlatformDisplayEXT(0x3202,0,da);I a,b;if(!eglInitialize(d,&a,&b)){printf("eglInitialize %x\n",eglGetError());return 1;}
I ca[]={0x3033,1,0x3040,0x40,0x3024,8,0x3021,8,0x3038},n;P cf;eglChooseConfig(d,ca,&cf,1,&n);I xa[]={0x3098,3,0x3038};P cx=eglCreateContext(d,cf,0,xa);I sa[]={0x3057,16,0x3056,16,0x3038};P s=eglCreatePbufferSurface(d,cf,sa);if(!eglMakeCurrent(d,s,s,cx)){printf("mc %x\n",eglGetError());return 1;}
printf("%s\n",glGetString(0x1F01));
for(int i=0;i<60;i++){char p[200];sprintf(p,"%s\\%02d.v",v[1],i);char*vs=rd(p);if(!vs)break;sprintf(p,"%s\\%02d.f",v[1],i);char*fs=rd(p);if(c>2&&atoi(v[2])!=i)continue;
 printf("%02d ",i);double t=now();U V=glCreateShader(0x8B31),Fr=glCreateShader(0x8B30),pr=glCreateProgram();glShaderSource(V,1,(const char**)&vs,0);glShaderSource(Fr,1,(const char**)&fs,0);glCompileShader(V);glCompileShader(Fr);glAttachShader(pr,V);glAttachShader(pr,Fr);glLinkProgram(pr);I ok;glGetProgramiv(pr,0x8B82,&ok);double u=now();
 printf("%s lien %6.0f ms",ok?"ok   ":"ECHEC",u-t);if(!ok){char l[3000]="";glGetProgramInfoLog(pr,2900,0,l);printf(" [%.900s]",l);glGetShaderInfoLog(Fr,2900,0,l);printf(" f[%.300s]",l);glGetShaderInfoLog(V,2900,0,l);printf(" v[%.300s]",l);}else if(c<=3){glUseProgram(pr);glDrawArrays(4,0,3);glFinish();printf("  1er dessin %6.0f ms err %x",now()-u,glGetError());}printf("\n");}
return 0;}
