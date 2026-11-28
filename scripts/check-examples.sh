#!/usr/bin/env sh
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
for file in "$root"/docs/examples/*.c; do
 name=$(basename "$file" .c)
 cc -std=c11 -Wall -Wextra -Werror -pthread "$file" -o "$tmp/$name"
done
cd "$tmp"
./01-observe
printf 'hello\n' | ./03-copy > copied
printf 'hello\n' > expected
cmp copied expected
./04-inspect copied | grep 'regular'
printf 'one\ntwo\n' | ./05-lines | grep 'lines=2 bytes=8'
./06-account
./08-exec-error sh -c 'exit 0' | grep 'program exit=0'
if ./08-exec-error ./nonexistent; then exit 1; else test "$?" -eq 125; fi
./11-queue | grep 'sum=500500'
./14-nonblock | grep 'drained=3'
./16-loopback | grep 'frame=two'
./17-fdpass | grep 'A B'
./18-termios
./21-publish
grep 'job: example' ready.job
echo '12 C examples compiled and smoke-tested.'
