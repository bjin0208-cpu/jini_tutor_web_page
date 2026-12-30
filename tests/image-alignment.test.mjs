import test from 'node:test';
import assert from 'node:assert/strict';
import { imageAlignmentOffset } from '../src/data/imageAlignment.js';
import { patchScopedGroup } from '../src/data/responsiveStyles.js';
import { createHomeProgramStore } from '../src/data/homePrograms.js';

test('alignment uses image and container geometry and replaces prior manual horizontal movement',()=>{
 const base={imageLeft:135,imageWidth:100,parentLeft:100,parentWidth:200,currentX:35};
 assert.equal(imageAlignmentOffset({...base,alignment:'left'}),0);
 assert.equal(imageAlignmentOffset({...base,alignment:'center'}),40);
 assert.equal(imageAlignmentOffset({...base,alignment:'right'}),40);
 const full={imageLeft:100,imageWidth:200,parentLeft:100,parentWidth:200,currentX:0};
 assert.deepEqual(['left','center','right'].map(alignment=>imageAlignmentOffset({...full,alignment})),[-20,0,20]);
 const oversized={imageLeft:96,imageWidth:208,parentLeft:100,parentWidth:200,currentX:0};
 assert.deepEqual(['left','center','right'].map(alignment=>imageAlignmentOffset({...oversized,alignment})),[-4,0,4]);
});

test('device-scoped horizontal alignment preserves vertical position, size and other devices',()=>{
 const item={fieldStyles:{image:{scale:'1.2'}},deviceFieldStyles:{desktop:{image:{'--jt-image-y':'14px'}},mobile:{image:{'--jt-image-x':'9px','--jt-image-y':'22px'}}}};
 const patch=patchScopedGroup(item,'image',{'--jt-image-x':'-20px',translate:'var(--jt-image-x, 0px) var(--jt-image-y, 0px)'},'fieldStyles','deviceFieldStyles','desktop');
 assert.equal(patch.deviceFieldStyles.desktop.image['--jt-image-y'],'14px');
 assert.deepEqual(patch.deviceFieldStyles.mobile,item.deviceFieldStyles.mobile);
 assert.equal(item.fieldStyles.image.scale,'1.2');
});

test('replacing a program image does not modify its position or size styles',()=>{
 const store=createHomeProgramStore(),id=store.getSnapshot()[0].id,styles={desktop:{image:{scale:'0.8','--jt-image-x':'-20px','--jt-image-y':'7px'}}};
 store.update(id,{deviceFieldStyles:styles,iconUrl:'before'});
 store.update(id,{iconUrl:'after'});
 assert.deepEqual(store.getSnapshot()[0].deviceFieldStyles,styles);
});
