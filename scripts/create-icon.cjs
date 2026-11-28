const { app, nativeImage } = require('electron')
const fs = require('node:fs/promises')
const path = require('node:path')
app.whenReady().then(async () => {
  const image = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'just-develop-it-source.jpeg'))
  const size = image.getSize()
  if (size.width !== 2752 || size.height !== 1536) throw new Error('The approved icon source must be the supplied 2752×1536 image.')
  // Crop the supplied square icon, excluding the baked-in checkerboard surround.
  const square = image.crop({ x: 775, y: 165, width: 1200, height: 1200 }).resize({ width: 1024, height: 1024, quality: 'best' })
  const bitmap = square.toBitmap(), radius = 205
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
    const dx = Math.max(radius - x, x - (1023 - radius), 0), dy = Math.max(radius - y, y - (1023 - radius), 0)
    if (dx * dx + dy * dy > radius * radius) bitmap.fill(0, (y * 1024 + x) * 4, (y * 1024 + x) * 4 + 4)
  }
  const png = nativeImage.createFromBitmap(bitmap, { width: 1024, height: 1024 }).toPNG()
  await fs.writeFile(path.join(__dirname, '..', 'assets', 'icon.png'), png)
  await fs.writeFile(path.join(__dirname, '..', 'public', 'brand', 'just-develop-it.png'), png)
  console.log('Just Develop it icon cropped from the user-supplied artwork, without AI regeneration.')
  app.quit()
}).catch(error => { console.error(error); app.exit(1) })
