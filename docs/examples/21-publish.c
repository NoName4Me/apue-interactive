/* Educational local publication in a fresh directory; not a full job queue. */
#define _POSIX_C_SOURCE 200809L
#include <unistd.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <errno.h>
static int all(int fd,const char *s,size_t n){while(n){ssize_t k=write(fd,s,n);if(k<0&&errno==EINTR)continue;if(k<=0)return -1;s+=k;n-=(size_t)k;}return 0;}
int main(void){
 char tmp[]=".job-XXXXXX";int fd=mkstemp(tmp);if(fd<0){perror("mkstemp");return 1;}
 const char body[]="job: example\n";
 if(all(fd,body,sizeof body-1)<0||fsync(fd)<0){perror("write/fsync");close(fd);unlink(tmp);return 1;}
 if(close(fd)<0){perror("close");unlink(tmp);return 1;}
 if(rename(tmp,"ready.job")<0){perror("rename");unlink(tmp);return 1;}
 int dir=open(".",O_RDONLY);if(dir<0){perror("open directory");return 1;}
 if(fsync(dir)<0){perror("directory fsync; publication exists but durability uncertain");close(dir);return 1;}
 if(close(dir)<0)return 1;
 puts("published ready.job");return 0;
}
