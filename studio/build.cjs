const path=require('node:path')
const deps=path.resolve('.tools/studio/node_modules')
require(deps+'/esbuild').buildSync({
  entryPoints:['studio/main.js'], bundle:true, nodePaths:[deps], minify:true,
  loader:{'.glb':'binary'}, format:'iife', target:'es2020', outfile:'demo/court/app.js'
})

