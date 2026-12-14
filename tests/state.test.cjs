const test=require('node:test'), assert=require('node:assert/strict');
const {transition,ready}=require('../demo/state.js');
test('one exposure',()=>{
  assert.equal(transition('pick','confirm'),'locked');
  assert.throws(()=>transition('locked','confirm'));
  assert.throws(()=>transition('pick','reveal'));
  assert.equal(transition('answer','uncertain'),'review');
  assert.equal(transition('review','reset'),'pick');
});
test('broken frames',async()=>{
  assert.equal(await ready([]),false);
  const bad={decode:async()=>{throw Error('decode')}};
  assert.equal(await ready(Array(66).fill(bad)),false);
  assert.equal(await ready(Array(66).fill({decode:async()=>{},naturalWidth:1024,naturalHeight:1024})),true);
});
