#!/bin/sh
set -e
mkdir -p /out
exec strace -f -tt -s 200 -e trace=openat -o /out/file_trace.log -- "$@"
