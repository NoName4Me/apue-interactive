#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <inttypes.h>
#include <sys/types.h>
int main(void){
 char *line=NULL; size_t cap=0; uintmax_t lines=0,bytes=0; ssize_t n;
 while((n=getline(&line,&cap,stdin))>=0){
  if(lines==UINTMAX_MAX || (uintmax_t)n>UINTMAX_MAX-bytes){free(line);return 1;}
  lines++;bytes+=(uintmax_t)n;
 }
 if(ferror(stdin)||!feof(stdin)){perror("getline");free(line);return 1;}
 free(line);printf("lines=%ju bytes=%ju\n",lines,bytes);
 return fflush(stdout)==EOF;
}
