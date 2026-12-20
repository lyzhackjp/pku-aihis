// 候选，未经教师确认。由模型清单、原权重和已知输入独立核算。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=n=>fs.readFileSync(new URL('../prototype/'+n,import.meta.url));
const mod={exports:{}};
new Function('module',read('w13-d23.js').toString())(mod);
const {weights,cell,supported,clamp,pictures}=mod.exports;
const blob=read('cnn-explainer/assets/data/group1-shard1of1.bin');
const w=weights(Uint8Array.from(blob).buffer);
const a=new Uint8Array(64*64*4);
test('首层为线性、三通道、十个核、不补边、步长 1',()=>{
  const model=JSON.parse(read('cnn-explainer/assets/data/model.json'));
  const c=model.modelTopology.model_config.config.layers[0].config;
  assert.deepEqual([c.name,c.activation,c.filters,c.padding,c.strides,c.kernel_size,c.batch_input_shape],
    ['conv_1_1','linear',10,'valid',[1,1],[3,3],[null,64,64,3]]);
  assert.deepEqual(model.weightsManifest[0].weights.slice(0,2).map(t=>[t.name,t.shape,t.dtype]),[['conv_1_1/kernel',[3,3,3,10],'float32'],['conv_1_1/bias',[10],'float32']]);
});
test('仅黑色像素时，输出为一次偏置',()=>{
  assert.equal(cell(a,w,0,0).z,blob.readFloatLE(1080));
});
test('逐个点亮 27 个颜色分量，核对行列、通道、除数和权重次序',()=>{
  for(let i=0;i<27;i++){
    const px=new Uint8Array(a.length);
    px[4*((61+Math.floor(i/9))*64+61+Math.floor(i/3)%3)+i%3]=127;
    const out=cell(px,w,61,61);
    assert.ok(Math.abs(out.channels[i%3].total-blob.readFloatLE(40*i)*127/255)<1e-14);
    assert.equal(out.z,w.bias+out.channels[i%3].total);
  }
});
test('逐格移动，核对全幅 3844 个值和 ReLU 正负分支',()=>{
  const px=Uint8Array.from(a,(_,i)=>(i*47+Math.floor(i/256)*29)%256);
  let positive=0;
  for(let r=0;r<62;r++)for(let col=0;col<62;col++){
    let z=blob.readFloatLE(1080);
    for(let j=0;j<3;j++)for(let k=0;k<3;k++)for(let h=0;h<3;h++){
      z+=px[((r+j)*64+col+k)*4+h]*blob.readFloatLE((9*j+3*k+h)*40)/255;
    }
    const result=cell(px,w,r,col);
    assert.ok(Math.abs(result.z-z)<1e-12);
    assert.ok(Math.abs(result.activation-Math.max(0,z))<1e-12);
    if(z>0)positive++;
  }
  assert.ok(positive&&positive<3844);
});
test('越界、缺图、截断和非数权重不计算',()=>{
  for(const i of [-1,62,1.5])assert.throws(()=>cell(a,w,i,0));
  assert.throws(()=>cell(a.slice(1),w,0,0));
  assert.throws(()=>weights(new ArrayBuffer(1120)));
  const b=Uint8Array.from(blob).buffer;
  new DataView(b).setFloat32(0,NaN,true);
  assert.throws(()=>weights(b));
  assert.deepEqual([-1,0,1,61,62].map(clamp),[0,0,1,61,61]);
});
test('十图对应本地工具，文件协议不请求模型，署名不悬浮',()=>{
  assert.equal(pictures.length,10);
  for(const [s] of pictures){
    assert.ok(read('cnn-explainer/bundle.js').includes(s+'_1.jpeg'));
    assert.ok(read('cnn-explainer/assets/img/'+s+'_1.jpeg').length>100);
  }
  assert.deepEqual(['file:','http:','https:','data:'].map(supported),[false,true,true,false]);
  assert.doesNotMatch(String(read('cnn-explainer/shim.css')),/position:\s*fixed/);
});
