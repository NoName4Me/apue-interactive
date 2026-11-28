#define _POSIX_C_SOURCE 200809L
#include <sys/stat.h>
#include <stdio.h>
#include <inttypes.h>
int main(int argc,char **argv){
 if(argc!=2){fprintf(stderr,"usage: %s PATH\n",argv[0]);return 2;}
 struct stat st;
 if(lstat(argv[1],&st)<0){perror("lstat");return 1;}
 const char *kind=S_ISREG(st.st_mode)?"regular":S_ISDIR(st.st_mode)?"directory":S_ISLNK(st.st_mode)?"symlink":"other";
 printf("%s inode=%ju links=%ju mode=%04jo size=%jd\n",kind,
 (uintmax_t)st.st_ino,(uintmax_t)st.st_nlink,(uintmax_t)(st.st_mode&07777),(intmax_t)st.st_size);
 return 0;
}
