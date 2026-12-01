/** @type {import('next').NextConfig} */
const fs = require("fs")
const path = require("path")

// The /lp pages are static files. A serverless route that read them at
// runtime had to ship the whole tree inside one function, and that tree is
// over Vercel's 250 MB function limit. Copying them into public/ on Vercel
// serves them as static files instead. Locally a symlink is enough.
const lpSource = path.join(__dirname, "../src/templates/public/lp")
const lpPublic = path.join(__dirname, "public/lp")

function skipStagedJunk(source) {
  const parts = source.split(path.sep)
  return !parts.includes(".claude") && !source.endsWith(".DS_Store")
}

function stageLpFiles() {
  if (process.env.VERCEL) {
    fs.rmSync(lpPublic, { recursive: true, force: true })
    fs.cpSync(lpSource, lpPublic, { recursive: true, filter: skipStagedJunk })
    return
  }

  try {
    const stat = fs.lstatSync(lpPublic)
    if (stat.isSymbolicLink()) return
    return
  } catch {
    fs.mkdirSync(path.dirname(lpPublic), { recursive: true })
    fs.symlinkSync(lpSource, lpPublic, "dir")
  }
}

stageLpFiles()

const nextConfig = {
  // LP asset trees are huge (images/video). Watching them blows the macOS
  // file-descriptor limit (EMFILE) and Next then fails to discover routes,
  // so / and /lp/* 404 in `next dev`. Runtime reads still work without watch.
  webpack: (config, { dev }) => {
    if (dev) {
      config.watchOptions = {
        ...(config.watchOptions || {}),
        ignored: [
          "**/node_modules/**",
          "**/.git/**",
          "**/.next/**",
          "**/public/lp/**",
          "**/src/templates/public/lp/**",
          lpPublic,
          lpSource,
        ],
      }
    }
    return config
  },
}

module.exports = nextConfig
