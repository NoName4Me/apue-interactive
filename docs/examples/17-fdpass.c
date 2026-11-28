/* Same-process socketpair demonstrates SCM_RIGHTS without a privileged broker.
 * For untrusted peers, validate all ancillary data, credentials and fd types. */
#define _POSIX_C_SOURCE 200809L
#include <sys/socket.h>
#include <unistd.h>
#include <fcntl.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
int main(void){
 int pair[2];if(socketpair(AF_UNIX,SOCK_DGRAM,0,pair)<0)return 1;
 char tmp[]="fdpass-XXXXXX";int f=mkstemp(tmp);if(f<0)return 1;unlink(tmp);
 if(write(f,"AB",2)!=2||lseek(f,0,SEEK_SET)<0)return 1;
 union {struct cmsghdr align;unsigned char data[CMSG_SPACE(sizeof(int))];} ctl;
 memset(&ctl,0,sizeof ctl);
 char byte='!';struct iovec iov={&byte,1};struct msghdr msg={0};msg.msg_iov=&iov;msg.msg_iovlen=1;msg.msg_control=ctl.data;msg.msg_controllen=sizeof ctl.data;
 struct cmsghdr *h=CMSG_FIRSTHDR(&msg);if(!h)return 1;
 h->cmsg_level=SOL_SOCKET;h->cmsg_type=SCM_RIGHTS;h->cmsg_len=CMSG_LEN(sizeof(int));memcpy(CMSG_DATA(h),&f,sizeof f);
 if(sendmsg(pair[0],&msg,0)!=1)return 1;
 memset(&ctl,0,sizeof ctl);msg.msg_controllen=sizeof ctl.data;msg.msg_flags=0;
 if(recvmsg(pair[1],&msg,0)!=1||(msg.msg_flags&MSG_CTRUNC))return 1;
 h=CMSG_FIRSTHDR(&msg);if(!h||h->cmsg_level!=SOL_SOCKET||h->cmsg_type!=SCM_RIGHTS||h->cmsg_len!=CMSG_LEN(sizeof(int)))return 1;
 int received;memcpy(&received,CMSG_DATA(h),sizeof received);if(fcntl(received,F_SETFD,FD_CLOEXEC)<0)return 1;
 char a,b;if(read(f,&a,1)!=1||read(received,&b,1)!=1)return 1;
 printf("%c %c\n",a,b);close(received);close(f);close(pair[0]);close(pair[1]);return a!='A'||b!='B';
}
