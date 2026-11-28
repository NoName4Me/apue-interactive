#define _POSIX_C_SOURCE 200809L
#include <pwd.h>
#include <unistd.h>
#include <stdlib.h>
#include <stdio.h>
#include <errno.h>
#include <string.h>
int main(void){
 size_t cap=1024;struct passwd pw,*out=NULL;char *buf=NULL;
 while(cap<=1048576){
  char *next=realloc(buf,cap);if(!next){free(buf);return 1;}buf=next;
  int rc=getpwuid_r(getuid(),&pw,buf,cap,&out);
  if(rc==ERANGE){cap*=2;continue;}
  if(rc){fprintf(stderr,"%s\n",strerror(rc));free(buf);return 1;}
  if(!out){puts("no record");free(buf);return 2;}
  printf("account=%s\n",pw.pw_name);free(buf);return 0;
 }
 free(buf);fprintf(stderr,"lookup exceeds buffer limit\n");return 1;
}
