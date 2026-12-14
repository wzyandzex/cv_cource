function transition(phase,event){
  const next={pick:{confirm:'locked'},locked:{shown:'answer'},
    answer:{A:'review',B:'review',uncertain:'review'},review:{reset:'pick'}};
  const value=next[phase]?.[event];
  if(typeof value!=='string')throw Error('invalid transition');
  return value;
}
async function ready(images){
  if(images.length!==66)return false;
  try{
    await Promise.all(images.map(i=>i.decode()));
    return images.every(i=>i.naturalWidth===1024&&i.naturalHeight===1024);
  }catch{return false}
}
if(typeof module!=='undefined')module.exports={transition,ready};
