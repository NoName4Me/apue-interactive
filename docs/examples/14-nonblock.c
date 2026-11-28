#define _POSIX_C_SOURCE 200809L
#include <unistd.h>
#include <fcntl.h>
#include <errno.h>
#include <poll.h>
#include <stdio.h>
int main(void){
 int f[2];if(pipe(f)<0)return 1;
 int flags=fcntl(f[0],F_GETFL);if(flags<0||fcntl(f[0],F_SETFL,flags|O_NONBLOCK)<0)return 1;
 char c;ssize_t n=read(f[0],&c,1);
 if(n!=-1||(errno!=EAGAIN&&errno!=EWOULDBLOCK))return 1;
 puts("empty → EAGAIN");
 if(write(f[1],"abc",3)!=3)return 1;
 struct pollfd p={f[0],POLLIN,0};if(poll(&p,1,1000)!=1||!(p.revents&POLLIN))return 1;
 size_t total=0;
 for(;;){n=read(f[0],&c,1);if(n==1){total++;continue;}
  if(n<0&&errno==EINTR)continue;
  if(n<0&&(errno==EAGAIN||errno==EWOULDBLOCK))break;
  return 1;
 }
 printf("drained=%zu\n",total);
 close(f[1]);if(read(f[0],&c,1)!=0)return 1;close(f[0]);puts("EOF");
 return total!=3;
}
