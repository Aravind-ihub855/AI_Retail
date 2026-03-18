import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ['react-markdown', 'remark-gfm', 'remark-parse', 'unified', 'vfile', 'bail', 'is-plain-obj', 'trough', 'vfile-message', 'unist-util-stringify-position'],
};

export default nextConfig;
