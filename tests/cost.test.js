import test from 'node:test';
import assert from 'node:assert/strict';
const savings=(baseline,optimized)=>baseline>0?(baseline-optimized)/baseline*100:0;
test('financial savings handles positive baseline',()=>assert.equal(savings(852000,421000).toFixed(1),'50.6'));
test('financial savings handles zero baseline',()=>assert.equal(savings(0,0),0));
