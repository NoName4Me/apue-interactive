/* Original bounded append-only KV store. CLI text values; explicit binary format.
 * Record: "UKV1" | key length u32be | value length u32be | op u32be |
 * FNV-1a checksum u32be of header[4..15]+payload | key | value.
 * One-record commits; serialized cooperating processes via POSIX record lock.
 * Incomplete tail is ignored on reads, truncated before the next mutation.
 * A complete bad record is an error, not silently discarded. */
#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <fcntl.h>
#include <inttypes.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>
enum{HEAD=20,KMAX=128,VMAX=65536};
typedef struct{char *key;off_t off;uint32_t len;int deleted;} Entry;
typedef struct{Entry *v;size_t n,cap;} Index;
static uint32_t be(const unsigned char *p){return((uint32_t)p[0]<<24)|((uint32_t)p[1]<<16)|((uint32_t)p[2]<<8)|p[3];}
static void putbe(unsigned char *p,uint32_t n){p[0]=(unsigned char)(n>>24);p[1]=(unsigned char)(n>>16);p[2]=(unsigned char)(n>>8);p[3]=(unsigned char)n;}
static uint32_t hash(uint32_t h,const void *p,size_t n){const unsigned char *b=p;while(n--){h^=*b++;h*=UINT32_C(16777619);}return h;}
static int read_exact(int fd,void *p,size_t n,off_t off){unsigned char *b=p;while(n){ssize_t r=pread(fd,b,n,off);if(r<0&&errno==EINTR)continue;if(r<=0){if(!r)errno=EIO;return -1;}b+=r;n-=(size_t)r;off+=r;}return 0;}
static int write_exact(int fd,const void *p,size_t n){const unsigned char *b=p;while(n){ssize_t r=write(fd,b,n);if(r<0&&errno==EINTR)continue;if(r<=0){if(!r)errno=EIO;return -1;}b+=r;n-=(size_t)r;}return 0;}
static Entry *lookup(Index *ix,const char *key){for(size_t i=0;i<ix->n;i++)if(!strcmp(ix->v[i].key,key))return &ix->v[i];return NULL;}
static int update(Index *ix,const char *key,off_t off,uint32_t len,int deleted){
 Entry *e=lookup(ix,key);if(!e){if(ix->n==ix->cap){size_t cap=ix->cap?ix->cap*2:16;if(cap>100000||cap>SIZE_MAX/sizeof *ix->v){errno=EFBIG;return -1;}Entry *v=realloc(ix->v,cap*sizeof *v);if(!v)return -1;ix->v=v;ix->cap=cap;}char *copy=strdup(key);if(!copy)return -1;e=&ix->v[ix->n++];e->key=copy;}e->off=off;e->len=len;e->deleted=deleted;return 0;}
static void free_index(Index *ix){for(size_t i=0;i<ix->n;i++)free(ix->v[i].key);free(ix->v);}
static int scan(int fd,Index *ix,off_t *end,int *partial){
 struct stat st;if(fstat(fd,&st)<0||!S_ISREG(st.st_mode)){errno=EINVAL;return -1;}
 off_t pos=0;*partial=0;
 while(pos<st.st_size){
  unsigned char head[HEAD];if(st.st_size-pos<HEAD){*partial=1;break;}
  if(read_exact(fd,head,HEAD,pos)<0)return -1;
  uint32_t k=be(head+4),v=be(head+8),op=be(head+12),expected=be(head+16);
  if(memcmp(head,"UKV1",4)||!k||k>KMAX||v>VMAX||op>1||(op==1&&v)){fprintf(stderr,"invalid record header at %jd\n",(intmax_t)pos);errno=EILSEQ;return -1;}
  size_t total=(size_t)k+v;if(st.st_size-pos-HEAD<(off_t)total){*partial=1;break;}
  unsigned char *data=malloc(total+1);if(!data)return -1;
  if(read_exact(fd,data,total,pos+HEAD)<0){free(data);return -1;}
  uint32_t got=hash(hash(UINT32_C(2166136261),head+4,12),data,total);
  if(got!=expected||memchr(data,0,k)){free(data);fprintf(stderr,"checksum/key corruption at %jd\n",(intmax_t)pos);errno=EILSEQ;return -1;}
  char key[KMAX+1];memcpy(key,data,k);key[k]=0;free(data);
  if(update(ix,key,pos+HEAD+(off_t)k,v,(int)op)<0)return -1;
  pos+=HEAD+(off_t)total;
 }
 *end=pos;return 0;
}
static int append(int fd,const char *key,const char *value,int del){
 size_t k=strlen(key),v=del?0:strlen(value);if(!k||k>KMAX||v>VMAX){errno=EINVAL;return -1;}
 unsigned char h[HEAD];memcpy(h,"UKV1",4);putbe(h+4,(uint32_t)k);putbe(h+8,(uint32_t)v);putbe(h+12,(uint32_t)del);uint32_t c=hash(hash(hash(UINT32_C(2166136261),h+4,12),key,k),value,v);putbe(h+16,c);
 if(lseek(fd,0,SEEK_END)<0||write_exact(fd,h,sizeof h)<0||write_exact(fd,key,k)<0||write_exact(fd,value,v)<0||fsync(fd)<0)return -1;
 int d=open(".",O_RDONLY);if(d<0)return -1;int r=fsync(d),saved=errno;close(d);errno=saved;return r;
}
static int lock_file(int fd,int write){struct flock l={.l_type=write?F_WRLCK:F_RDLCK,.l_whence=SEEK_SET,.l_start=0,.l_len=0};int r;do{r=fcntl(fd,F_SETLKW,&l);}while(r<0&&errno==EINTR);return r;}
int main(int argc,char **argv){
 if(argc<2){fprintf(stderr,"usage: kv put KEY VALUE | get KEY | del KEY | list\n");return 2;}
 const char *op=argv[1];int put=!strcmp(op,"put"),del=!strcmp(op,"del"),get=!strcmp(op,"get"),list=!strcmp(op,"list");
 if((put&&argc!=4)||((del||get)&&argc!=3)||(list&&argc!=2)||(!put&&!del&&!get&&!list))return 2;
 if(!list&&(!*argv[2]||strlen(argv[2])>KMAX))return 2;
 if(put&&strlen(argv[3])>VMAX)return 2;
 int fd=open("store.ukv",O_RDWR|O_CREAT|O_CLOEXEC|O_NOFOLLOW,0600);if(fd<0){perror("open");return 1;}
 Index ix={0};off_t end=0;int partial=0,rc=1;
 if(lock_file(fd,put||del)<0||scan(fd,&ix,&end,&partial)<0){perror("scan/lock");goto out;}
 if(put||del){
  if(partial&&ftruncate(fd,end)<0){perror("truncate tail");goto out;}
  if(append(fd,argv[2],put?argv[3]:"",del)<0){perror("append/sync; outcome may be uncertain");goto out;}
  puts("OK");rc=0;
 }else if(get){
  Entry *e=lookup(&ix,argv[2]);if(!e||e->deleted){rc=3;goto out;}
  unsigned char *value=malloc(e->len?e->len:1);if(!value)goto out;
  if(read_exact(fd,value,e->len,e->off)<0||fwrite(value,1,e->len,stdout)!=e->len||putchar('\n')==EOF||fflush(stdout)==EOF){free(value);goto out;}
  free(value);rc=0;
 }else{for(size_t i=0;i<ix.n;i++)if(!ix.v[i].deleted)puts(ix.v[i].key);rc=fflush(stdout)==EOF;}
out:free_index(&ix);if(close(fd)<0&&rc==0){perror("close");rc=1;}return rc;
}

