/* Original educational shell: whitespace tokens, pipelines, process groups,
 * foreground/background jobs. No quoting, globbing, expansion or redirection.
 * Launch only trusted commands; do not use it as a production shell. */
#define _POSIX_C_SOURCE 200809L
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <termios.h>
#include <unistd.h>
enum {MAX_STAGE=8,MAX_ARGS=32,MAX_JOBS=32};
typedef struct{pid_t pid;int alive,stopped,status;} Member;
typedef struct{pid_t pgid;int id,n;Member m[MAX_STAGE];char text[256];} Job;
static Job jobs[MAX_JOBS];
static int next_job=1,interactive,tty=-1;
static pid_t shell_pgid;
static void disposition(int sig,void (*fn)(int)){struct sigaction a={0};a.sa_handler=fn;sigemptyset(&a.sa_mask);if(sigaction(sig,&a,NULL)<0){perror("sigaction");exit(1);}}
static void set_group(pid_t pid,pid_t pg){if(setpgid(pid,pg)<0&&errno!=EACCES&&errno!=ESRCH)perror("setpgid");}
static int live(const Job *j){int n=0;for(int i=0;i<j->n;i++)n+=j->m[i].alive;return n;}
static int stopped(const Job *j){int n=0;for(int i=0;i<j->n;i++)if(j->m[i].alive&&!j->m[i].stopped)n++;return live(j)>0&&n==0;}
static void update(Job *j,pid_t p,int st){for(int i=0;i<j->n;i++)if(j->m[i].pid==p){j->m[i].status=st;if(WIFEXITED(st)||WIFSIGNALED(st)){j->m[i].alive=0;j->m[i].stopped=0;}else if(WIFSTOPPED(st))j->m[i].stopped=1;else if(WIFCONTINUED(st))j->m[i].stopped=0;}}
static void reap(void){int st;pid_t p;for(;;){p=waitpid(-1,&st,WNOHANG|WUNTRACED|WCONTINUED);if(p<0&&errno==EINTR)continue;if(p<=0)break;for(int i=0;i<MAX_JOBS;i++)if(jobs[i].id)update(&jobs[i],p,st);}for(int i=0;i<MAX_JOBS;i++)if(jobs[i].id&&!live(&jobs[i])){if(interactive)fprintf(stderr,"[%d] done %s\n",jobs[i].id,jobs[i].text);jobs[i].id=0;}}
static int terminal_to(pid_t group){if(!interactive)return 0;int rc;do{rc=tcsetpgrp(tty,group);}while(rc<0&&errno==EINTR);if(rc<0)perror("tcsetpgrp");return rc;}
static int foreground(Job *j,int resume){
 struct termios saved;int have=interactive&&tcgetattr(tty,&saved)==0;
 if(terminal_to(j->pgid)<0)return 1;
 if(resume){for(int i=0;i<j->n;i++)j->m[i].stopped=0;if(kill(-j->pgid,SIGCONT)<0&&errno!=ESRCH)perror("SIGCONT");}
 while(live(j)&&!stopped(j)){int st;pid_t p=waitpid(-j->pgid,&st,WUNTRACED|WCONTINUED);if(p<0){if(errno==EINTR)continue;if(errno==ECHILD){for(int i=0;i<j->n;i++)j->m[i].alive=0;}else perror("waitpid");break;}update(j,p,st);}
 terminal_to(shell_pgid);if(have&&tcsetattr(tty,TCSADRAIN,&saved)<0)perror("restore terminal");
 if(stopped(j)){fprintf(stderr,"[%d] stopped %s\n",j->id,j->text);return 128+SIGTSTP;}
 int st=j->m[j->n-1].status;int rc=WIFEXITED(st)?WEXITSTATUS(st):WIFSIGNALED(st)?128+WTERMSIG(st):1;j->id=0;return rc;
}
static void close_pipes(int f[][2],int n){for(int i=0;i<n;i++){close(f[i][0]);close(f[i][1]);}}
static int launch(char *args[MAX_STAGE][MAX_ARGS+1],int n,int bg,const char *text){
 int slot=-1;for(int i=0;i<MAX_JOBS;i++)if(!jobs[i].id){slot=i;break;}if(slot<0){fprintf(stderr,"job table full\n");return 1;}
 int p[MAX_STAGE-1][2],created=0,gate[2];
 for(int i=0;i<n-1;i++){if(pipe(p[i])<0){perror("pipe");close_pipes(p,created);return 1;}created++;}
 if(pipe(gate)<0){perror("gate");close_pipes(p,created);return 1;}
 Job *j=&jobs[slot];memset(j,0,sizeof *j);j->id=next_job++;snprintf(j->text,sizeof j->text,"%s",text);
 for(int i=0;i<n;i++){
  pid_t child=fork();if(child<0){perror("fork");close_pipes(p,created);close(gate[0]);if(j->pgid>0)kill(-j->pgid,SIGKILL);close(gate[1]);for(int k=0;k<j->n;k++){while(waitpid(j->m[k].pid,NULL,0)<0&&errno==EINTR){}}j->id=0;return 1;}
  if(child==0){close(gate[1]);pid_t pg=j->pgid?j->pgid:getpid();if(setpgid(0,pg)<0)_exit(126);
   disposition(SIGINT,SIG_DFL);disposition(SIGQUIT,SIG_DFL);disposition(SIGTSTP,SIG_DFL);disposition(SIGTTIN,SIG_DFL);disposition(SIGTTOU,SIG_DFL);
   if(i>0&&dup2(p[i-1][0],STDIN_FILENO)<0)_exit(126);
   if(i<n-1&&dup2(p[i][1],STDOUT_FILENO)<0)_exit(126);
   close_pipes(p,created);
   char c;ssize_t k;do{k=read(gate[0],&c,1);}while(k<0&&errno==EINTR);close(gate[0]);if(k!=0)_exit(126);
   execvp(args[i][0],args[i]);perror(args[i][0]);_exit(127);
  }
  if(!j->pgid)j->pgid=child;
  set_group(child,j->pgid);j->m[j->n++]=(Member){child,1,0,0};
 }
 close_pipes(p,created);close(gate[0]);
 if(!bg&&terminal_to(j->pgid)<0){kill(-j->pgid,SIGKILL);close(gate[1]);for(int k=0;k<j->n;k++){while(waitpid(j->m[k].pid,NULL,0)<0&&errno==EINTR){}}j->id=0;return 1;}
 close(gate[1]); /* release all children after job grouping/terminal handoff */
 if(bg){printf("[%d] %ld\n",j->id,(long)j->pgid);fflush(stdout);return 0;}return foreground(j,0);
}
static Job *find_job(const char *s){if(!s)return NULL;if(*s=='%')s++;char *end;long k=strtol(s,&end,10);if(*end||k<=0)return NULL;for(int i=0;i<MAX_JOBS;i++)if(jobs[i].id==k)return &jobs[i];return NULL;}
static int parse(char *line,char *args[MAX_STAGE][MAX_ARGS+1],int *bg){int n=1,a=0;*bg=0;char *save=NULL,*tok=strtok_r(line," \t\r\n",&save);
 if(!tok)return 0;
 for(;tok;tok=strtok_r(NULL," \t\r\n",&save)){if(!strcmp(tok,"|")){if(!a||n==MAX_STAGE)return -1;args[n-1][a]=NULL;n++;a=0;}else if(!strcmp(tok,"&")){if(!a||strtok_r(NULL," \t\r\n",&save))return -1;*bg=1;break;}else{if(a==MAX_ARGS||strpbrk(tok,"<>;\"'"))return -1;args[n-1][a++]=tok;}}
 if(!a)return -1;
 args[n-1][a]=NULL;return n;
}
int main(void){
 interactive=isatty(STDIN_FILENO);shell_pgid=getpgrp();
 if(interactive){tty=STDIN_FILENO;while(tcgetpgrp(tty)!=getpgrp()){if(kill(-getpgrp(),SIGTTIN)<0){perror("foreground");return 1;}}if(setpgid(0,0)<0&&errno!=EACCES&&errno!=EPERM){perror("setpgid");return 1;}shell_pgid=getpgrp();disposition(SIGINT,SIG_IGN);disposition(SIGQUIT,SIG_IGN);disposition(SIGTSTP,SIG_IGN);disposition(SIGTTIN,SIG_IGN);disposition(SIGTTOU,SIG_IGN);if(terminal_to(shell_pgid)<0)return 1;}
 char *line=NULL;size_t cap=0;int status=0;
 for(;;){reap();if(interactive){fputs("unix$ ",stdout);fflush(stdout);}if(getline(&line,&cap,stdin)<0)break;
  char text[256];snprintf(text,sizeof text,"%s",line);text[strcspn(text,"\r\n")]=0;
  char *args[MAX_STAGE][MAX_ARGS+1]={{0}};int bg,n=parse(line,args,&bg);if(n==0)continue;if(n<0){fprintf(stderr,"syntax: words separated by spaces; | and & must be separate tokens\n");status=2;continue;}
  char **a=args[0];
  if(n==1&&!bg&&!strcmp(a[0],"exit"))break;
  if(n==1&&!bg&&!strcmp(a[0],"cd")){const char *d=a[1]?a[1]:getenv("HOME");if(!d||chdir(d)<0){perror("cd");status=1;}else status=0;continue;}
  if(n==1&&!bg&&!strcmp(a[0],"jobs")){for(int i=0;i<MAX_JOBS;i++)if(jobs[i].id)printf("[%d] %s %s\n",jobs[i].id,stopped(&jobs[i])?"stopped":"running",jobs[i].text);status=0;continue;}
  if(n==1&&!bg&&(!strcmp(a[0],"fg")||!strcmp(a[0],"bg"))){Job *j=find_job(a[1]);if(!j){fprintf(stderr,"unknown job\n");status=1;continue;}if(!strcmp(a[0],"fg"))status=foreground(j,1);else{for(int i=0;i<j->n;i++)j->m[i].stopped=0;status=kill(-j->pgid,SIGCONT)<0; }continue;}
  status=launch(args,n,bg,text);
 }
 free(line);
 /* Educational exit policy: terminate remaining jobs; no detached services. */
 for(int i=0;i<MAX_JOBS;i++)if(jobs[i].id&&live(&jobs[i]))kill(-jobs[i].pgid,SIGKILL);
 for(;;){if(waitpid(-1,NULL,0)<0){if(errno==EINTR)continue;break;}}return status;
}

