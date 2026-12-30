// Align within the same movement range used by the image drag tool.
export function imageAlignmentOffset({alignment, imageLeft, imageWidth, parentLeft, parentWidth, currentX=0}) {
  if (!['left','center','right'].includes(alignment) || !Number.isFinite(parentWidth) || parentWidth<=0) return null;
  const limit=Math.min(100,Math.max(20,parentWidth*0.2));
  const baseLeft=imageLeft-currentX;
  const available=parentWidth-imageWidth;
  let target=alignment==='left' ? parentLeft+Math.min(0,available) : alignment==='right' ? parentLeft+Math.max(0,available) : parentLeft+available/2;
  // A full-width image has no natural alignment gap. Use a small shift within
  // the existing drag range so left and right remain distinguishable.
  if (Math.abs(available)<2 && alignment!=='center') target+=(alignment==='left'?-1:1)*Math.min(limit,parentWidth*0.1);
  return Math.round(Math.max(-limit,Math.min(limit,target-baseLeft)));
}
