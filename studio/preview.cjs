// Keep full-quality frames local and direct reviewers to the small JPEG copies.
const path=require('node:path')
const {execFileSync}=require('node:child_process')
module.exports=function previews(input){
 const root=path.resolve(__dirname,'..')
 const python=path.join(root,'.tools/env/Scripts/python.exe')
 const output=execFileSync(python,['-m','studio.preview',path.resolve(input)],{cwd:root,encoding:'utf8',env:{...process.env,PYTHONUTF8:'1'}})
 const sizes=output.trim().split(/\r?\n/).map(line=>Number(line.split(' ').at(-1)))
 const largest=Math.max(...sizes)
 if(!(largest>0&&largest<=320*1024))throw Error('Invalid review image size')
 console.log('JPEG previews:',sizes.length,'largest:',largest,'bytes')
}
