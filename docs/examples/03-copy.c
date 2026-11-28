/* Copy stdin to stdout, including partial writes and EINTR. */
#define _POSIX_C_SOURCE 200809L
#include <unistd.h>
#include <errno.h>
#include <stdio.h>
static int write_all(int fd,const char *p,size_t n){
 while(n){ssize_t k=write(fd,p,n);
  if(k<0){if(errno==EINTR)continue;return -1;}
  if(k==0){errno=EIO;return -1;}
  p+=k;n-=(size_t)k;
 }
 return 0;
}
int main(void){
 char buf[8192];
 for(;;){ssize_t n=read(STDIN_FILENO,buf,sizeof buf);
  if(n<0){if(errno==EINTR)continue;perror("read");return 1;}
  if(n==0)break;
  if(write_all(STDOUT_FILENO,buf,(size_t)n)<0){perror("write");return 1;}
 }
 return 0;
}
