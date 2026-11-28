/* Original bounded, nonblocking loopback TCP echo server.
 * Protocol: big-endian u32 length (0..1024), then payload; response same frame.
 * One in-flight frame per connection gives simple backpressure. */
#define _POSIX_C_SOURCE 200809L
#include <arpa/inet.h>
#include <errno.h>
#include <fcntl.h>
#include <netinet/in.h>
#include <poll.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>
enum{CLIENTS=16,MAX=1024,FRAME=1028};
typedef struct{int fd;size_t used,want,out_pos,out_len;unsigned char in[FRAME],out[FRAME];} Conn;
static volatile sig_atomic_t stopping;
static void stop(int sig){(void)sig;stopping=1;}
static int nonblock(int fd){int f=fcntl(fd,F_GETFL);return f<0?-1:fcntl(fd,F_SETFL,f|O_NONBLOCK);}
static int cloexec(int fd){return fcntl(fd,F_SETFD,FD_CLOEXEC);}
static void drop(Conn *c){if(c->fd>=0)close(c->fd);memset(c,0,sizeof *c);c->fd=-1;c->want=4;}
static uint32_t length(const unsigned char *b){return((uint32_t)b[0]<<24)|((uint32_t)b[1]<<16)|((uint32_t)b[2]<<8)|b[3];}
static int input(Conn *c){
 /* At most one complete frame per readiness dispatch. Never read past it. */
 while(c->used<c->want){
  ssize_t n=recv(c->fd,c->in+c->used,c->want-c->used,0);
  if(n<0){if(errno==EINTR)continue;if(errno==EAGAIN||errno==EWOULDBLOCK)return 0;return -1;}
  if(n==0)return -1;
  c->used+=(size_t)n;
  if(c->used==4&&c->want==4){uint32_t len=length(c->in);if(len>MAX)return -1;c->want=4+len;}
 }
 memcpy(c->out,c->in,c->want);c->out_len=c->want;c->out_pos=0;c->used=0;c->want=4;return 0;
}
static int output(Conn *c){while(c->out_pos<c->out_len){ssize_t n=send(c->fd,c->out+c->out_pos,c->out_len-c->out_pos,0);if(n<0){if(errno==EINTR)continue;if(errno==EAGAIN||errno==EWOULDBLOCK)return 0;return -1;}if(!n)return -1;c->out_pos+=(size_t)n;}c->out_pos=c->out_len=0;return 0;}
static double now(void){struct timespec t;if(clock_gettime(CLOCK_MONOTONIC,&t)<0)return 0;return (double)t.tv_sec+(double)t.tv_nsec/1e9;}
int main(int argc,char **argv){
 long port=0;if(argc>2)return 2;if(argc==2){char *end;port=strtol(argv[1],&end,10);if(*end||port<0||port>65535)return 2;}
 struct sigaction sa={0};sigemptyset(&sa.sa_mask);sa.sa_handler=stop;if(sigaction(SIGTERM,&sa,NULL)<0||sigaction(SIGINT,&sa,NULL)<0)return 1;sa.sa_handler=SIG_IGN;if(sigaction(SIGPIPE,&sa,NULL)<0)return 1;
 int listener=socket(AF_INET,SOCK_STREAM,0);if(listener<0)return 1;if(nonblock(listener)<0||cloexec(listener)<0)return 1;
 struct sockaddr_in addr={0};addr.sin_family=AF_INET;addr.sin_addr.s_addr=htonl(INADDR_LOOPBACK);addr.sin_port=htons((uint16_t)port);
 socklen_t alen=sizeof addr;if(bind(listener,(void*)&addr,sizeof addr)<0||listen(listener,CLIENTS)<0||getsockname(listener,(void*)&addr,&alen)<0){perror("listen");return 1;}
 printf("PORT=%u\n",(unsigned)ntohs(addr.sin_port));fflush(stdout);
 Conn cs[CLIENTS];for(int i=0;i<CLIENTS;i++){cs[i].fd=-1;cs[i].used=cs[i].out_pos=cs[i].out_len=0;cs[i].want=4;}
 double deadline=0;
 for(;;){
  if(stopping&&listener>=0){close(listener);listener=-1;deadline=now()+2.0;}
  if(stopping){int pending=0;for(int i=0;i<CLIENTS;i++)if(cs[i].fd>=0){if(cs[i].out_len)pending++;else drop(&cs[i]);}if(!pending||now()>=deadline)break;}
  struct pollfd p[CLIENTS+1];p[0]=(struct pollfd){listener,POLLIN,0};
  for(int i=0;i<CLIENTS;i++)p[i+1]=(struct pollfd){cs[i].fd,cs[i].out_len?POLLOUT:POLLIN,0};
  int r=poll(p,CLIENTS+1,stopping?100:1000);if(r<0){if(errno==EINTR)continue;perror("poll");break;}
  if(listener>=0&&(p[0].revents&POLLIN)){
   /* Bounded number of accepts each iteration. */
   for(int budget=0;budget<CLIENTS;budget++){int fd=accept(listener,NULL,NULL);if(fd<0){if(errno==EINTR)continue;break;}
    int k=-1;for(int i=0;i<CLIENTS;i++)if(cs[i].fd<0){k=i;break;}
    if(k<0||nonblock(fd)<0||cloexec(fd)<0){close(fd);continue;}cs[k]=(Conn){.fd=fd,.want=4};
   }
  }
  for(int i=0;i<CLIENTS;i++){
   Conn *c=&cs[i];short ev=p[i+1].revents;if(c->fd<0||p[i+1].fd!=c->fd||!ev)continue;
   if(ev&(POLLERR|POLLNVAL)){drop(c);continue;}
   if(c->out_len){if((ev&(POLLOUT|POLLHUP))&&output(c)<0)drop(c);}
   else if(!stopping&&(ev&(POLLIN|POLLHUP))){if(input(c)<0)drop(c);}
  }
 }
 if(listener>=0)close(listener);
 for(int i=0;i<CLIENTS;i++)drop(&cs[i]);
 return 0;
}

