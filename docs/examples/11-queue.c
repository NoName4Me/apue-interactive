/* One producer, one consumer, bounded queue, explicit end-of-stream. */
#define _POSIX_C_SOURCE 200809L
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
enum {CAP=4,N=1000};
static int queue[CAP],head,size,closed;
static long sum;
static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;
static pthread_cond_t nonempty=PTHREAD_COND_INITIALIZER,nonfull=PTHREAD_COND_INITIALIZER;
static void ck(int e){if(e){fprintf(stderr,"%s\n",strerror(e));exit(1);}}
static void *consumer(void *unused){
 (void)unused;
 for(;;){
  ck(pthread_mutex_lock(&mu));
  while(!size&&!closed)ck(pthread_cond_wait(&nonempty,&mu));
  if(!size&&closed){ck(pthread_mutex_unlock(&mu));break;}
  int v=queue[head];head=(head+1)%CAP;size--;
  ck(pthread_cond_signal(&nonfull));ck(pthread_mutex_unlock(&mu));
  sum+=v;
 }
 return NULL;
}
int main(void){
 pthread_t worker;ck(pthread_create(&worker,NULL,consumer,NULL));
 for(int i=1;i<=N;i++){
  ck(pthread_mutex_lock(&mu));while(size==CAP)ck(pthread_cond_wait(&nonfull,&mu));
  queue[(head+size)%CAP]=i;size++;ck(pthread_cond_signal(&nonempty));ck(pthread_mutex_unlock(&mu));
 }
 ck(pthread_mutex_lock(&mu));closed=1;ck(pthread_cond_broadcast(&nonempty));ck(pthread_mutex_unlock(&mu));
 ck(pthread_join(worker,NULL));printf("sum=%ld\n",sum);
 ck(pthread_cond_destroy(&nonempty));ck(pthread_cond_destroy(&nonfull));ck(pthread_mutex_destroy(&mu));
 return sum!=(long)N*(N+1)/2;
}
