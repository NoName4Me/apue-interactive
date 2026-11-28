/* Single-threaded example: distinguish exec failure from program exit 127. */
#define _POSIX_C_SOURCE 200809L
#include <unistd.h>
#include <fcntl.h>
#include <sys/wait.h>
#include <errno.h>
#include <stdio.h>
#include <string.h>
int main(int argc,char **argv){
 if(argc<2){fprintf(stderr,"usage: %s COMMAND [ARG...]\n",argv[0]);return 2;}
 int f[2];if(pipe(f)<0){perror("pipe");return 1;}
 if(fcntl(f[1],F_SETFD,FD_CLOEXEC)<0){perror("fcntl");return 1;}
 pid_t p=fork();if(p<0){perror("fork");return 1;}
 if(!p){close(f[0]);execvp(argv[1],argv+1);int err=errno;ssize_t n;do{n=write(f[1],&err,sizeof err);}while(n<0&&errno==EINTR);_exit(127);}
 close(f[1]);int err=0;size_t received=0;int failed=0;
 while(received<sizeof err){ssize_t n=read(f[0],(char*)&err+received,sizeof err-received);
  if(n<0){if(errno==EINTR)continue;perror("read");failed=1;break;}
  if(!n)break;
  received+=(size_t)n;
 }
 close(f[0]);int status;pid_t got;do{got=waitpid(p,&status,0);}while(got<0&&errno==EINTR);
 if(got<0){perror("waitpid");return 1;}
 if(failed||(received&&received!=sizeof err))return 1;
 if(received){fprintf(stderr,"exec failed: %s\n",strerror(err));return 125;}
 if(WIFEXITED(status)){printf("program exit=%d\n",WEXITSTATUS(status));return WEXITSTATUS(status);}
 if(WIFSIGNALED(status))fprintf(stderr,"signal=%d\n",WTERMSIG(status));
 return 1;
}
