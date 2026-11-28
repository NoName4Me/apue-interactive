#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <unistd.h>
#include <time.h>
#include <inttypes.h>
int main(void){
 struct timespec ts;
 if(clock_gettime(CLOCK_MONOTONIC,&ts)==-1){perror("clock_gettime");return 1;}
 printf("pid=%jd uid=%ju euid=%ju monotonic=%jd.%09ld\n",
 (intmax_t)getpid(),(uintmax_t)getuid(),(uintmax_t)geteuid(),(intmax_t)ts.tv_sec,ts.tv_nsec);
 return 0;
}
