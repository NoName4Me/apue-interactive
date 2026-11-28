/* Inspect, do not change, current terminal flags. */
#define _POSIX_C_SOURCE 200809L
#include <termios.h>
#include <unistd.h>
#include <stdio.h>
int main(void){
 if(!isatty(STDIN_FILENO)){puts("stdin is not a terminal");return 0;}
 struct termios t;if(tcgetattr(STDIN_FILENO,&t)<0){perror("tcgetattr");return 1;}
 printf("ICANON=%d ECHO=%d ISIG=%d VMIN=%u VTIME=%u\n",
 !!(t.c_lflag&ICANON),!!(t.c_lflag&ECHO),!!(t.c_lflag&ISIG),(unsigned)t.c_cc[VMIN],(unsigned)t.c_cc[VTIME]);
 return 0;
}
