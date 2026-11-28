/* Loopback TCP, ephemeral port, two framed messages. No external network. */
#define _POSIX_C_SOURCE 200809L
#include <sys/socket.h>
#include <sys/wait.h>
#include <netinet/in.h>
#include <unistd.h>
#include <errno.h>
#include <stdio.h>
#include <string.h>
static int send_all(int fd,const char *s,size_t len){
 while(len){ssize_t n=send(fd,s,len,0);if(n<0&&errno==EINTR)continue;if(n<=0)return -1;s+=n;len-=(size_t)n;}return 0;
}
int main(void){
 int s=socket(AF_INET,SOCK_STREAM,0);if(s<0)return 1;
 struct sockaddr_in a={0};a.sin_family=AF_INET;a.sin_addr.s_addr=htonl(INADDR_LOOPBACK);socklen_t len=sizeof a;
 if(bind(s,(void*)&a,sizeof a)<0||listen(s,1)<0||getsockname(s,(void*)&a,&len)<0)return 1;
 pid_t p=fork();if(p<0)return 1;
 if(!p){close(s);int c=socket(AF_INET,SOCK_STREAM,0);
  if(c<0||connect(c,(void*)&a,sizeof a)<0)_exit(1);
  int err=send_all(c,"one\n",4)||send_all(c,"two\n",4);
  close(c);_exit(err?1:0);
 }
 int c;do{c=accept(s,NULL,NULL);}while(c<0&&errno==EINTR);
 close(s);if(c<0)return 1;
 char frame[32];size_t used=0;int frames=0,failed=0;
 for(;;){char byte;ssize_t n=recv(c,&byte,1,0);
  if(n<0&&errno==EINTR)continue;
  if(n<0){failed=1;break;}if(!n)break;
  if(byte=='\n'){frame[used]='\0';printf("frame=%s\n",frame);used=0;frames++;}
  else if(used+1<sizeof frame)frame[used++]=byte;else{failed=1;break;}
 }
 close(c);int st;pid_t r;do{r=waitpid(p,&st,0);}while(r<0&&errno==EINTR);
 return failed||used||frames!=2||r<0||!WIFEXITED(st)||WEXITSTATUS(st)!=0;
}
