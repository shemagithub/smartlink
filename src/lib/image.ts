/** Local uploads and blobs skip the optimizer; remote https images are optimized. */
export function shouldUnoptimize(src: string) {
  return (
    src.startsWith("/uploads/") ||
    src.startsWith("blob:") ||
    src.startsWith("data:")
  );
}

export function mediaImageProps(src: string) {
  return {
    src,
    unoptimized: shouldUnoptimize(src),
  };
}
