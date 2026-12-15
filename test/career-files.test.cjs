const test=require('node:test'),a=require('node:assert/strict'),F=require('../src/career-files');
test('remove just the selected local career, recover it and refuse to replace an existing copy',()=>{const key='touchline.careers.v2',recent='touchline.recent.v2',m=new Map([[recent,'b'],[key,JSON.stringify([{id:'a'},{id:'b',day:42}])]]),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};F.remove(s,'b');a.deepEqual(JSON.parse(m.get(key)),[{id:'a'}]);a.equal(m.has(recent),false);a.equal(F.removed(s).day,42);m.set(key,'[{"id":"b"}]');a.throws(()=>F.restore(s,'b'));m.set(key,'[{"id":"a"}]');F.restore(s,'b');a.equal(JSON.parse(m.get(key))[1].day,42);a.equal(F.removed(s),null);});

test('permanent deletion clears only the selected career, including any recovery copy',()=>{
 const key='touchline.careers.v2',recent='touchline.recent.v2',trash='touchline.careers.removed.v1';
 const m=new Map([[recent,'b'],[key,JSON.stringify([{id:'a'},{id:'b'}])],[trash,'{"id":"b","day":12}']]);
 const store={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 F.purge(store,'b');
 a.deepEqual(JSON.parse(m.get(key)),[{id:'a'}]);
 a.equal(m.has(recent),false);
 a.equal(F.removed(store),null);
 a.throws(()=>F.restore(store,'b'));
 m.set(trash,'{"id":"c"}');
 F.purge(store,'a');
 a.deepEqual(JSON.parse(m.get(key)),[]);
 a.equal(F.removed(store).id,'c');
});
